import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils';
import { ref } from 'vue';
import RamonEsteiraAPI from 'dashboard/api/ramonEsteira';
import ChegadasAPI from 'dashboard/api/ramonChegadas';
import LeadsAPI from 'dashboard/api/leads';
import Hoje from '../Hoje.vue';
import { oferecerDesfazer } from '../../components/AvisoDesfazer.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const push = vi.fn();
let query = {};
vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
  useRoute: () => ({ query }),
}));

const dispatch = vi.fn();
const painel = ref(null);
const painelFlags = ref({ hasError: false });
const papel = ref('administrator');
const times = ref([]);
const sugestoes = ref([]);
const conversaAberta = ref(null);
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch }),
  useStoreGetters: () => ({
    'ramonDashboard/getData': painel,
    'ramonDashboard/getUIFlags': painelFlags,
    'copilotSuggestions/getSuggestions': sugestoes,
    'copilotSuggestions/getUIFlags': ref({ hasError: false }),
    getCurrentUser: ref({ name: 'Eduardo Schlata' }),
    getCurrentRole: papel,
    'teams/getMyTeams': times,
  }),
  useMapGetter: () => ref(null),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params) => ({ name, params }),
  }),
}));
const alerta = vi.fn();
vi.mock('dashboard/composables', () => ({ useAlert: (...a) => alerta(...a) }));

let teclas = {};
vi.mock('dashboard/composables/useKeyboardEvents', () => ({
  useKeyboardEvents: mapa => {
    teclas = mapa;
  },
}));

vi.mock('dashboard/api/ramonEsteira', () => ({
  default: { get: vi.fn(), done: vi.fn(), snooze: vi.fn(), desfazer: vi.fn() },
}));
vi.mock('dashboard/api/ramonChegadas', () => ({
  default: { meuDia: vi.fn() },
}));
vi.mock('dashboard/api/leads', () => ({ default: { get: vi.fn() } }));
vi.mock('../../components/AvisoDesfazer.vue', () => ({
  default: {},
  oferecerDesfazer: vi.fn(),
}));

const abrirConversa = vi.fn();
const fecharConversa = vi.fn();
vi.mock('../../composables/useDockNaTela', () => ({
  useDockNaTela: () => ({ conversaAberta, abrirConversa, fecharConversa }),
}));
const abrirLead = vi.fn();
const abrirNaCaixa = vi.fn();
vi.mock('../../composables/useAbrirNoFunil', () => ({
  useAbrirNoFunil: () => ({ abrirLead, abrirNaCaixa }),
}));

const fila = () => ({
  items: [
    {
      lead_id: 1,
      name: 'Sebastião Ramos',
      grupo: 'responder',
      esperando_desde: Date.now() / 1000 - 2400,
      stage_name: 'Qualificação',
      thesis_name: 'Auxílio-acidente',
      conversation_id: 9,
      task_id: null,
      last_message: { content: 'Consegui o laudo', incoming: true },
      reasons: [{ key: 'CLIENT_WAITING' }],
    },
    {
      lead_id: 2,
      name: 'Maria de Lourdes',
      grupo: 'retomar',
      stage_name: 'Novo',
      contact_id: 40,
      task_id: 7,
      reasons: [{ key: 'TASK_TODAY', params: { title: 'Cobrar CNIS' } }],
    },
    {
      lead_id: 3,
      name: 'Ivone Castro',
      grupo: 'reuniao',
      stage_name: 'Proposta',
      task_id: 8,
      task_kind: 'meeting',
      reasons: [{ key: 'TASK_TODAY', params: { title: 'Reunião' } }],
    },
  ],
  board: { fila: 'time' },
});

enableAutoUnmount(afterEach);
const id = nome => `[data-testid="${nome}"]`;
const montar = async () => {
  const wrapper = mount(Hoje, {
    global: {
      mocks: { $t: k => k },
      stubs: { ConversationDock: true, AtendimentosHoje: true },
    },
  });
  await flushPromises();
  return wrapper;
};
const agora = wrapper => wrapper.find(`${id('agora')} h2`).text();

