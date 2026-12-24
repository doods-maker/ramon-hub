import { ref } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import ConversationCallButton from '../ConversationCallButton.vue';

const ligar = vi.fn().mockResolvedValue({ status: 'locked' });
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: vi.fn() }),
  useMapGetter: nome => ref(nome === 'contacts/getContact' ? () => ({}) : {}),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ isCloudFeatureEnabled: () => true }),
}));
vi.mock('dashboard/composables/useWhatsappCallSession', () => ({
  useWhatsappCallSession: () => ({
    isInitiating: ref(false),
    initiateOutboundCall: (...a) => ligar(...a),
  }),
}));
vi.mock('dashboard/stores/calls', () => ({
  useCallsStore: () => ({ hasActiveCall: false, hasIncomingCall: false }),
}));
vi.mock('dashboard/helper/inbox', async orig => ({
  ...(await orig()),
  getVoiceCallProvider: () => 'whatsapp',
}));

const montar = props =>
  mount(ConversationCallButton, {
    props: { inbox: { id: 1 }, chat: { id: 9 }, ...props },
    global: { directives: { tooltip: {} } },
  });

describe('ConversationCallButton', () => {
  // Revisão do #463: no dock a ligação sai da barra e vira item do ⋯.
  it('comoItem: item de menu com o ícone e o nome da ligação, que liga ao clicar', async () => {
    const w = montar({ comoItem: true });
    const item = w.find('[data-testid="mais-ligar"]');
    expect(item.attributes('role')).toBe('menuitem');
    expect(item.text()).toBe('CONVERSATION.HEADER.WHATSAPP_CALL');
    expect(item.find('.i-lucide-phone').exists()).toBe(true);
    await item.trigger('click');
    await flushPromises();
    expect(ligar).toHaveBeenCalledWith({ conversationId: 9 });
  });

  // o ⋯ fecha pelo @click de quem monta (cai no item junto com a ligação)
  it('comoItem: o @click de quem monta chega ao item, junto com a ligação', async () => {
    const fechar = vi.fn();
    ligar.mockClear();
    const w = montar({ comoItem: true, onClick: fechar });
    await w.find('[data-testid="mais-ligar"]').trigger('click');
    await flushPromises();
    expect(fechar).toHaveBeenCalled();
    expect(ligar).toHaveBeenCalledWith({ conversationId: 9 });
  });

  it('sem comoItem: o botão de ícone de hoje', () => {
    const w = montar();
    expect(w.find('[data-testid="mais-ligar"]').exists()).toBe(false);
    expect(w.find('button').exists()).toBe(true);
  });
});
