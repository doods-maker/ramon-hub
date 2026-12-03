import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Calendario from '../Calendario.vue';
import RamonCalendarioAPI from 'dashboard/api/ramonCalendario';
import SlotPainel from '../../components/conteudo/SlotPainel.vue';

vi.mock('dashboard/api/ramonCalendario', () => ({
  default: { mes: vi.fn(), importar: vi.fn() },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('@vueuse/core', () => ({ onKeyStroke: vi.fn() }));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key, args) => (args ? `${key} ${JSON.stringify(args)}` : key),
    te: key => !key.endsWith('.ARQUIVADO'),
  }),
}));

const slot = (extra = {}) => ({
  id: 1,
  inicio: '2026-12-02T15:00:00Z', // quarta, 12h em Brasília
  formato: 'reel',
  tema: 'Tema do reel',
  tese: 'bpc',
  roteiro: '',
  roteiro_aprovado: true,
  gravado: false,
  novidade: false,
  editado: false,
  ...extra,
});
const peca = {
  id: 9,
  gancho: 'Gancho X',
  tipo: 'reel',
  trial: false,
  status: 'agendado',
  agendado_para: '2026-12-03T14:00:00Z',
  quando: '2026-12-03T14:00:00Z',
  capa: null,
  permalink: 'https://instagram.com/p/x',
  slot_id: null,
};
const FORMATOS = ['carrossel', 'estatico', 'reel', 'trial_reel'];
const resposta = (extra = {}) => ({
  data: {
    slots: [slot()],
    pecas: [peca],
    pode_editar: true,
    formatos: FORMATOS,
    ...extra,
  },
});

const montar = async () => {
  const w = mount(Calendario, {
    global: { stubs: { SlotPainel: true, RamonPageHeader: true } },
  });
  await flushPromises();
  return w;
};