describe('Hoje.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.innerWidth = 1400;
    query = {};
    papel.value = 'administrator';
    times.value = [];
    sugestoes.value = [];
    conversaAberta.value = null;
    painelFlags.value = { hasError: false };
    painel.value = { goal: { done: 3, target: 8 }, agenda_today: [] };
    dispatch.mockResolvedValue();
    RamonEsteiraAPI.get.mockResolvedValue({ data: fila() });
    RamonEsteiraAPI.done.mockResolvedValue({ data: { atividade_id: 55 } });
    RamonEsteiraAPI.snooze.mockResolvedValue({ data: { atividade_id: 56 } });
    LeadsAPI.get.mockResolvedValue({
      data: {
        payload: [
          {
            id: 30,
            name: 'Rosana',
            apto_situacao: 'aguardando',
            apto_dias_restantes: 2,
          },
          { id: 31, name: 'Davi', apto_situacao: 'devolvido' },
        ],
      },
    });
    ChegadasAPI.meuDia.mockResolvedValue({
      data: { payload: { hoje: [], semana: [], esteira: [] } },
    });
  });

  it('mostra o lead da vez, os que vêm depois e quantos há de cada tipo', async () => {
    const wrapper = await montar();
    expect(agora(wrapper)).toBe('Sebastião Ramos');
    expect(wrapper.find(id('agora-mensagem')).text()).toBe('Consegui o laudo');
    expect(wrapper.findAll(id('depois-item'))).toHaveLength(2);
    const totais = ['responder', 'retomar', 'reuniao', 'decisao'].map(nome =>
      wrapper.find(`${id(`grupo-${nome}`)} b`).text()
    );
    expect(totais).toEqual(['1', '1', '1', '1']);
  });

  it('clicar num bloco filtra; clicar de novo volta a tudo', async () => {
    const wrapper = await montar();
    await wrapper.find(id('grupo-retomar')).trigger('click');
    expect(agora(wrapper)).toBe('Maria de Lourdes');
    expect(wrapper.find(id('depois')).exists()).toBe(false);
    await wrapper.find(id('grupo-retomar')).trigger('click');
    expect(wrapper.findAll(id('depois-item'))).toHaveLength(2);
  });

  it('o bloco da decisão mostra só as decisões, uma vez', async () => {
    const wrapper = await montar();
    await wrapper.find(id('grupo-decisao')).trigger('click');
    expect(wrapper.findAll(id('decisao'))).toHaveLength(1);
    expect(wrapper.find(id('agora')).exists()).toBe(false);
  });

  it('Feito registra, passa ao próximo e o Desfazer traz o lead de volta', async () => {
    const wrapper = await montar();
    await wrapper.find(id('agora-feito')).trigger('click');
    await flushPromises();
    expect(RamonEsteiraAPI.done).toHaveBeenCalledWith(1);
    expect(agora(wrapper)).toBe('Maria de Lourdes');
    expect(dispatch).toHaveBeenCalledWith('ramonDashboard/fetch');

    RamonEsteiraAPI.desfazer.mockResolvedValue({});
    const oferta = oferecerDesfazer.mock.calls[0];
    await oferta.find(arg => typeof arg === 'function')();
    await flushPromises();
    expect(agora(wrapper)).toBe('Sebastião Ramos');
  });

  it('erro ao marcar Feito: avisa e o lead continua na frente', async () => {
    RamonEsteiraAPI.done.mockRejectedValue(new Error('500'));
    const wrapper = await montar();
    await wrapper.find(id('agora-feito')).trigger('click');
    await flushPromises();
    expect(alerta).toHaveBeenCalledWith('RAMON.HOJE.ERRO_ACAO');
    expect(agora(wrapper)).toBe('Sebastião Ramos');
  });

  it('lembrete: escolhe o dia e o lead sai da frente', async () => {
    const wrapper = await montar();
    await wrapper.find(id('agora-lembrar')).trigger('click');
    await wrapper.find(id('lembrete-TRES_DIAS')).trigger('click');
    await flushPromises();
    expect(RamonEsteiraAPI.snooze).toHaveBeenCalledWith(
      1,
      null,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
    );
    expect(agora(wrapper)).toBe('Maria de Lourdes');
  });

  it('reunião não se adia: remarca no lead', async () => {
    const wrapper = await montar();
    await wrapper.find(id('grupo-reuniao')).trigger('click');
    await wrapper.find(id('agora-lembrar')).trigger('click');
    expect(wrapper.find(id('lembrete-menu')).exists()).toBe(false);
    expect(abrirLead).toHaveBeenCalledWith(3);
  });

  it('Próxima manda para o fim; escolher na lista traz para a frente', async () => {
    const wrapper = await montar();
    await wrapper.find(id('agora-proxima')).trigger('click');
    expect(agora(wrapper)).toBe('Maria de Lourdes');
    const ultimo = wrapper.findAll(id('depois-item'))[1];
    expect(ultimo.text()).toContain('Sebastião Ramos');
    await ultimo.trigger('click');
    expect(agora(wrapper)).toBe('Sebastião Ramos');
  });

  it('abrir: conversa ao lado; no celular, na caixa; sem conversa, o histórico', async () => {
    const wrapper = await montar();
    await wrapper.find(id('agora-abrir')).trigger('click');
    expect(abrirConversa).toHaveBeenCalledWith(9);
    window.innerWidth = 390;
    await wrapper.find(id('agora-abrir')).trigger('click');
    expect(abrirNaCaixa).toHaveBeenCalledWith(9);
    await wrapper.find(id('grupo-retomar')).trigger('click');
    await wrapper.find(id('agora-abrir')).trigger('click');
    expect(push).toHaveBeenCalledWith({
      name: 'ramon_linha_da_vida',
      params: { contactId: 40 },
    });
  });

  it('teclas agem no lead da vez, menos com a conversa aberta', async () => {
    const wrapper = await montar();
    teclas.KeyP.action();
    await flushPromises();
    expect(agora(wrapper)).toBe('Maria de Lourdes');
    conversaAberta.value = 9;
    teclas.KeyF.action();
    expect(RamonEsteiraAPI.done).not.toHaveBeenCalled();
  });

  it('fila que não carregou nunca vira "tudo em dia"', async () => {
    RamonEsteiraAPI.get.mockRejectedValueOnce(new Error('500'));
    const wrapper = await montar();
    expect(wrapper.find(id('hoje-erro')).exists()).toBe(true);
    expect(wrapper.find(id('hoje-vazio')).exists()).toBe(false);
    expect(wrapper.find(`${id('grupo-responder')} b`).text()).toBe('–');
    await wrapper
      .find(`${id('hoje-erro')} ${id('aviso-falha-tentar')}`)
      .trigger('click');
    await flushPromises();
    expect(agora(wrapper)).toBe('Sebastião Ramos');
  });

  it('recarregar que falha mantém a fila na tela, com o aviso', async () => {
    const wrapper = await montar();
    let falhar;
    RamonEsteiraAPI.get.mockReturnValueOnce(
      new Promise((_, reject) => {
        falhar = reject;
      })
    );
    await wrapper.find(id('pagina-mais-acoes')).trigger('click');
    await wrapper.find(id('recarregar')).trigger('click');
    expect(wrapper.find(id('hoje-coluna')).classes()).toContain('opacity-50');
    falhar(new Error('500'));
    await flushPromises();
    expect(wrapper.find(id('hoje-erro')).exists()).toBe(true);
    expect(agora(wrapper)).toBe('Sebastião Ramos');
  });

  it('Feito com uma leitura no meio: o lead não volta', async () => {
    const wrapper = await montar();
    let responder;
    RamonEsteiraAPI.get.mockReturnValueOnce(
      new Promise(r => {
        responder = r;
      })
    );
    await wrapper.find(id('pagina-mais-acoes')).trigger('click');
    await wrapper.find(id('recarregar')).trigger('click');
    const semEle = { ...fila(), items: fila().items.slice(1) };
    RamonEsteiraAPI.get.mockResolvedValue({ data: semEle });
    await wrapper.find(id('agora-feito')).trigger('click');
    await flushPromises();
    responder({ data: fila() });
    await flushPromises();
    expect(agora(wrapper)).toBe('Maria de Lourdes');
  });

  it('Desfazer de quem já voltou à fila não repete o lead', async () => {
    const wrapper = await montar();
    await wrapper.find(id('agora-feito')).trigger('click');
    await flushPromises();
    await wrapper.find(id('pagina-mais-acoes')).trigger('click');
    await wrapper.find(id('recarregar')).trigger('click');
    await flushPromises();
    RamonEsteiraAPI.desfazer.mockResolvedValue({});
    await oferecerDesfazer.mock.calls[0].find(a => typeof a === 'function')();
    await flushPromises();
    expect(agora(wrapper)).toBe('Sebastião Ramos');
    expect(wrapper.findAll(id('depois-item'))).toHaveLength(2);
  });

  it('mudou o lead da vez, a conversa do anterior fecha', async () => {
    const wrapper = await montar();
    conversaAberta.value = 9;
    await wrapper.find(id('grupo-retomar')).trigger('click');
    expect(fecharConversa).toHaveBeenCalled();
  });

  it('com o menu do lembrete aberto, as teclas não agem', async () => {
    const wrapper = await montar();
    await wrapper.find(id('agora-lembrar')).trigger('click');
    teclas.KeyF.action();
    expect(RamonEsteiraAPI.done).not.toHaveBeenCalled();
  });

  it('decisões ainda chegando: esqueleto e "–", nunca "nada espera"', async () => {
    LeadsAPI.get.mockReturnValue(new Promise(() => {}));
    const wrapper = await montar();
    expect(wrapper.find(id('decisao-vazia')).exists()).toBe(false);
    expect(wrapper.find(id('decisao-carregando')).exists()).toBe(true);
    expect(wrapper.find(`${id('grupo-decisao')} b`).text()).toBe('–');
  });

  it('?sugestoes= abre direto nas sugestões da IA', async () => {
    query = { sugestoes: 'todas' };
    sugestoes.value = [{ id: 1, kind: 'alert', lead_name: 'Ana', payload: {} }];
    const wrapper = await montar();
    expect(wrapper.find(id('decisao-sugestoes-lista')).exists()).toBe(true);
  });

  it('jurídico: decisões e a agenda do ADVBOX, sem a fila de vendas', async () => {
    papel.value = 'agent';
    times.value = [{ name: 'advogados' }];
    const wrapper = await montar();
    expect(wrapper.find(id('decisao')).exists()).toBe(true);
    expect(wrapper.find(id('grupo-responder')).exists()).toBe(false);
    expect(RamonEsteiraAPI.get).not.toHaveBeenCalled();
    expect(ChegadasAPI.meuDia).toHaveBeenCalledTimes(1);
  });

  it('recepção: a agenda, sem fila nem decisões e sem gastar cota do ADVBOX', async () => {
    papel.value = 'agent';
    times.value = [{ name: 'recepção' }];
    const wrapper = await montar();
    expect(wrapper.find(id('agenda-hoje')).exists()).toBe(true);
    expect(wrapper.find(id('decisao')).exists()).toBe(false);
    expect(RamonEsteiraAPI.get).not.toHaveBeenCalled();
    expect(ChegadasAPI.meuDia).not.toHaveBeenCalled();
  });

  it('recepção: a agenda que não carregou avisa e deixa tentar de novo', async () => {
    papel.value = 'agent';
    times.value = [{ name: 'recepção' }];
    painel.value = null;
    painelFlags.value = { hasError: true };
    const wrapper = await montar();
    expect(wrapper.find(id('agenda-erro')).exists()).toBe(true);
    expect(wrapper.find(id('agenda-vazia')).exists()).toBe(false);
  });

  it('times não carregaram: o agente fica no mais restrito, com o aviso', async () => {
    papel.value = 'agent';
    dispatch.mockImplementation(acao =>
      acao === 'teams/get'
        ? Promise.reject(new Error('500'))
        : Promise.resolve()
    );
    const wrapper = await montar();
    expect(wrapper.find(id('times-erro')).exists()).toBe(true);
    expect(wrapper.find(id('grupo-responder')).exists()).toBe(false);
    expect(RamonEsteiraAPI.get).not.toHaveBeenCalled();
  });
});
