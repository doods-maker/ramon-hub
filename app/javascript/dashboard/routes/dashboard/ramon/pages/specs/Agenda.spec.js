import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils';
import { ref } from 'vue';
import Agenda from '../Agenda.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const routerPush = vi.fn();
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush, replace: vi.fn() }),
  useRoute: () => ({ query: {} }),
}));

const dispatchSpy = vi.fn();
const tasksRef = ref([]);
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: dispatchSpy }),
  useMapGetter: () => ref(null),
  useStoreGetters: () => ({
    getCurrentUserID: ref(1),
    getCurrentRole: ref('administrator'),
    'leadTasks/getAccountTasks': tasksRef,
    'leadTasks/getUIFlags': ref({ isFetching: false, hasError: false }),
  }),
}));

vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params) => ({ name, params }),
  }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));

const googleEventos = [];
const feriados = {};
const membrosGoogle = [];
vi.mock('dashboard/api/ramonAgenda', () => ({
  default: {
    google: vi.fn(() =>
      Promise.resolve({
        data: { payload: googleEventos, membros: membrosGoogle },
      })
    ),
    feriados: vi.fn(() => Promise.resolve({ data: { feriados } })),
  },
}));

// O dock real puxa a ConversationBox inteira; a Concluir/Remarcar tem specs próprios.
vi.mock('../../components/kanban/ConversationDock.vue', () => ({
  default: { name: 'ConversationDock', render: () => null },
}));
vi.mock('../../components/lead/LeadNextAction.vue', () => ({
  default: {
    name: 'LeadNextAction',
    props: ['leadId', 'taskId'],
    render: () => null,
  },
}));

enableAutoUnmount(afterEach);

const hojeAs = hora => {
  const d = new Date();
  d.setHours(hora, 0, 0, 0);
  return d.toISOString();
};

const reuniao = () => ({
  id: 11,
  lead_id: 7,
  lead_name: 'Cliente Fictício',
  title: 'Reunião de fechamento',
  kind: 'meeting',
  due_at: hojeAs(15),
  meet_url: 'https://meet.example.com/abc',
  conversation_id: 90,
  completed_at: null,
});

const mountAgenda = async () => {
  localStorage.setItem('ramon_agenda_view', 'day');
  const wrapper = mount(Agenda, {
    global: {
      mocks: { $t: k => k },
      stubs: { ConexaoGoogle: true, teleport: true },
    },
  });
  await flushPromises();
  return wrapper;
};

