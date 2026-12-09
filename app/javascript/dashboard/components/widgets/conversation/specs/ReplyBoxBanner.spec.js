import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import ReplyBoxBanner from '../ReplyBoxBanner.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));

const montar = (chat, inbox = {}) => {
  const store = createStore({
    state: () => ({ chat }),
    getters: {
      getSelectedChat: state => state.chat,
      getCurrentUser: () => ({ id: 7 }),
      'inboxes/getInbox': () => () => inbox,
    },
  });
  return mount(ReplyBoxBanner, {
    props: { message: 'oi' },
    global: {
      plugins: [store],
      mocks: { $t: k => k },
      stubs: {
        Banner: {
          props: ['bannerMessage'],
          template: '<p>{{ bannerMessage }}</p>',
        },
      },
    },
  });
};

describe('ReplyBoxBanner.vue (FORK ramon)', () => {
  it('pendente com a IA do hub atendendo: sem o aviso de robô nem "Atribuir a mim"', () => {
    const wrapper = montar({ id: 1, status: 'pending', meta: {} });

    expect(wrapper.text()).toBe('');
  });

  it('pendente atribuída ao SDR do lead (IA na frente dele): sem aviso', () => {
    const wrapper = montar({
      id: 1,
      status: 'pending',
      meta: { assignee: { id: 9, name: 'Sdr Fictício' } },
      ramon_lead: { sdr_id: 9 },
    });

    expect(wrapper.text()).toBe('');
  });

  it('pendente com a IA pausada: o aviso de robô continua (a chave da IA não está lá)', () => {
    const wrapper = montar({
      id: 1,
      status: 'pending',
      meta: {},
      custom_attributes: { ia_pausa: 'pausada' },
    });

    expect(wrapper.text()).toBe('CONVERSATION.BOT_HANDOFF_MESSAGE');
  });

  it('caixa do escritório, conversa na triagem: sem "Atribuir a mim"', () => {
    const wrapper = montar(
      { id: 1, inbox_id: 3, status: 'open', meta: {} },
      { id: 3, portaria_enabled: true }
    );

    expect(wrapper.text()).toBe('');
  });

  it('aberta de outra pessoa (fora da triagem): "Atribuir a mim" continua', () => {
    const wrapper = montar(
      {
        id: 1,
        inbox_id: 3,
        status: 'open',
        meta: { assignee: { id: 2, name: 'Colega' } },
      },
      { id: 3, portaria_enabled: true }
    );

    expect(wrapper.text()).toBe('CONVERSATION.NOT_ASSIGNED_TO_YOU');
  });
});
