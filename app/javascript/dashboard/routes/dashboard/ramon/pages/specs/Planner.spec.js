import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Planner from '../Planner.vue';
import RamonPlannerAPI from 'dashboard/api/ramonPlanner';
import { periodoDaVisao, semanas } from '../../helpers/planner';

vi.mock('dashboard/api/ramonPlanner', () => ({
  default: { periodo: vi.fn(), vincular: vi.fn() },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('@vueuse/core', () => ({ onKeyStroke: vi.fn() }));
const route = { query: {} };
vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key, args) => (args ? `${key} ${JSON.stringify(args)}` : key),
    te: () => true,
  }),
}));

const FORMATOS = ['carrossel', 'estatico', 'reel', 'trial_reel'];
const peca = (extra = {}) => ({
  id: 9,
  gancho: 'Gancho montado',
  formato: 'reel',
  status: 'agendado',
  capa: null,
  permalink: null,
  agendado_para: '2026-12-03T15:00:00Z',
  story: null,
  ...extra,
});
const vazio = {
  id: 1,
  inicio: '2026-12-02T15:00:00Z',
  formato: 'carrossel',
  tema: '',
  vazio: true,
  peca: null,
};
const cheio = {
  id: 2,
  inicio: '2026-12-03T15:00:00Z',
  formato: 'reel',
  tema: 'Tema',
  vazio: false,
  peca: peca(),
};
// Dias do mês de dez/2026 como o backend devolve: todos, de segunda a domingo.
const resposta = (slots = [vazio, cheio], extra = {}) => {
  const { de, ate } = periodoDaVisao('mes', '2026-12-10');
  const dias = semanas(de, ate)
    .flat()
    .map(data => ({
      data,
      avulsas: [],
      eventos: [],
      slots: slots.filter(s => s.inicio.slice(0, 10) === data),
    }));
  return {
    data: {
      dias,
      sem_data: [
        peca({ id: 20, gancho: 'Carrossel solto', formato: 'carrossel' }),
        peca({ id: 21, gancho: 'Reel solto', formato: 'reel' }),
      ],
      ideias: [{ id: 1, texto: 'Ideia X' }],
      fila: null,
      pode_editar: true,
      formatos: FORMATOS,
      ...extra,
    },
  };
};

const montar = async () => {
  const w = mount(Planner, {
    global: {
      stubs: { SlotPainel: true, PecaPainel: true, RamonPageHeader: true },
    },
  });
  await flushPromises();
  return w;
};
const soltar = (alvo, pecaId, formato) =>
  alvo.trigger('drop', {
    dataTransfer: { getData: () => JSON.stringify({ pecaId, formato }) },
  });

