import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils';
import { computed, shallowRef } from 'vue';
import RamonEsteiraAPI from 'dashboard/api/ramonEsteira';
import { createStore } from 'vuex';
import leadsModule from 'dashboard/store/modules/leads';
import Esteira from '../Esteira.vue';
import { oferecerDesfazer } from '../../components/AvisoDesfazer.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const routerPush = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerPush }) }));

const dispatchSpy = vi.fn();
const thesesRef = { value: [] };
// O dock lido do store real dos leads (comDockReal); sem ele, fechado.
const lojaDock = shallowRef(null);
const dockRef = computed(
  () => lojaDock.value?.state.leads.dockConversationId ?? null
);
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: dispatchSpy }),
  useMapGetter: nome =>
    nome === 'leads/getDockConversationId' ? dockRef : thesesRef,
}));

// Captura o mapa de atalhos pra disparar as ações direto nos testes.
let keyHandlers = {};
vi.mock('dashboard/composables/useKeyboardEvents', () => ({
  useKeyboardEvents: events => {
    keyHandlers = events;
  },
}));

vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params) => ({ name, params }),
  }),
}));

const alertSpy = vi.fn();
vi.mock('dashboard/composables', () => ({
  useAlert: (...a) => alertSpy(...a),
}));

// O dock real puxa a ConversationBox inteira; aqui basta saber que a Esteira o monta.
vi.mock('../../components/kanban/ConversationDock.vue', () => ({
  default: { name: 'ConversationDock', render: () => null },
}));

vi.mock('dashboard/api/ramonEsteira', () => ({
  default: { get: vi.fn(), done: vi.fn(), snooze: vi.fn(), desfazer: vi.fn() },
}));
vi.mock('../../components/AvisoDesfazer.vue', () => ({
  default: {},
  oferecerDesfazer: vi.fn(),
}));

const payload = {
  items: [
    {
      lead_id: 1,
      name: 'Maria',
      stage_name: 'Novo',
      value: 5000,
      conversation_id: 9,
      contact_id: 4,
      task_id: null,
      score: 100,
      suggested_action: 'contact',
      reasons: [{ key: 'PRESCRIPTION_BLEEDING', params: { monthly: 1350 } }],
    },
    {
      lead_id: 2,
      name: 'João',
      stage_name: 'Contato',
      value: 1000,
      conversation_id: null,
      contact_id: null,
      task_id: 7,
      score: 80,
      suggested_action: 'task',
      reasons: [{ key: 'TASK_OVERDUE', params: { title: 'Ligar' } }],
    },
  ],
  board: { total: 2, value_sum: 6000, done_today: 3 },
};

// Store real dos leads por trás do spy: o teste vê o dock de verdade (HJ-02).
const comDockReal = () => {
  const store = createStore({
    modules: {
      leads: { ...leadsModule, state: () => ({ ...leadsModule.state }) },
    },
  });
  dispatchSpy.mockImplementation((action, dados) =>
    action.startsWith('leads/') ? store.dispatch(action, dados) : undefined
  );
  lojaDock.value = store;
  return store;
};

const mountEsteira = async (data = payload) => {
  // O componente muta a fila (shift/push) — clona pra não vazar entre testes.
  RamonEsteiraAPI.get.mockResolvedValue({ data: structuredClone(data) });
  const wrapper = mount(Esteira, {
    global: { mocks: { $t: k => k } },
  });
  await flushPromises();
  return wrapper;
};

// Item enriquecido do Modo Foco: tese, última mensagem e última simulação.
const enrichedPayload = () => ({
  ...payload,
  items: [
    {
      ...payload.items[0],
      thesis_id: 5,
      last_message: {
        content: 'Doutor, remarcaram minha perícia de novo…',
        at: 1752900000,
        incoming: true,
      },
      ultima_simulacao: {
        mensal: '1412.00',
        atrasados: '46900.00',
        honorario_valor: '14070.00',
        tese: 'Restabelecimento B31',
        em: '2026-07-20T10:00:00Z',
        parametros: { der: '2023-03-01' },
      },
    },
    payload.items[1],
  ],
});