describe('Agenda.vue — ações no clique (HJ-10)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tasksRef.value = [reuniao()];
    googleEventos.length = 0;
  });

  it('clicar no compromisso abre as ações dele ali mesmo, sem ir ao Funil', async () => {
    const wrapper = await mountAgenda();
    await wrapper.find('[data-testid="agenda-task"]').trigger('click');
    expect(routerPush).not.toHaveBeenCalled();
    const janela = wrapper.find('[data-testid="agenda-compromisso"]');
    expect(janela.exists()).toBe(true);
    // Concluir e Remarcar = os do painel do lead, para esta tarefa
    expect(wrapper.findComponent({ name: 'LeadNextAction' }).props()).toEqual({
      leadId: 7,
      taskId: 11,
    });
  });

  it('Abrir conversa abre ao lado, na Agenda; Entrar no Meet abre o link; Abrir lead vai ao Funil', async () => {
    const abrirJanela = vi.spyOn(window, 'open').mockImplementation(() => {});
    const wrapper = await mountAgenda();
    expect(wrapper.findComponent({ name: 'ConversationDock' }).exists()).toBe(
      true
    );
    const abrir = () =>
      wrapper.find('[data-testid="agenda-task"]').trigger('click');

    await abrir();
    await wrapper
      .find('[data-testid="agenda-compromisso-meet"]')
      .trigger('click');
    expect(abrirJanela).toHaveBeenCalledWith(
      'https://meet.example.com/abc',
      '_blank',
      'noopener'
    );

    await wrapper
      .find('[data-testid="agenda-compromisso-conversa"]')
      .trigger('click');
    expect(routerPush).not.toHaveBeenCalled();
    expect(dispatchSpy).toHaveBeenCalledWith('leads/openDock', 90);
    // a janela sai da frente da conversa
    expect(wrapper.find('[data-testid="agenda-compromisso"]').exists()).toBe(
      false
    );

    await abrir();
    await wrapper
      .find('[data-testid="agenda-compromisso-lead"]')
      .trigger('click');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_funil',
      params: undefined,
    });
    expect(dispatchSpy).toHaveBeenCalledWith('leads/select', 7);
    abrirJanela.mockRestore();
  });

  it('concluiu a tarefa: a janela fecha sozinha', async () => {
    const wrapper = await mountAgenda();
    await wrapper.find('[data-testid="agenda-task"]').trigger('click');
    tasksRef.value = [{ ...reuniao(), completed_at: new Date().toISOString() }];
    await flushPromises();
    expect(wrapper.find('[data-testid="agenda-compromisso"]').exists()).toBe(
      false
    );
  });

  it('tarefa já feita não é botão: nunca abre uma janela vazia', async () => {
    tasksRef.value = [{ ...reuniao(), completed_at: new Date().toISOString() }];
    const wrapper = await mountAgenda();
    const feita = wrapper.find('[data-testid="agenda-item"]');
    expect(feita.element.tagName).toBe('DIV');
    await feita.trigger('click');
    expect(wrapper.find('[data-testid="agenda-compromisso"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="agenda-task"]').exists()).toBe(false);
  });

  it('compromisso do Google não é botão: só o link "Abrir no Google Agenda"', async () => {
    tasksRef.value = [];
    googleEventos.push({
      user_id: 1,
      inicio: hojeAs(10),
      fim: hojeAs(11),
      titulo: 'Compromisso fictício',
      link: 'https://calendar.example.com/e1',
    });
    const wrapper = await mountAgenda();
    const google = wrapper.find('[data-testid="agenda-item"]');
    expect(google.element.tagName).toBe('DIV');
    expect(google.classes()).not.toContain('hover:bg-n-alpha-2');
    const link = google.find('[data-testid="agenda-google-link"]');
    expect(link.attributes()).toMatchObject({
      href: 'https://calendar.example.com/e1',
      target: '_blank',
      rel: 'noopener noreferrer',
    });
    expect(wrapper.find('[data-testid="agenda-task"]').exists()).toBe(false);
  });
});

