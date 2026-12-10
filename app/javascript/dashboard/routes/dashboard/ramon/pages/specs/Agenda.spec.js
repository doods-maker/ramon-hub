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
vi.mock('dashboard/api/ramonAgenda', () => ({
  default: {
    google: vi.fn(() =>
      Promise.resolve({ data: { payload: googleEventos, membros: [] } })
    ),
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
  enableAutoUnmount(afterEach);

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