describe('Planner', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T15:00:00Z'));
    route.query = {};
    RamonPlannerAPI.periodo.mockReset();
    RamonPlannerAPI.vincular.mockReset();
    RamonPlannerAPI.periodo.mockResolvedValue(resposta());
    RamonPlannerAPI.vincular.mockResolvedValue({ data: { ok: true } });
  });
  afterEach(() => vi.useRealTimers());

  it('mostra buraco tracejado e slot cheio com status', async () => {
    const w = await montar();
    expect(w.findAll('[data-testid="slot-vazio"]')).toHaveLength(1);
    const cheioEl = w.get('[data-testid="slot-cheio"]');
    expect(cheioEl.text()).toContain('Gancho montado');
    expect(cheioEl.text()).toContain('RAMON.PLANNER.STATUS.AGENDADO');
    expect(w.get('[data-testid="slot-vazio"]').classes()).toContain(
      'border-dashed'
    );
  });

  it('faixa aparece com fila.aviso e some sem', async () => {
    RamonPlannerAPI.periodo.mockResolvedValue(
      resposta([vazio], { fila: { aviso: true, sem_plano: true } })
    );
    let w = await montar();
    expect(w.text()).toContain('RAMON.PLANNER.FILA.SEM_PLANO');
    RamonPlannerAPI.periodo.mockResolvedValue(
      resposta([vazio], { fila: { aviso: false } })
    );
    w = await montar();
    expect(w.text()).not.toContain('RAMON.PLANNER.FILA');
  });

  it('soltar peça do Sem data num buraco do mesmo formato chama vincular e recarrega; formato diferente não chama', async () => {
    const w = await montar();
    await soltar(w.get('[data-testid="slot-vazio"]'), 21, 'reel');
    expect(RamonPlannerAPI.vincular).not.toHaveBeenCalled();
    await soltar(w.get('[data-testid="slot-vazio"]'), 20, 'carrossel');
    await flushPromises();
    expect(RamonPlannerAPI.vincular).toHaveBeenCalledWith(20, 1);
    expect(RamonPlannerAPI.periodo).toHaveBeenCalledTimes(2);
  });

  it('advogada (pode_editar false) não arrasta', async () => {
    RamonPlannerAPI.periodo.mockResolvedValue(
      resposta([vazio], { pode_editar: false })
    );
    const w = await montar();
    expect(w.find('[draggable="true"]').exists()).toBe(false);
    await soltar(w.get('[data-testid="slot-vazio"]'), 20, 'carrossel');
    expect(RamonPlannerAPI.vincular).not.toHaveBeenCalled();
  });

  it('com pode_editar o Sem data é arrastável', async () => {
    const w = await montar();
    expect(w.findAll('[draggable="true"]')).toHaveLength(2);
  });

  it('clicar no slot abre a gaveta; ?peca=9 abre a gaveta da peça', async () => {
    let w = await montar();
    await w.get('[data-testid="slot-vazio"]').trigger('click');
    expect(w.findComponent({ name: 'SlotPainel' }).exists()).toBe(true);
    await w.get('[data-testid="slot-cheio"]').trigger('click');
    expect(w.findComponent({ name: 'PecaPainel' }).exists()).toBe(true);

    route.query = { peca: '9' };
    w = await montar();
    expect(w.findComponent({ name: 'PecaPainel' }).props('pecaId')).toBe(9);
  });

  it('?slot=1&dia=AAAA-MM-DD ancora no dia e abre o slot', async () => {
    route.query = { slot: '1', dia: '2027-02-02' };
    RamonPlannerAPI.periodo.mockResolvedValue(resposta());
    const w = await montar();
    const { de, ate } = periodoDaVisao('mes', '2027-02-02');
    expect(RamonPlannerAPI.periodo).toHaveBeenCalledWith(de, ate);
    expect(w.findComponent({ name: 'SlotPainel' }).exists()).toBe(true);
  });

  it('resposta de um mês que já saiu da tela é descartada', async () => {
    let velha;
    let nova;
    RamonPlannerAPI.periodo
      .mockImplementationOnce(
        () =>
          new Promise(r => {
            velha = r;
          })
      )
      .mockImplementationOnce(
        () =>
          new Promise(r => {
            nova = r;
          })
      );
    const w = mount(Planner, {
      global: { stubs: { SlotPainel: true, RamonPageHeader: true } },
    });
    await w.get('[data-testid="mes-proximo"]').trigger('click');
    nova(resposta([{ ...cheio, peca: peca({ gancho: 'NOVO' }) }]));
    await flushPromises();
    velha(resposta([{ ...cheio, peca: peca({ gancho: 'VELHO' }) }]));
    await flushPromises();
    expect(w.text()).toContain('NOVO');
    expect(w.text()).not.toContain('VELHO');
  });

  it('peça avulsa de sábado aparece e abre ao clicar', async () => {
    const r = resposta();
    r.data.dias.find(d => d.data === '2026-12-05').avulsas = [
      peca({ id: 77, gancho: 'Avulsa de sábado' }),
    ];
    RamonPlannerAPI.periodo.mockResolvedValue(r);
    const w = await montar();
    const chip = w.get('[data-testid="peca-avulsa"]');
    expect(chip.text()).toContain('Avulsa de sábado');
    expect(chip.element.parentElement.tagName).not.toBe('TEMPLATE');
    expect(
      w.get('[data-testid="slot-cheio"]').element.closest('template')
    ).toBe(null);
    await chip.trigger('click');
    expect(w.findComponent({ name: 'PecaPainel' }).props('pecaId')).toBe(77);
  });

  it('recarga que falha mantém a tela e mostra o aviso de erro', async () => {
    const w = await montar();
    RamonPlannerAPI.periodo.mockRejectedValue(new Error('x'));
    await w.get('[data-testid="slot-cheio"]').trigger('click');
    w.findComponent({ name: 'PecaPainel' }).vm.$emit('changed');
    await flushPromises();
    expect(w.text()).toContain('RAMON.PLANNER.LOAD_ERROR');
    expect(w.find('[data-testid="slot-cheio"]').exists()).toBe(true);
    expect(w.findComponent({ name: 'PecaPainel' }).exists()).toBe(true);
  });

  it('segundo drop com o vincular em andamento é ignorado', async () => {
    RamonPlannerAPI.vincular.mockReturnValue(new Promise(() => {}));
    const w = await montar();
    await soltar(w.get('[data-testid="slot-vazio"]'), 20, 'carrossel');
    await soltar(w.get('[data-testid="slot-vazio"]'), 20, 'carrossel');
    expect(RamonPlannerAPI.vincular).toHaveBeenCalledTimes(1);
  });

  it('falha ao carregar OUTRO período limpa a tela', async () => {
    const w = await montar();
    RamonPlannerAPI.periodo.mockRejectedValue(new Error('x'));
    await w.get('[data-testid="mes-proximo"]').trigger('click');
    await flushPromises();
    expect(w.text()).toContain('RAMON.PLANNER.LOAD_ERROR');
    expect(w.find('[data-testid="slot-cheio"]').exists()).toBe(false);
  });
});