describe('Agenda.vue — filtros dizem qual está ligado (HJ-18, 7.4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tasksRef.value = [];
  });

  const ligado = (wrapper, id) =>
    wrapper.find(`[data-testid="${id}"]`).attributes('aria-pressed');

  it('visão e tipo são seletores segmentados com nome de grupo; o ligado tem aria-pressed', async () => {
    const wrapper = await mountAgenda();
    const visao = wrapper.find('[data-testid="agenda-view-switch"]');
    expect(visao.attributes('role')).toBe('group');
    expect(visao.attributes('aria-label')).toBe('RAMON.AGENDA.GRUPO_VISAO');
    expect(ligado(wrapper, 'agenda-view-day')).toBe('true');
    expect(ligado(wrapper, 'agenda-view-week')).toBe('false');

    // rótulo à vista ao lado do grupo, e o mesmo nome no grupo para o leitor de tela
    const tipo = wrapper.find('[data-testid="agenda-tipo"]');
    expect(tipo.text()).toContain('RAMON.AGENDA.GRUPO_TIPO');
    expect(tipo.find('[role="group"]').attributes('aria-label')).toBe(
      'RAMON.AGENDA.GRUPO_TIPO'
    );
    expect(ligado(wrapper, 'agenda-filter-all')).toBe('true');
    await wrapper
      .find('[data-testid="agenda-filter-meeting"]')
      .trigger('click');
    expect(ligado(wrapper, 'agenda-filter-meeting')).toBe('true');
    expect(ligado(wrapper, 'agenda-filter-all')).toBe('false');
  });

  it('a barra tem uma altura só (32): segmentados, pessoas e mês', async () => {
    const wrapper = await mountAgenda();
    ['agenda-view-switch', 'agenda-pessoas'].forEach(id =>
      expect(wrapper.find(`[data-testid="${id}"]`).classes()).toContain('h-8')
    );
    expect(
      wrapper.find('[data-testid="agenda-tipo"] [role="group"]').classes()
    ).toContain('h-8');
    expect(
      wrapper.find('[data-testid="agenda-month-pick"]').classes()
    ).toContain('h-8');
  });

  it('pessoas: grupo com rótulo visível e cada chip diz se está ligado', async () => {
    const wrapper = await mountAgenda();
    const pessoas = wrapper.find('[data-testid="agenda-pessoas"]');
    expect(pessoas.attributes('role')).toBe('group');
    expect(pessoas.attributes('aria-label')).toBe('RAMON.AGENDA.PESSOAS');
    expect(pessoas.element.parentElement.textContent).toContain(
      'RAMON.AGENDA.PESSOAS'
    );
    expect(ligado(wrapper, 'agenda-pessoas-todas')).toBe('true');
    expect(ligado(wrapper, 'agenda-pessoas-minhas')).toBe('false');
  });
});

// HJ-17 (7.5): pessoa por iniciais em etiqueta neutra; a cor de status (vermelho de "vencida")
// não identifica ninguém. Nada de texto esmaecido por transparência.
describe('Agenda.vue — pessoa sem cor de status e sem transparência (HJ-17)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    googleEventos.length = 0;
    membrosGoogle.length = 0;
    // a 5ª pessoa era a que saía no vermelho de "vencida"
    [1, 2, 3, 4, 5].forEach(id =>
      membrosGoogle.push({ id, name: `Pessoa Fictícia ${id}` })
    );
    tasksRef.value = [
      {
        ...reuniao(),
        agenda_user_id: 5,
        agenda_user_name: 'Pessoa Fictícia 5',
      },
      { ...reuniao(), id: 12, completed_at: hojeAs(9) },
    ];
  });

  it('a pessoa é neutra, com as iniciais', async () => {
    const wrapper = await mountAgenda();
    const chip = wrapper.find('[data-testid="agenda-responsavel"]');
    expect(chip.classes()).toContain('text-n-slate-11');
    expect(chip.find('.ramon-avatar-iniciais').exists()).toBe(true);
  });

  it('tarefa feita: o texto vai para o cinza da escala, sem opacity', async () => {
    const wrapper = await mountAgenda();
    expect(wrapper.html()).not.toMatch(/(?<!:)opacity-(50|60)/);
    const feita = wrapper.findAll('[data-testid="agenda-item"]').at(-1);
    expect(feita.find('[data-testid="agenda-titulo"]').classes()).toContain(
      'text-n-slate-10'
    );
  });
});

// 7.2: vazio completo (título + porquê + ação).
describe('Agenda.vue — semana sem compromisso', () => {
  it('mostra o porquê e "Abrir o Funil"', async () => {
    tasksRef.value = [];
    googleEventos.length = 0;
    localStorage.setItem('ramon_agenda_view', 'week');
    const wrapper = mount(Agenda, {
      global: {
        mocks: { $t: k => k },
        stubs: { ConexaoGoogle: true, teleport: true },
      },
    });
    await flushPromises();
    const vazio = wrapper.find('[data-testid="agenda-vazio"]');
    expect(vazio.text()).toContain('RAMON.AGENDA.EMPTY_TEXTO');
    await vazio.find('button').trigger('click');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_funil',
      params: undefined,
    });
  });
});

