import { mount, flushPromises } from '@vue/test-utils';
import { computed, ref } from 'vue';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import NotificationsAPI from 'dashboard/api/notifications';
import SinoNotificacoes from '../SinoNotificacoes.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
const routerPush = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerPush }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));
vi.mock('dashboard/api/notifications', () => ({
  default: { update: vi.fn(() => Promise.resolve()) },
}));

const dispatch = vi.fn(() => Promise.resolve());
const metaRef = ref({ unreadCount: 0 });
const listaRef = ref([]);
const flagsRef = ref({ isFetching: false });
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch }),
  useMapGetter: key =>
    ({
      'notifications/getMeta': metaRef,
      'notifications/getUIFlags': flagsRef,
      'notifications/getFilteredNotifications': computed(
        () => () => listaRef.value
      ),
    })[key],
}));

const avisoDoHub = {
  id: 2,
  notification_type: 'ramon_fluxo_aviso',
  primary_actor_type: 'Lead',
  primary_actor_id: 40,
  primary_actor: { id: 40, conversation_id: null },
  push_message_title: 'Automação: Lead parado há 3 dias (Maria)',
  push_message_body: 'Automação: Lead parado há 3 dias (Maria)',
  meta: { label: 'Lead parado há 3 dias' },
  read_at: null,
  created_at: 1760900000,
};

const montar = () =>
  mount(SinoNotificacoes, {
    global: { stubs: { 'router-link': { template: '<a><slot /></a>' } } },
  });

