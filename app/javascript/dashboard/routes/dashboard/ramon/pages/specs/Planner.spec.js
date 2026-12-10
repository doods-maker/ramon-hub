import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Planner from '../Planner.vue';
import { useAlert } from 'dashboard/composables';
import RamonPlannerAPI from 'dashboard/api/ramonPlanner';
import RamonTemasAPI from 'dashboard/api/ramonTemas';
import RamonCalendarioAPI from 'dashboard/api/ramonCalendario';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';
import { routes } from '../../ramon.routes';
import { periodoDaVisao, semanas } from '../../helpers/planner';

vi.mock('dashboard/api/ramonPlanner', () => ({
  default: {
    periodo: vi.fn(),
    vincular: vi.fn(),
    criarEvento: vi.fn(),
    atualizarEvento: vi.fn(),
    apagarEvento: vi.fn(),
  },
}));
vi.mock('dashboard/api/ramonTemas', () => ({ default: { criar: vi.fn() } }));
vi.mock('dashboard/api/ramonCalendario', () => ({
  default: { importar: vi.fn() },
}));
vi.mock('dashboard/api/ramonConteudo', () => ({ default: { get: vi.fn() } }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('@vueuse/core', () => ({ onKeyStroke: vi.fn() }));
const route = { query: {} };
const replace = vi.fn();
vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ replace }),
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
const resposta = (
  slots = [vazio, cheio],
  extra = {},
  periodo = periodoDaVisao('mes', '2026-12-10')
) => {
  const { de, ate } = periodo;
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
      stubs: { SlotPainel: true, PecaPainel: true },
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
    useAlert.mockClear();
    RamonPlannerAPI.criarEvento.mockReset();
    RamonTemasAPI.criar.mockReset();
    RamonCalendarioAPI.importar.mockReset();
    replace.mockReset();
    RamonPlannerAPI.periodo.mockResolvedValue(resposta());
    RamonPlannerAPI.vincular.mockResolvedValue({ data: { ok: true } });
    RamonConteudoAPI.get.mockResolvedValue({
      data: { payload: [{ id: 9, status: 'montado' }], token_ig: false },
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    window.innerWidth = 1024;
  });

  it('7.4: as visões são um seletor segmentado; no celular, alvo de toque de 44', async () => {
    const w = await montar();
    const mes = w.get('[data-testid="aba-mes"]');
    expect(mes.attributes('aria-pressed')).toBe('true');
    expect(mes.classes()).toContain('max-sm:min-h-11');
    expect(mes.element.parentElement.getAttribute('role')).toBe('group');
  });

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

  it('horário sem peça mostra o tema e o selo do roteiro, sem "vazio"', async () => {
    const reel = {
      ...vazio,
      id: 3,
      formato: 'reel',
      tema: 'BPC para idosos',
      roteiro: 'Roteiro',
      roteiro_aprovado: false,
    };
    RamonPlannerAPI.periodo.mockResolvedValue(resposta([reel]));
    const w = await montar();
    const el = w.get('[data-testid="slot-vazio"]');
    expect(el.text()).toContain('BPC para idosos');
    expect(el.text()).toContain('RAMON.PLANNER.ROTEIRO_A_APROVAR');
    expect(el.text()).not.toContain('RAMON.PLANNER.VAZIO_HORA');
  });

  it('lateral mostra só o Sem data (ideias ficam na aba Temas)', async () => {
    const w = await montar();
    expect(w.findAll('[data-testid="sem-data-item"]').length).toBeGreaterThan(
      0
    );
    expect(w.text()).not.toContain('Ideia X');
    expect(w.text()).not.toContain('RAMON.PLANNER.IDEIAS');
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

  it('formato diferente mostra o aviso de recusa; mesmo formato não', async () => {
    const w = await montar();
    await soltar(w.get('[data-testid="slot-vazio"]'), 21, 'reel');
    expect(useAlert).toHaveBeenCalledTimes(1);
    expect(useAlert.mock.calls[0][0]).toContain('RAMON.PLANNER.FORMATO_ERRADO');
    expect(RamonPlannerAPI.vincular).not.toHaveBeenCalled();
    useAlert.mockClear();
    await soltar(w.get('[data-testid="slot-vazio"]'), 20, 'carrossel');
    await flushPromises();
    expect(useAlert).not.toHaveBeenCalled();
  });

  it('erro do vincular (409/422) mostra a mensagem do servidor', async () => {
    RamonPlannerAPI.vincular.mockRejectedValue({
      response: { data: { error: 'Horário já ocupado' } },
    });
    const w = await montar();
    await soltar(w.get('[data-testid="slot-vazio"]'), 20, 'carrossel');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith('Horário já ocupado');
  });

  it('destaca o buraco enquanto arrasta e limpa ao sair', async () => {
    const w = await montar();
    const el = w.get('[data-testid="slot-vazio"]');
    await el.trigger('dragenter');
    expect(el.classes()).toContain('ring-2');
    await el.trigger('dragleave');
    expect(el.classes()).not.toContain('ring-2');
  });

  it('Story fica fora do Mês e, na Semana, segue o horário do slot (18h → 18h30)', async () => {
    const slots = [{ ...vazio, inicio: '2026-12-08T21:00:00Z' }];
    RamonPlannerAPI.periodo.mockImplementation(async (de, ate) =>
      resposta(slots, {}, { de, ate })
    );
    const w = await montar();
    expect(w.text()).not.toContain('RAMON.PLANNER.STORY');
    await w.get('[data-testid="aba-semana"]').trigger('click');
    await flushPromises();
    expect(w.get('[data-testid="linha-story"]').text()).toContain(
      '"hora":"18h30"'
    );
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

  it('trocar vindo da gaveta abre a outra opção', async () => {
    route.query = { peca: '9' };
    const w = await montar();
    w.findComponent({ name: 'PecaPainel' }).vm.$emit('trocar', 10);
    await flushPromises();
    expect(w.findComponent({ name: 'PecaPainel' }).props('pecaId')).toBe(10);
  });

  it('?visao=quadro mostra o Quadro; clicar num cartão abre a gaveta da peça', async () => {
    route.query = { visao: 'quadro' };
    const w = mount(Planner, {
      global: {
        stubs: { SlotPainel: true, PecaPainel: true, VisaoQuadro: true },
      },
    });
    await flushPromises();
    const quadro = w.findComponent({ name: 'VisaoQuadro' });
    expect(quadro.exists()).toBe(true);
    expect(w.findComponent({ name: 'VisaoMes' }).exists()).toBe(false);
    quadro.vm.$emit('abrir', { tipo: 'peca', id: 5 });
    await flushPromises();
    expect(w.findComponent({ name: 'PecaPainel' }).props('pecaId')).toBe(5);
  });

  it('gaveta aberta no Quadro recebe token e status, e acompanha a recarga', async () => {
    route.query = { visao: 'quadro' };
    const w = mount(Planner, {
      global: {
        stubs: { SlotPainel: true, PecaPainel: true, VisaoQuadro: true },
      },
    });
    await flushPromises();
    const quadro = w.findComponent({ name: 'VisaoQuadro' });
    quadro.vm.$emit('carregado', { tokenIg: false, status: { 5: 'montado' } });
    quadro.vm.$emit('abrir', { tipo: 'peca', id: 5 });
    await flushPromises();
    const painel = () => w.findComponent({ name: 'PecaPainel' });
    expect(painel().props('tokenIg')).toBe(false);
    expect(painel().props('status')).toBe('montado');
    quadro.vm.$emit('carregado', { tokenIg: false, status: { 5: 'agendado' } });
    await flushPromises();
    expect(painel().props('status')).toBe('agendado');
    expect(RamonConteudoAPI.get).not.toHaveBeenCalled();
  });

  it('peça aberta fora do Quadro busca token e status uma vez', async () => {
    route.query = { peca: '9' };
    const w = await montar();
    const painel = w.findComponent({ name: 'PecaPainel' });
    expect(RamonConteudoAPI.get).toHaveBeenCalledTimes(1);
    expect(painel.props('tokenIg')).toBe(false);
    expect(painel.props('status')).toBe('montado');
  });

  it('sem saber o token (busca pendente ou falha), a gaveta assume sem token', async () => {
    route.query = { peca: '9' };
    RamonConteudoAPI.get.mockReturnValue(new Promise(() => {}));
    let w = await montar();
    expect(w.findComponent({ name: 'PecaPainel' }).props('tokenIg')).toBe(
      false
    );

    RamonConteudoAPI.get.mockRejectedValue(new Error('x'));
    w = await montar();
    expect(w.findComponent({ name: 'PecaPainel' }).props('tokenIg')).toBe(
      false
    );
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
      global: { stubs: { SlotPainel: true } },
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

  // O backend devolve os dias do período pedido; o mock faz o mesmo.
  const porPeriodo = (slots = [vazio, cheio], extra = {}) =>
    RamonPlannerAPI.periodo.mockImplementation(async (de, ate) =>
      resposta(slots, extra, { de, ate })
    );

  it('aba Semana mostra 5 colunas e trocar de aba grava ?visao', async () => {
    porPeriodo();
    const w = await montar();
    await w.get('[data-testid="aba-semana"]').trigger('click');
    await flushPromises();
    expect(w.findAll('[data-testid="coluna-dia"]')).toHaveLength(5);
    expect(replace).toHaveBeenCalledWith({ query: { visao: 'semana' } });
    expect(RamonPlannerAPI.periodo).toHaveBeenLastCalledWith(
      '2026-12-07',
      '2026-12-13'
    );
  });

  it('aba Grid pede 45 dias para trás e 30 para frente e esconde a navegação do mês', async () => {
    route.query = { dia: '2027-01-05' };
    porPeriodo([{ ...cheio, inicio: '2027-01-03T15:00:00Z' }]);
    const w = await montar();
    await w.get('[data-testid="aba-grid"]').trigger('click');
    await flushPromises();
    expect(RamonPlannerAPI.periodo).toHaveBeenLastCalledWith(
      '2026-11-21',
      '2027-02-04'
    );
    expect(w.find('[data-testid="visao-grid"]').exists()).toBe(true);
    expect(w.find('[data-testid="mes-proximo"]').exists()).toBe(false);
    expect(replace).toHaveBeenCalledWith({
      query: { dia: '2027-01-05', visao: 'grid' },
    });
  });

  it('Semana: buraco aceita drop do mesmo formato e mostra a linha do Story', async () => {
    porPeriodo([{ ...vazio, inicio: '2026-12-08T15:00:00Z' }]);
    const w = await montar();
    await w.get('[data-testid="aba-semana"]').trigger('click');
    await flushPromises();
    await soltar(w.get('[data-testid="slot-vazio"]'), 20, 'carrossel');
    expect(RamonPlannerAPI.vincular).toHaveBeenCalledWith(20, 1);
    expect(w.text()).toContain('RAMON.PLANNER.STORY');
  });

  it('Lista é a visão padrão no celular', async () => {
    window.innerWidth = 390;
    porPeriodo();
    const w = await montar();
    expect(w.find('[data-testid="visao-lista"]').exists()).toBe(true);
    expect(w.find('[data-testid="visao-mes"]').exists()).toBe(false);
    expect(w.findAll('[data-testid="linha-lista"]').length).toBe(2);
    await w.get('[data-testid="linha-lista"]').trigger('click');
    expect(w.findComponent({ name: 'SlotPainel' }).exists()).toBe(true);
  });

  it('título do mês só capitaliza a primeira letra', async () => {
    route.query = { dia: '2027-01-05', visao: 'mes' };
    porPeriodo([]);
    const w = await montar();
    expect(w.get('h2').text()).toBe('Janeiro de 2027');
  });

  it('Lista mostra as datas comemorativas e o admin abre a janela', async () => {
    window.innerWidth = 390;
    route.query = {};
    const base = resposta([]);
    base.data.dias.find(d => d.data === '2026-12-10').eventos = [
      { id: 5, titulo: 'Dia X', nota: 'n' },
    ];
    RamonPlannerAPI.periodo.mockResolvedValue(base);
    const w = await montar();
    const linha = w.get('[data-testid="evento-lista"]');
    expect(linha.text()).toContain('Dia X');
    await linha.trigger('click');
    expect(w.get('[data-testid="evento-titulo"]').element.value).toBe('Dia X');
  });

  it('IdeiaJanela não cria duas vezes com clique duplo', async () => {
    let fim;
    RamonTemasAPI.criar.mockReturnValue(
      new Promise(resolve => {
        fim = resolve;
      })
    );
    const w = await montar();
    await w.get('[data-testid="peca-nova"]').trigger('click');
    await w.get('[data-testid="ideia-texto"]').setValue('Prazo do INSS');
    const ok = w.get('[data-testid="confirm-modal-confirm"]');
    await ok.trigger('click');
    await ok.trigger('click');
    expect(RamonTemasAPI.criar).toHaveBeenCalledTimes(1);
    expect(ok.element.disabled).toBe(true);
    fim({ data: {} });
    await flushPromises();
  });

  it('"Subir plano" (no "⋯" da página, 7.1) abre o seletor de arquivo escondido', async () => {
    const w = await montar();
    const input = w.get('[data-testid="subir-plano"]');
    const click = vi.spyOn(input.element, 'click');
    await w.get('[data-testid="pagina-mais-acoes"]').trigger('click');
    await w.get('[data-testid="subir-plano-botao"]').trigger('click');
    // o seletor e a janela ficam fora do menu, que fecha ao clicar
    expect(w.find('[data-testid="subir-plano"]').exists()).toBe(true);
    expect(click).toHaveBeenCalled();
    expect(input.classes()).toContain('hidden');
  });

  it('admin cria evento no dia', async () => {
    route.query = { dia: '2027-01-24' };
    porPeriodo([]);
    RamonPlannerAPI.criarEvento.mockResolvedValue({ data: {} });
    const w = await montar();
    await w
      .get('[data-dia="2027-01-24"] [data-testid="evento-novo"]')
      .trigger('click');
    await w.get('[data-testid="evento-titulo"]').setValue('Dia do Aposentado');
    await w.get('[data-testid="evento-salvar"]').trigger('click');
    await flushPromises();
    expect(RamonPlannerAPI.criarEvento).toHaveBeenCalledWith({
      data: '2027-01-24',
      titulo: 'Dia do Aposentado',
      nota: '',
    });
    expect(w.find('[data-testid="evento-titulo"]').exists()).toBe(false);
    expect(RamonPlannerAPI.periodo).toHaveBeenCalledTimes(2);
  });

  it('clicar no evento edita e apaga', async () => {
    porPeriodo([]);
    RamonPlannerAPI.atualizarEvento.mockResolvedValue({ data: {} });
    RamonPlannerAPI.apagarEvento.mockResolvedValue({ data: {} });
    const base = resposta([]);
    base.data.dias.find(d => d.data === '2026-12-10').eventos = [
      { id: 5, titulo: 'Dia X', nota: 'n' },
    ];
    RamonPlannerAPI.periodo.mockResolvedValue(base);
    const w = await montar();
    await w.get('[data-testid="evento"]').trigger('click');
    await w.get('[data-testid="evento-titulo"]').setValue('Dia Y');
    await w.get('[data-testid="evento-salvar"]').trigger('click');
    await flushPromises();
    expect(RamonPlannerAPI.atualizarEvento).toHaveBeenCalledWith(5, {
      data: '2026-12-10',
      titulo: 'Dia Y',
      nota: 'n',
    });
    await w.get('[data-testid="evento"]').trigger('click');
    await w.get('[data-testid="evento-apagar"]').trigger('click');
    await flushPromises();
    expect(RamonPlannerAPI.apagarEvento).toHaveBeenCalledWith(5);
  });

  it('advogada não vê "+ Peça", "+" do dia nem subir plano', async () => {
    RamonPlannerAPI.periodo.mockResolvedValue(
      resposta([vazio], { pode_editar: false })
    );
    const w = await montar();
    expect(w.find('[data-testid="peca-nova"]').exists()).toBe(false);
    expect(w.find('[data-testid="evento-novo"]').exists()).toBe(false);
    expect(w.find('[data-testid="subir-plano"]').exists()).toBe(false);
  });

  it('+ Peça cria ideia na fila de temas', async () => {
    RamonTemasAPI.criar.mockResolvedValue({ data: {} });
    const w = await montar();
    await w.get('[data-testid="peca-nova"]').trigger('click');
    await w.get('[data-testid="ideia-texto"]').setValue('Prazo do INSS');
    await w.get('[data-testid="ideia-tese"]').setValue('previdenciario');
    await w.get('[data-testid="confirm-modal-confirm"]').trigger('click');
    await flushPromises();
    expect(RamonTemasAPI.criar).toHaveBeenCalledWith({
      texto: 'Prazo do INSS',
      tese: 'previdenciario',
    });
    expect(w.find('[data-testid="ideia-texto"]').exists()).toBe(false);
    expect(RamonPlannerAPI.periodo).toHaveBeenCalledTimes(2);
    expect(useAlert).toHaveBeenCalledWith('RAMON.PLANNER.IDEIA_ENVIADA');
  });

  it('subir plano com trabalho pede confirmação e reenvia com confirmar', async () => {
    RamonCalendarioAPI.importar
      .mockRejectedValueOnce({
        response: {
          status: 409,
          data: { precisa_confirmar: true, editados: 2 },
        },
      })
      .mockResolvedValueOnce({ data: { gravados: 4 } });
    const w = await montar();
    const input = w.get('[data-testid="subir-plano"]');
    Object.defineProperty(input.element, 'files', {
      value: [{ text: async () => '{}' }], // jsdom não tem File#text
    });
    await input.trigger('change');
    await flushPromises();
    expect(RamonCalendarioAPI.importar).toHaveBeenCalledWith('{}', false);
    expect(w.text()).toContain('RAMON.PLANNER.PLANO.SOBRESCREVER_MSG {"n":2}');
    await w.get('[data-testid="confirm-modal-confirm"]').trigger('click');
    await flushPromises();
    expect(RamonCalendarioAPI.importar).toHaveBeenLastCalledWith('{}', true);
    expect(RamonPlannerAPI.periodo).toHaveBeenCalledTimes(2);
  });

  it('rota antiga do Calendário redireciona para o planner em Mês', () => {
    const antiga = routes.find(r => r.name === 'ramon_marketing_calendario');
    expect(antiga.redirect({ params: { accountId: '1' } })).toEqual({
      name: 'ramon_marketing_planner',
      params: { accountId: '1' },
      query: { visao: 'mes' },
    });
  });
});
