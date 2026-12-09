import { ref } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import RascunhoAcoes from '../RascunhoAcoes.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));

const dispatch = vi.fn(async () => {});
const inbox = ref({});
const mensagens = ref([]);
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: (...args) => dispatch(...args) }),
  useMapGetter: nome =>
    nome === 'getConversationById'
      ? ref(() => ({ id: 19, messages: mensagens.value }))
      : ref(() => inbox.value),
}));

const useAlert = vi.fn();
vi.mock('dashboard/composables', () => ({
  useAlert: (...args) => useAlert(...args),
}));

const emit = vi.fn();
vi.mock('shared/helpers/mitt', () => ({
  emitter: { emit: (...args) => emit(...args) },
}));

const copyTextToClipboard = vi.fn(async () => {});
vi.mock('shared/helpers/clipboard', () => ({
  copyTextToClipboard: (...args) => copyTextToClipboard(...args),
}));

const content = ref('');
const conversationId = ref(19);
const inboxId = ref(7);
const createdAt = ref(1000);
vi.mock('../provider.js', () => ({
  useMessageContext: () => ({ content, conversationId, inboxId, createdAt }),
}));

const NOTA =
  'RASCUNHO (revisar antes de enviar):\nSe desistir, você não paga nada.\n\nQuer seguir?';
const TEXTO = 'Se desistir, você não paga nada.\n\nQuer seguir?';

describe('RascunhoAcoes.vue', () => {
  beforeEach(() => {
    content.value = NOTA;
    inbox.value = {};
    mensagens.value = [];
    dispatch.mockClear();
    emit.mockClear();
    useAlert.mockClear();
    copyTextToClipboard.mockClear();
  });

  it('Enviar manda só o texto (sem o cabeçalho RASCUNHO) como resposta pública, uma vez', async () => {
    const wrapper = mount(RascunhoAcoes);
    await wrapper.find('[data-testid="rascunho-enviar"]').trigger('click');
    await flushPromises();

    expect(dispatch).toHaveBeenCalledWith('createPendingMessageAndSend', {
      conversationId: 19,
      message: TEXTO,
      private: false,
    });
    expect(wrapper.find('[data-testid="rascunho-enviar"]').exists()).toBe(
      false
    );
    expect(wrapper.text()).toContain('RAMON.RASCUNHO_ACOES.ENVIADO');
  });

  it('Enviar, IA segue: manda com ramon_manter_ia (a conversa continua com a IA)', async () => {
    const wrapper = mount(RascunhoAcoes);
    await wrapper
      .find('[data-testid="rascunho-enviar-ia-segue"]')
      .trigger('click');
    await flushPromises();

    expect(dispatch).toHaveBeenCalledWith('createPendingMessageAndSend', {
      conversationId: 19,
      message: TEXTO,
      private: false,
      contentAttributes: { ramon_manter_ia: true },
    });
  });

  it('modo enviar: só o botão Enviar (sem lápis/copiar)', () => {
    const wrapper = mount(RascunhoAcoes);

    expect(wrapper.find('[data-testid="rascunho-enviar"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="rascunho-editar"]').exists()).toBe(
      false
    );
  });

  it('Editar (lápis) põe o texto limpo na caixa de resposta, sem enviar', async () => {
    const wrapper = mount(RascunhoAcoes, { props: { modo: 'icones' } });
    await wrapper.find('[data-testid="rascunho-editar"]').trigger('click');

    expect(emit).toHaveBeenCalledWith('insertIntoNormalEditor', TEXTO);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('Copiar copia só o texto', async () => {
    const wrapper = mount(RascunhoAcoes, { props: { modo: 'icones' } });
    await wrapper.find('[data-testid="rascunho-copiar"]').trigger('click');
    await flushPromises();

    expect(copyTextToClipboard).toHaveBeenCalledWith(TEXTO);
    expect(useAlert).toHaveBeenCalledWith('RAMON.RASCUNHO_ACOES.COPIADO');
  });

  it('nota só com o cabeçalho (sem texto) não mostra botões', () => {
    content.value = 'RASCUNHO (revisar antes de enviar):';

    expect(
      mount(RascunhoAcoes).find('[data-testid="rascunho-acoes"]').exists()
    ).toBe(false);
  });

  it('caixa do escritório: sem o botão Enviar, IA segue (Enviar e assumir fica)', () => {
    inbox.value = { id: 7, portaria_enabled: true };
    const wrapper = mount(RascunhoAcoes);

    expect(
      wrapper.find('[data-testid="rascunho-enviar-ia-segue"]').exists()
    ).toBe(false);
    expect(wrapper.find('[data-testid="rascunho-enviar"]').exists()).toBe(true);
  });

  it('outra caixa: o botão Enviar, IA segue continua', () => {
    inbox.value = { id: 7, portaria_enabled: false };

    expect(
      mount(RascunhoAcoes)
        .find('[data-testid="rascunho-enviar-ia-segue"]')
        .exists()
    ).toBe(true);
  });

  describe('rascunho já usado (sobrevive ao F5)', () => {
    const resposta = (extra = {}) => ({
      id: 50,
      message_type: 1,
      private: false,
      sender_type: 'User',
      created_at: 1100,
      ...extra,
    });

    it('resposta humana pública depois da nota: sem Enviar, com o selo Enviado', () => {
      mensagens.value = [resposta()];
      const wrapper = mount(RascunhoAcoes);

      expect(wrapper.find('[data-testid="rascunho-enviar"]').exists()).toBe(
        false
      );
      expect(
        wrapper.find('[data-testid="rascunho-enviar-ia-segue"]').exists()
      ).toBe(false);
      expect(wrapper.text()).toContain('RAMON.RASCUNHO_ACOES.ENVIADO');
    });

    it('rascunho usado: no canto fica só o Copiar (sem Editar)', () => {
      mensagens.value = [resposta()];
      const wrapper = mount(RascunhoAcoes, { props: { modo: 'icones' } });

      expect(wrapper.find('[data-testid="rascunho-copiar"]').exists()).toBe(
        true
      );
      expect(wrapper.find('[data-testid="rascunho-editar"]').exists()).toBe(
        false
      );
    });

    it.each([
      ['resposta antes da nota', { created_at: 900 }],
      ['nota privada depois', { private: true }],
      ['mensagem da IA depois', { sender_type: 'Captain::Assistant' }],
      ['fala do cliente depois', { message_type: 0, sender_type: 'Contact' }],
    ])('%s: o Enviar continua', (_, extra) => {
      mensagens.value = [resposta(extra)];

      expect(
        mount(RascunhoAcoes).find('[data-testid="rascunho-enviar"]').exists()
      ).toBe(true);
    });
  });
});