describe('Esteira.vue', () => {
  // Tela montada fica escutando a volta à aba: desmonta a de cada teste.
  enableAutoUnmount(afterEach);
  beforeEach(() => {
    vi.clearAllMocks();
    dispatchSpy.mockReset();
    lojaDock.value = null;
    thesesRef.value = [];
    keyHandlers = {};
  });

  // smoke 10/12: mesma altura de cabeçalho do Centro de Comando (as abas do Hoje não pulam).
  it('a data de hoje fica abaixo do título, como no Centro de Comando', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-09T13:00:00Z'));
    const wrapper = await mountEsteira();
    vi.useRealTimers();
    const h1 = wrapper.find('[data-testid="pagina-cabecalho"] h1').element;
    expect(h1.nextElementSibling?.textContent.trim()).toBe(
      'quarta-feira, 9 de dezembro'
    );
  });

  it('renders the current item and the upcoming list', async () => {
    const wrapper = await mountEsteira();
    expect(wrapper.find('[data-testid="esteira-current"]').text()).toContain(
      'Maria'
    );
    expect(wrapper.findAll('[data-testid="esteira-next-item"]')).toHaveLength(
      1
    );
  });

  it('marks the current item as done and removes it from the queue', async () => {
    RamonEsteiraAPI.done.mockResolvedValue({});
    const wrapper = await mountEsteira();
    await wrapper.find('[data-testid="esteira-done"]').trigger('click');
    await flushPromises();
    expect(RamonEsteiraAPI.done).toHaveBeenCalledWith(1);
    expect(wrapper.find('[data-testid="esteira-current"]').text()).toContain(
      'João'
    );
  });

  it('Feito oferece Desfazer, que devolve o item à fila e à meta (HJ-12)', async () => {
    RamonEsteiraAPI.done.mockResolvedValue({ data: { atividade_id: 55 } });
    RamonEsteiraAPI.desfazer.mockResolvedValue({});
    const wrapper = await mountEsteira();
    await wrapper.find('[data-testid="esteira-done"]').trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('João');
    expect(oferecerDesfazer).toHaveBeenCalledTimes(1);

    await oferecerDesfazer.mock.calls[0][1]();
    await flushPromises();
    expect(RamonEsteiraAPI.desfazer).toHaveBeenCalledWith(55);
    expect(wrapper.find('[data-testid="esteira-current"]').text()).toContain(
      'Maria'
    );
    expect(wrapper.vm.$.setupState.doneCount).toBe(3);
  });

  it('Adiar oferece Desfazer, que devolve o item à fila (HJ-12)', async () => {
    RamonEsteiraAPI.snooze.mockResolvedValue({ data: { atividade_id: 56 } });
    RamonEsteiraAPI.desfazer.mockResolvedValue({});
    const wrapper = await mountEsteira({
      ...payload,
      items: [payload.items[1]],
    });
    await wrapper.find('[data-testid="esteira-snooze"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="esteira-empty"]').exists()).toBe(true);

    await oferecerDesfazer.mock.calls[0][1]();
    await flushPromises();
    expect(RamonEsteiraAPI.desfazer).toHaveBeenCalledWith(56);
    expect(wrapper.find('[data-testid="esteira-current"]').text()).toContain(
      'João'
    );
  });

  it('snoozes the current item passing its task_id', async () => {
    RamonEsteiraAPI.snooze.mockResolvedValue({});
    const wrapper = await mountEsteira({
      ...payload,
      items: [payload.items[1]],
    });
    await wrapper.find('[data-testid="esteira-snooze"]').trigger('click');
    await flushPromises();
    expect(RamonEsteiraAPI.snooze).toHaveBeenCalledWith(
      2,
      7,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
    );
    expect(wrapper.find('[data-testid="esteira-empty"]').exists()).toBe(true);
  });

  it('Adiar até a data escolhida manda o ate (HJ-01)', async () => {
    RamonEsteiraAPI.snooze.mockResolvedValue({});
    const wrapper = await mountEsteira({
      ...payload,
      items: [payload.items[1]],
    });
    expect(wrapper.find('[data-testid="esteira-snooze-data"]').exists()).toBe(
      false
    );
    await wrapper
      .find('[data-testid="esteira-snooze-quando"]')
      .setValue('data');
    await wrapper
      .find('[data-testid="esteira-snooze-data"]')
      .setValue('2026-12-30');
    await wrapper.find('[data-testid="esteira-snooze"]').trigger('click');
    await flushPromises();
    expect(RamonEsteiraAPI.snooze).toHaveBeenCalledWith(2, 7, '2026-12-30');
  });

  it('skip rotates the queue', async () => {
    const wrapper = await mountEsteira();
    await wrapper.find('[data-testid="esteira-skip"]').trigger('click');
    expect(wrapper.find('[data-testid="esteira-current"]').text()).toContain(
      'João'
    );
  });

  it('abre a conversa ao lado, na própria Esteira, sem ir ao Funil (HJ-11)', async () => {
    const store = comDockReal();
    const wrapper = await mountEsteira();
    expect(wrapper.findComponent({ name: 'ConversationDock' }).exists()).toBe(
      true
    );
    await wrapper
      .find('[data-testid="esteira-open-conversation"]')
      .trigger('click');
    expect(routerPush).not.toHaveBeenCalled();
    expect(store.state.leads.dockConversationId).toBe(9);
  });

  it('Feito e Pular fecham a conversa ao lado: o próximo lead entra sem a conversa do anterior (HJ-11)', async () => {
    const store = comDockReal();
    RamonEsteiraAPI.done.mockResolvedValue({});
    const wrapper = await mountEsteira();
    const abrir = wrapper.find('[data-testid="esteira-open-conversation"]');
    await abrir.trigger('click');
    await wrapper.find('[data-testid="esteira-done"]').trigger('click');
    await flushPromises();
    expect(store.state.leads.dockConversationId).toBeNull();

    const outra = await mountEsteira();
    await outra
      .find('[data-testid="esteira-open-conversation"]')
      .trigger('click');
    await outra.find('[data-testid="esteira-skip"]').trigger('click');
    await flushPromises();
    expect(store.state.leads.dockConversationId).toBeNull();
  });

  it('com a conversa aberta, Esc fecha só ela e F/A/Espaço não agem, mesmo com o foco no body (HJ-11)', async () => {
    comDockReal();
    RamonEsteiraAPI.done.mockResolvedValue({});
    RamonEsteiraAPI.snooze.mockResolvedValue({});
    const wrapper = await mountEsteira();
    await wrapper
      .find('[data-testid="esteira-open-conversation"]')
      .trigger('click');
    keyHandlers.Escape.action();
    expect(routerPush).not.toHaveBeenCalled();

    // clicou numa mensagem: o foco fica no body, fora de qualquer campo
    const preventDefault = vi.fn();
    keyHandlers.Space.action({ target: document.body, preventDefault });
    keyHandlers.KeyF.action({ target: document.body });
    keyHandlers.KeyA.action({ target: document.body });
    await flushPromises();
    expect(preventDefault).not.toHaveBeenCalled();
    expect(RamonEsteiraAPI.done).not.toHaveBeenCalled();
    expect(RamonEsteiraAPI.snooze).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="esteira-current"]').text()).toContain(
      'Maria'
    );
  });

  it('recarregando, a fila fica na tela esmaecida', async () => {
    const wrapper = await mountEsteira();
    let responder;
    RamonEsteiraAPI.get.mockReturnValue(
      new Promise(r => {
        responder = r;
      })
    );
    // Recarregar mora no "⋯" da página (7.1)
    await wrapper.find('[data-testid="pagina-mais-acoes"]').trigger('click');
    await wrapper.find('[data-testid="esteira-reload"]').trigger('click');
    const grade = wrapper.find('[data-testid="esteira-grade"]');
    expect(grade.classes()).toContain('opacity-50');
    responder({ data: structuredClone(payload) });
    await flushPromises();
    expect(grade.classes()).not.toContain('opacity-50');
  });

  it('2º "Abrir conversa" no mesmo lead mantém o dock aberto (HJ-02)', async () => {
    const store = comDockReal();
    const wrapper = await mountEsteira();
    const abrir = wrapper.find('[data-testid="esteira-open-conversation"]');
    await abrir.trigger('click');
    // voltou à Esteira sem fechar o dock e apertou de novo
    await abrir.trigger('click');
    expect(store.state.leads.dockConversationId).toBe(9);
  });

  it('volta à aba depois de 2 minutos: atualiza a fila sem tirar da tela o lead em que estava (HJ-22)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let estado = 'visible';
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => estado,
    });
    const store = comDockReal();
    const wrapper = await mountEsteira();
    await wrapper.find('[data-testid="esteira-skip"]').trigger('click');
    RamonEsteiraAPI.get.mockClear();
    RamonEsteiraAPI.get.mockResolvedValue({ data: structuredClone(payload) });
    store.dispatch('leads/openDock', 33);
    estado = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(2 * 60 * 1000);
    estado = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    await flushPromises();
    expect(RamonEsteiraAPI.get).toHaveBeenCalled();
    expect(wrapper.find('[data-testid="esteira-current"]').text()).toContain(
      'João'
    );
    // o lead da frente não mudou: a conversa aberta ao lado continua
    expect(store.state.leads.dockConversationId).toBe(33);
    vi.useRealTimers();
  });

  // HJ-13 (7.5): um botão principal por tela. "Abrir conversa" é o único cheio; "Feito" é secundário.
  it('um botão principal só: Abrir conversa cheio, Feito discreto', async () => {
    const wrapper = await mountEsteira();
    const cheios = wrapper
      .find('[data-testid="esteira-current"]')
      .findAll('button')
      .filter(b => b.classes().includes('text-white'));
    expect(cheios.map(b => b.attributes('data-testid'))).toEqual([
      'esteira-open-conversation',
    ]);
    expect(
      wrapper.find('[data-testid="esteira-done"]').classes().join(' ')
    ).not.toMatch(/teal/);
    // faded azul (HJ-13), igual ao "Feito" do Centro
    expect(wrapper.find('[data-testid="esteira-done"]').classes()).toContain(
      'text-n-blue-11'
    );
  });

  // 7.2: carregando = esqueleto com a forma do conteúdo; erro = aviso do kit com "Tentar de novo".
  it('carregando mostra o esqueleto com a forma do cartão e da lista, sem pulsar a página', async () => {
    RamonEsteiraAPI.get.mockReturnValue(new Promise(() => {}));
    const wrapper = mount(Esteira, { global: { mocks: { $t: k => k } } });
    await flushPromises();
    const esq = wrapper.find('[data-testid="esteira-skeleton"]');
    expect(esq.exists()).toBe(true);
    expect(esq.classes()).not.toContain('animate-pulse');
    expect(esq.findAll('.animate-ramon-pulso').length).toBeGreaterThan(3);
  });

  it('erro de carga usa o aviso do kit e o Tentar de novo busca de novo', async () => {
    RamonEsteiraAPI.get.mockRejectedValueOnce(new Error('x'));
    const wrapper = mount(Esteira, { global: { mocks: { $t: k => k } } });
    await flushPromises();
    RamonEsteiraAPI.get.mockResolvedValue({ data: structuredClone(payload) });
    await wrapper.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="esteira-current"]').exists()).toBe(true);
  });

  it('shows the empty state when the queue is clear', async () => {
    const wrapper = await mountEsteira({
      items: [],
      board: { total: 0, value_sum: 0, done_today: 0 },
    });
    expect(wrapper.find('[data-testid="esteira-empty"]').exists()).toBe(true);
  });

  it('renders progress, last message and last simulation of the current item', async () => {
    const wrapper = await mountEsteira(enrichedPayload());
    expect(wrapper.find('[data-testid="esteira-progress"]').text()).toContain(
      'RAMON.ESTEIRA.PROGRESS'
    );
    expect(
      wrapper.find('[data-testid="esteira-last-message"]').text()
    ).toContain('remarcaram minha perícia');
    expect(
      wrapper.find('[data-testid="esteira-last-simulation"]').text()
    ).toContain('~R$');
    expect(
      wrapper.find('[data-testid="esteira-last-simulation"]').text()
    ).toContain('46.900');
    expect(wrapper.find('[data-testid="esteira-sim-params"]').text()).toContain(
      'RAMON.ESTEIRA.LAST_SIMULATION_RMI'
    );
  });

  it('hides last message and shows the simulation hint when the lead has neither', async () => {
    const wrapper = await mountEsteira();
    expect(wrapper.find('[data-testid="esteira-last-message"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="esteira-sim-empty"]').exists()).toBe(
      true
    );
  });

  it('renders the playbook script from the cached thesis without refetching', async () => {
    thesesRef.value = [
      {
        id: 5,
        name: 'Restabelecimento B31',
        items: [{ id: 1, section: 'abertura', content: 'Dona Maria, vi que…' }],
      },
    ];
    const wrapper = await mountEsteira(enrichedPayload());
    expect(wrapper.find('[data-testid="esteira-script"]').text()).toContain(
      'Dona Maria, vi que…'
    );
    expect(dispatchSpy).not.toHaveBeenCalledWith('theses/show', 5);
  });

  it('roteiro e objeções aparecem já com o primeiro nome, sem {{nome}} (HJ-21)', async () => {
    thesesRef.value = [
      {
        id: 5,
        name: 'Restabelecimento B31',
        items: [
          { id: 1, section: 'abertura', content: 'Olá {{nome}}, tudo bem?' },
          { id: 2, section: 'objecao', content: '{{nome}}, entendo.' },
        ],
      },
    ];
    const wrapper = await mountEsteira(enrichedPayload());
    await wrapper
      .find('[data-testid="esteira-script-objections-toggle"]')
      .trigger('click');
    const bloco = wrapper.find('[data-testid="esteira-script"]').text();
    expect(bloco).toContain('Olá Maria, tudo bem?');
    expect(bloco).toContain('Maria, entendo.');
    expect(bloco).not.toContain('{{nome}}');
  });

  it('fetches the thesis items when they are not cached yet', async () => {
    await mountEsteira(enrichedPayload());
    expect(dispatchSpy).toHaveBeenCalledWith('theses/show', 5);
  });

  it('hides the script block when the lead has no thesis', async () => {
    const wrapper = await mountEsteira();
    expect(wrapper.find('[data-testid="esteira-script"]').exists()).toBe(false);
  });

  it('marks done with the F shortcut', async () => {
    RamonEsteiraAPI.done.mockResolvedValue({});
    const wrapper = await mountEsteira();
    keyHandlers.KeyF.action();
    await flushPromises();
    expect(RamonEsteiraAPI.done).toHaveBeenCalledWith(1);
    expect(wrapper.find('[data-testid="esteira-current"]').text()).toContain(
      'João'
    );
  });

  it('skips with Space and opens the conversation with C', async () => {
    const wrapper = await mountEsteira();
    const preventDefault = vi.fn();
    keyHandlers.Space.action({ preventDefault });
    await flushPromises();
    expect(preventDefault).toHaveBeenCalled();
    expect(wrapper.find('[data-testid="esteira-current"]').text()).toContain(
      'João'
    );
    keyHandlers.KeyC.action();
    // João não tem conversa nem contato: a ficha dele abre no Funil
    expect(dispatchSpy).toHaveBeenCalledWith('leads/select', 2);
  });

  it('exits focus mode with Escape and with the exit button', async () => {
    const wrapper = await mountEsteira();
    keyHandlers.Escape.action();
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_index',
      params: undefined,
    });
    routerPush.mockClear();
    await wrapper.find('[data-testid="esteira-exit"]').trigger('click');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_index',
      params: undefined,
    });
  });

  it('reunião não se adia: Remarcar abre o lead no Funil', async () => {
    const wrapper = await mountEsteira({
      ...payload,
      items: [{ ...payload.items[1], task_kind: 'meeting' }],
    });
    expect(wrapper.find('[data-testid="esteira-snooze"]').exists()).toBe(false);
    await wrapper.find('[data-testid="esteira-remarcar"]').trigger('click');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_funil',
      params: undefined,
    });
    expect(dispatchSpy).toHaveBeenCalledWith('leads/select', 2);
    // atalho A também não adia
    keyHandlers.KeyA.action();
    await flushPromises();
    expect(RamonEsteiraAPI.snooze).not.toHaveBeenCalled();
  });

  it('Minha fila × Fila do time: abre na que o servidor escolheu e troca pela outra (HJ-05)', async () => {
    const wrapper = await mountEsteira({
      ...payload,
      board: { ...payload.board, fila: 'minha' },
    });
    const minha = wrapper.find('[data-testid="esteira-fila-minha"]');
    const time = wrapper.find('[data-testid="esteira-fila-time"]');
    expect(minha.attributes('aria-pressed')).toBe('true');
    expect(time.attributes('aria-pressed')).toBe('false');
    expect(RamonEsteiraAPI.get).toHaveBeenLastCalledWith(undefined);

    RamonEsteiraAPI.get.mockResolvedValue({
      data: {
        ...structuredClone(payload),
        board: { ...payload.board, fila: 'time' },
      },
    });
    await time.trigger('click');
    await flushPromises();
    expect(RamonEsteiraAPI.get).toHaveBeenLastCalledWith('time');
    expect(time.attributes('aria-pressed')).toBe('true');
  });
});