describe('Calendario', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T15:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('monta 5 colunas e põe slot e peça no dia certo', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(resposta());
    const w = await montar();
    expect(RamonCalendarioAPI.mes).toHaveBeenCalledWith('2026-12');
    expect(w.findAll('[data-testid="coluna"]')).toHaveLength(5);
    const dia = d => w.find(`[data-dia="${d}"]`);
    expect(dia('2026-12-02').find('[data-testid="slot"]').text()).toContain(
      'Tema do reel'
    );
    expect(dia('2026-12-02').text()).toContain(
      'RAMON.CALENDARIO.ROTEIRO_APROVADO'
    );
    const pecaDia = dia('2026-12-03').find('[data-testid="peca-dia"]');
    expect(pecaDia.text()).toContain('Gancho X');
    expect(pecaDia.find('a').attributes('href')).toBe(peca.permalink);
  });

  it('trocar de mês chama a API com mes', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(resposta());
    const w = await montar();
    await w.find('[data-testid="mes-proximo"]').trigger('click');
    expect(RamonCalendarioAPI.mes).toHaveBeenLastCalledWith('2027-01');
    await w.find('[data-testid="mes-anterior"]').trigger('click');
    await w.find('[data-testid="mes-anterior"]').trigger('click');
    expect(RamonCalendarioAPI.mes).toHaveBeenLastCalledWith('2026-11');
  });

  it('mês sem horário mostra o vazio', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(resposta({ slots: [] }));
    const w = await montar();
    expect(w.find('[data-testid="vazio"]').exists()).toBe(true);
  });

  it('pode_editar false esconde subir-plano', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(resposta({ pode_editar: false }));
    const w = await montar();
    expect(w.find('[data-testid="subir-plano"]').exists()).toBe(false);
  });

  it('subir com 409 abre a confirmação e reenvia com confirmar', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(resposta());
    RamonCalendarioAPI.importar
      .mockRejectedValueOnce({
        response: {
          status: 409,
          data: { precisa_confirmar: true, editados: 2 },
        },
      })
      .mockResolvedValueOnce({ data: { gravados: 4 } });
    const w = await montar();
    const input = w.find('[data-testid="subir-plano"]');
    Object.defineProperty(input.element, 'files', {
      value: [{ text: async () => '{}' }], // jsdom não tem File#text
    });
    await input.trigger('change');
    await flushPromises();
    expect(RamonCalendarioAPI.importar).toHaveBeenCalledWith('{}', false);
    expect(w.text()).toContain('RAMON.CALENDARIO.SOBRESCREVER_MSG {"n":2}');
    const botoes = w.findAll('button');
    await botoes[botoes.length - 1].trigger('click');
    await flushPromises();
    expect(RamonCalendarioAPI.importar).toHaveBeenLastCalledWith('{}', true);
  });

  it('clique no slot abre o painel com o horário e os formatos', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(resposta());
    const w = await montar();
    await w.find('[data-testid="slot"]').trigger('click');
    const painel = w.findComponent(SlotPainel);
    expect(painel.exists()).toBe(true);
    expect(painel.props('horario').id).toBe(1);
    expect(painel.props('formatos')).toEqual(FORMATOS);
  });

  it('salvar no painel recarrega o mês', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(resposta());
    const w = await montar();
    await w.find('[data-testid="slot"]').trigger('click');
    w.findComponent(SlotPainel).vm.$emit('changed', slot());
    await flushPromises();
    expect(RamonCalendarioAPI.mes).toHaveBeenCalledTimes(2);
  });

  it('horário editado à mão mostra a marca Editado', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(
      resposta({ slots: [slot({ editado: true })] })
    );
    const w = await montar();
    expect(w.find('[data-testid="editado"]').text()).toBe(
      'RAMON.CALENDARIO.EDITADO'
    );
  });

  it('sem marca Editado quando o horário não foi editado', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(resposta());
    const w = await montar();
    expect(w.find('[data-testid="editado"]').exists()).toBe(false);
  });

  it('peça publicada fora do hub entra pelo quando, com a capa 9:16 do reel', async () => {
    const fora = {
      ...peca,
      id: 10,
      gancho: 'Fora do hub',
      status: 'publicado',
      agendado_para: null,
      quando: '2026-12-04T13:00:00Z',
      capa: 'https://m/capa.jpg',
    };
    RamonCalendarioAPI.mes.mockResolvedValue(resposta({ pecas: [fora] }));
    const w = await montar();
    const pecaDia = w.find('[data-dia="2026-12-04"] [data-testid="peca-dia"]');
    expect(pecaDia.text()).toContain('Fora do hub');
    expect(pecaDia.find('[data-testid="capa"]').attributes('src')).toBe(
      'https://m/capa.jpg'
    );
    expect(pecaDia.find('[data-testid="capa"]').classes()).toContain(
      'aspect-[9/16]'
    );
  });

  it('capa de carrossel é 4:5', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(
      resposta({
        pecas: [{ ...peca, tipo: 'carrossel', capa: 'https://m/c.jpg' }],
      })
    );
    const w = await montar();
    expect(w.find('[data-testid="capa"]').classes()).toContain('aspect-[4/5]');
  });

  it('status desconhecido mostra o texto cru', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(
      resposta({ pecas: [{ ...peca, status: 'arquivado' }] })
    );
    const w = await montar();
    expect(w.find('[data-testid="peca-dia"]').text()).toContain('arquivado');
    expect(w.find('[data-testid="peca-dia"]').text()).not.toContain(
      'RAMON.CALENDARIO.STATUS'
    );
  });

  it('trocar de mês rápido ignora a resposta do mês que ficou para trás', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(resposta());
    const w = await montar();
    let soltarAntigo;
    RamonCalendarioAPI.mes
      .mockImplementationOnce(
        () =>
          new Promise(resolve => {
            soltarAntigo = resolve;
          })
      )
      .mockResolvedValueOnce(resposta({ slots: [], pecas: [] }));
    await w.find('[data-testid="mes-proximo"]').trigger('click');
    await w.find('[data-testid="mes-proximo"]').trigger('click');
    await flushPromises();
    soltarAntigo(resposta());
    await flushPromises();
    expect(w.findAll('[data-testid="slot"]')).toHaveLength(0);
    expect(w.find('[data-testid="vazio"]').exists()).toBe(true);
  });

  it('erro ao carregar limpa horários e peças', async () => {
    RamonCalendarioAPI.mes.mockResolvedValue(resposta());
    const w = await montar();
    expect(w.findAll('[data-testid="slot"]')).toHaveLength(1);
    RamonCalendarioAPI.mes.mockRejectedValueOnce(new Error('falhou'));
    await w.find('[data-testid="mes-proximo"]').trigger('click');
    await flushPromises();
    expect(w.findAll('[data-testid="slot"]')).toHaveLength(0);
    expect(w.findAll('[data-testid="peca-dia"]')).toHaveLength(0);
    expect(w.text()).toContain('RAMON.CALENDARIO.LOAD_ERROR');
  });
});