describe('SinoNotificacoes.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    metaRef.value = { unreadCount: 0 };
    listaRef.value = [];
    flagsRef.value = { isFetching: false };
  });

  it('busca a contagem ao montar e mostra o número de não lidas', async () => {
    metaRef.value = { unreadCount: 3 };
    const wrapper = montar();
    expect(dispatch).toHaveBeenCalledWith('notifications/unReadCount');
    expect(wrapper.find('[data-testid="sino-contagem"]').text()).toBe('3');

    metaRef.value = { unreadCount: 120 };
    await flushPromises();
    expect(wrapper.find('[data-testid="sino-contagem"]').text()).toBe('99+');
  });

  it('sem não lidas não mostra contagem', () => {
    const wrapper = montar();
    expect(wrapper.find('[data-testid="sino-contagem"]').exists()).toBe(false);
  });

  it('abre o painel, carrega a lista e mostra o aviso do hub pelo texto', async () => {
    listaRef.value = [avisoDoHub];
    const wrapper = montar();
    await wrapper.find('[data-testid="sino"]').trigger('click');
    expect(dispatch).toHaveBeenCalledWith('notifications/index');
    const itens = wrapper.findAll('[data-testid="sino-item"]');
    expect(itens).toHaveLength(1);
    expect(itens[0].text()).toContain('Lead parado há 3 dias (Maria)');
  });

  // HJ-15 (7.2): "Nenhuma notificação" só depois da resposta; enquanto o store busca
  // (uiFlags.isFetching), esqueleto. O vazio é o do kit.
  it('abrindo, enquanto o store busca mostra o esqueleto; depois, o vazio do kit', async () => {
    flagsRef.value = { isFetching: true };
    const wrapper = montar();
    await wrapper.find('[data-testid="sino"]').trigger('click');
    expect(wrapper.find('[data-testid="sino-carregando"]').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('RAMON.SINO.VAZIO');
    flagsRef.value = { isFetching: false };
    await flushPromises();
    expect(wrapper.find('[data-testid="sino-carregando"]').exists()).toBe(
      false
    );
    const vazio = wrapper.find('[data-testid="sino-vazio"]');
    expect(vazio.text()).toContain('RAMON.SINO.VAZIO');
    expect(vazio.text()).toContain('RAMON.SINO.VAZIO_TEXTO');
  });

  it('usa o label do meta quando não vem título', async () => {
    listaRef.value = [
      { ...avisoDoHub, push_message_title: '', push_message_body: '' },
    ];
    const wrapper = montar();
    await wrapper.find('[data-testid="sino"]').trigger('click');
    expect(wrapper.find('[data-testid="sino-item"]').text()).toContain(
      'Lead parado há 3 dias'
    );
  });

  it('"Marcar todas como lidas" despacha o readAll', async () => {
    metaRef.value = { unreadCount: 1 };
    listaRef.value = [avisoDoHub];
    const wrapper = montar();
    await wrapper.find('[data-testid="sino"]').trigger('click');
    await wrapper.find('[data-testid="sino-marcar-todas"]').trigger('click');
    expect(dispatch).toHaveBeenCalledWith('notifications/readAll');
  });

  it('clique no aviso de lead sem conversa marca só ele e abre a ficha', async () => {
    listaRef.value = [avisoDoHub];
    const wrapper = montar();
    await wrapper.find('[data-testid="sino"]').trigger('click');
    await wrapper.find('[data-testid="sino-item"]').trigger('click');
    expect(NotificationsAPI.update).toHaveBeenCalledWith(2, {});
    expect(dispatch).not.toHaveBeenCalledWith(
      'notifications/read',
      expect.anything()
    );
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_lead_dossie',
      params: { leadId: 40 },
    });
  });

  it('aviso de pasta pronta abre Protocolos na conferência', async () => {
    listaRef.value = [
      {
        id: 5,
        notification_type: 'ramon_pasta_pronta',
        primary_actor_type: 'PastaPronta',
        primary_actor_id: 9,
        primary_actor: { id: 9, titulo: 'Réplica' },
        push_message_title: 'Pasta pronta para revisar: Réplica',
        read_at: null,
        created_at: 1760900000,
      },
    ];
    const wrapper = montar();
    await wrapper.find('[data-testid="sino"]').trigger('click');
    await wrapper.find('[data-testid="sino-item"]').trigger('click');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_protocolos',
      query: { status: 'conferencia' },
    });
  });

  it('lead com conversa e notificação de conversa abrem a conversa', async () => {
    listaRef.value = [
      { ...avisoDoHub, primary_actor: { id: 40, conversation_id: 77 } },
      {
        id: 1,
        notification_type: 'conversation_assignment',
        primary_actor_type: 'Conversation',
        primary_actor_id: 900,
        primary_actor: { id: 12 },
        push_message_title: 'Conversa #12 atribuída a você',
        read_at: 1760900000,
      },
    ];
    const wrapper = montar();
    await wrapper.find('[data-testid="sino"]').trigger('click');
    await wrapper.findAll('[data-testid="sino-item"]')[0].trigger('click');
    expect(routerPush).toHaveBeenLastCalledWith({
      name: 'inbox_conversation',
      params: { conversation_id: 77 },
    });
    await wrapper.find('[data-testid="sino"]').trigger('click');
    await wrapper.findAll('[data-testid="sino-item"]')[1].trigger('click');
    expect(routerPush).toHaveBeenLastCalledWith({
      name: 'inbox_conversation',
      params: { conversation_id: 12 },
    });
    // já lida: não chama a API de novo
    expect(NotificationsAPI.update).toHaveBeenCalledTimes(1);
  });

  it('notificação nova vira toast por 6 s e o clique abre', async () => {
    vi.useFakeTimers();
    const wrapper = montar();
    await flushPromises();
    emitter.emit(BUS_EVENTS.RAMON_NOTIFICACAO_NOVA, avisoDoHub);
    await flushPromises();
    expect(wrapper.find('[data-testid="sino-toast"]').text()).toContain(
      'Lead parado há 3 dias'
    );

    vi.advanceTimersByTime(6000);
    await flushPromises();
    expect(wrapper.find('[data-testid="sino-toast"]').exists()).toBe(false);

    emitter.emit(BUS_EVENTS.RAMON_NOTIFICACAO_NOVA, avisoDoHub);
    await flushPromises();
    await wrapper.find('[data-testid="sino-toast"]').trigger('click');
    expect(routerPush).toHaveBeenCalledWith({
      name: 'ramon_lead_dossie',
      params: { leadId: 40 },
    });
    expect(wrapper.find('[data-testid="sino-toast"]').exists()).toBe(false);
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('aria do botão diz quantas não lidas e o estado do painel', async () => {
    metaRef.value = { unreadCount: 120 };
    const wrapper = montar();
    const sino = wrapper.find('[data-testid="sino"]');
    expect(sino.attributes('aria-haspopup')).toBe('dialog');
    expect(sino.attributes('aria-expanded')).toBe('false');
    expect(sino.attributes('aria-label')).toBe('RAMON.SINO.ARIA'); // t mockado; o n vai no 2º argumento
    expect(wrapper.find('[data-testid="sino-contagem"]').text()).toBe('99+');
    expect(sino.classes()).toContain('hover:bg-n-hover');
    await sino.trigger('click');
    expect(sino.attributes('aria-expanded')).toBe('true');
    expect(wrapper.find('[data-testid="sino-painel"]').attributes('role')).toBe(
      'dialog'
    );
  });

  it('sem não lidas: sem contador, sem "N não lidas" e Marcar todas desabilitado', async () => {
    const wrapper = montar();
    await wrapper.find('[data-testid="sino"]').trigger('click');
    expect(wrapper.find('[data-testid="sino-contagem"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('RAMON.SINO.NAO_LIDAS');
    expect(
      wrapper.find('[data-testid="sino-marcar-todas"]').attributes('disabled')
    ).toBeDefined();
  });

  it('agrupa em Hoje e Ontem, marca só as não lidas com o ponto e põe o nome em negrito', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }); // só o relógio: o nextTick do test-utils continua real
    vi.setSystemTime(new Date(2026, 11, 7, 15, 0));
    const s = (...d) => Math.floor(new Date(...d).getTime() / 1000);
    listaRef.value = [
      {
        ...avisoDoHub,
        id: 3,
        primary_actor_id: 41,
        last_activity_at: s(2026, 11, 7, 9, 0),
      },
      {
        ...avisoDoHub,
        id: 4,
        primary_actor_id: 42,
        last_activity_at: s(2026, 11, 6, 18, 20),
        read_at: 1,
      },
    ];
    const wrapper = montar();
    await wrapper.find('[data-testid="sino"]').trigger('click');
    const texto = wrapper.find('[data-testid="sino-painel"]').text();
    expect(texto.indexOf('RAMON.SINO.HOJE')).toBeLessThan(
      texto.indexOf('RAMON.SINO.ONTEM')
    );
    const pontos = wrapper.findAll('[data-testid="sino-ponto"]');
    expect(pontos[0].classes()).not.toContain('invisible');
    expect(pontos[1].classes()).toContain('invisible');
    vi.useRealTimers();
  });

  it('título da não lida com o nome do lead em 600', async () => {
    listaRef.value = [
      {
        ...avisoDoHub,
        primary_actor: { id: 40, name: 'Maria', conversation_id: null },
      },
    ];
    const wrapper = montar();
    await wrapper.find('[data-testid="sino"]').trigger('click');
    const nome = wrapper.find('[data-testid="sino-item"] b');
    expect([nome.text(), nome.classes()]).toEqual([
      'Maria',
      expect.arrayContaining(['font-semibold']),
    ]);
  });

  it('Esc fecha o painel e devolve o foco ao sino', async () => {
    const wrapper = mount(SinoNotificacoes, {
      attachTo: document.body,
      global: { stubs: { 'router-link': { template: '<a><slot /></a>' } } },
    });
    await wrapper.find('[data-testid="sino"]').trigger('click');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(wrapper.find('[data-testid="sino-painel"]').exists()).toBe(false);
    expect(document.activeElement).toBe(
      wrapper.find('[data-testid="sino"]').element
    );
    wrapper.unmount();
  });
});