// Quarta, 23/12/2026, 10h20: semana de 21 a 27, com o Natal na sexta.
describe('Agenda.vue — a semana com ícones e avisos', () => {
  const em = (dia, hora, min = 0) =>
    new Date(2026, 11, dia, hora, min).toISOString();
  const montarSemana = async () => {
    localStorage.setItem('ramon_agenda_view', 'week');
    const wrapper = mount(Agenda, {
      global: {
        mocks: { $t: k => k },
        stubs: { ConexaoGoogle: true, teleport: true },
      },
    });
    await flushPromises();
    return wrapper;
  };

  beforeEach(() => {
    vi.useFakeTimers({
      now: new Date(2026, 11, 23, 10, 20),
      toFake: ['Date'],
    });
    googleEventos.length = 0;
    feriados['2026-12-25'] = 'Natal';
    tasksRef.value = [
      { ...reuniao(), id: 1, due_at: em(21, 9), completed_at: em(21, 10) },
      { ...reuniao(), id: 2, due_at: em(23, 11), lead_name: 'Marlene' },
      {
        ...reuniao(),
        id: 3,
        due_at: new Date(2026, 7, 20, 14).toISOString(),
        lead_name: 'Antiga',
      },
    ];
  });

  afterEach(() => {
    vi.useRealTimers();
    delete feriados['2026-12-25'];
  });

  it('o que venceu em outro dia sai da grade e fica no aviso, que abre a lista', async () => {
    const wrapper = await montarSemana();
    expect(wrapper.text()).not.toContain('Antiga');
    expect(wrapper.find('[data-testid="agenda-vencidas"]').text()).toContain(
      'RAMON.AGENDA.VENCIDAS.AVISO'
    );
    await wrapper.find('[data-testid="agenda-vencidas-ver"]').trigger('click');
    const lista = wrapper.find('[data-testid="agenda-vencidas-lista"]');
    expect(lista.text()).toContain('Antiga');
    expect(lista.text()).toContain('20/08 14:00');
    await lista.find('[data-testid="agenda-task"]').trigger('click');
    expect(
      wrapper.findComponent({ name: 'LeadNextAction' }).props('taskId')
    ).toBe(3);
  });

  it('sem vencida de outro dia não há aviso', async () => {
    tasksRef.value = tasksRef.value.slice(0, 2);
    const wrapper = await montarSemana();
    expect(wrapper.find('[data-testid="agenda-vencidas"]').exists()).toBe(
      false
    );
  });

  it('nome da pessoa primeiro, aviso na última hora e o feito riscado no dia dele', async () => {
    const wrapper = await montarSemana();
    const proximo = wrapper.find('[data-testid="agenda-task"]');
    expect(proximo.find('[data-testid="agenda-titulo"]').text()).toBe(
      'Marlene'
    );
    expect(proximo.find('[data-testid="agenda-sinal-breve"]').exists()).toBe(
      true
    );
    const feito = wrapper.find('[data-testid="agenda-item"]');
    expect(feito.find('[data-testid="agenda-titulo"]').classes()).toContain(
      'line-through'
    );
  });

  it('dia cujo compromisso só está vencido aponta para o aviso, sem dizer que é vazio', async () => {
    tasksRef.value = [{ ...reuniao(), id: 4, due_at: em(22, 9) }];
    const wrapper = await montarSemana();
    const textos = wrapper
      .findAll('[data-testid="agenda-dia-vazio"]')
      .map(p => p.text());
    expect(textos[1]).toBe('RAMON.AGENDA.VENCIDAS.NO_DIA');
    expect(wrapper.find('[data-testid="agenda-vazio"]').exists()).toBe(false);
  });

  it('dia vazio diz que está vazio, e o feriado diz que é feriado', async () => {
    const wrapper = await montarSemana();
    const vazios = wrapper
      .findAll('[data-testid="agenda-dia-vazio"]')
      .map(p => p.text());
    expect(vazios).toHaveLength(5);
    expect(vazios.filter(v => v === 'RAMON.AGENDA.FERIADO')).toHaveLength(1);
  });
});
