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
const id = ref(40);
vi.mock('../provider.js', () => ({
  useMessageContext: () => ({
    id,
    content,
    conversationId,
    inboxId,
    createdAt,
  }),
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

  describe('rascunho já usado ou vencido (sobrevive ao F5)', () => {
    // Formato real de cada caminho: messages#index (jbuilder _message) manda só sender.type;
    // o websocket (push_event_data) manda sender_type e sender.type; usuário apagado = sem sender.
    const FORMATOS = {
      'carregada ao abrir (jbuilder)': extra => ({
        id: 50,
        message_type: 1,
        private: false,
        created_at: 1100,
        content: TEXTO,
        sender: { id: 3, type: 'user' },
        ...extra,
      }),
      'chegada pelo websocket': extra => ({
        id: 50,
        message_type: 1,
        private: false,
        created_at: 1100,
        content: TEXTO,
        sender_type: 'User',
        sender: { id: 3, type: 'user' },
        ...extra,
      }),
      'websocket de usuário apagado (sem sender)': extra => ({
        id: 50,
        message_type: 1,
        private: false,
        created_at: 1100,
        content: TEXTO,
        sender_type: 'User',
        ...extra,
      }),
    };
    const cliente = (extra = {}) => ({
      id: 60,
      message_type: 0,
      private: false,
      created_at: 1050,
      content: 'Oi, e aí?',
      sender: { id: 8, type: 'contact' },
      ...extra,
    });
    const enviar = w => w.find('[data-testid="rascunho-enviar"]');

    describe.each(Object.entries(FORMATOS))('resposta %s', (_, resposta) => {
      it('mesmo texto da nota (com espaços diferentes): sem Enviar, selo Enviado', () => {
        mensagens.value = [
          resposta({
            content: '  se desistir, você não paga nada.\n Quer   seguir? ',
          }),
        ];
        const wrapper = mount(RascunhoAcoes);

        expect(enviar(wrapper).exists()).toBe(false);
        expect(
          wrapper.find('[data-testid="rascunho-enviar-ia-segue"]').exists()
        ).toBe(false);
        expect(wrapper.text()).toContain('RAMON.RASCUNHO_ACOES.ENVIADO');
      });

      it('outro texto: sem Enviar, selo Respondido', () => {
        mensagens.value = [resposta({ content: 'Posso te ligar amanhã?' })];
        const wrapper = mount(RascunhoAcoes);

        expect(enviar(wrapper).exists()).toBe(false);
        expect(wrapper.text()).toContain('RAMON.RASCUNHO_ACOES.RESPONDIDO');
        expect(wrapper.text()).not.toContain('RAMON.RASCUNHO_ACOES.ENVIADO');
      });

      it('no canto fica só o Copiar (sem Editar)', () => {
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
        [
          'mensagem da IA depois',
          {
            sender_type: 'Captain::Assistant',
            sender: { type: 'captain_assistant' },
          },
        ],
      ])('%s: o Enviar continua', (__, extra) => {
        mensagens.value = [resposta(extra)];

        expect(enviar(mount(RascunhoAcoes)).exists()).toBe(true);
      });
    });

    it('cliente escreveu depois da nota e ninguém respondeu: vencido, sem Enviar e sem selo', () => {
      mensagens.value = [cliente()];
      const wrapper = mount(RascunhoAcoes);

      expect(enviar(wrapper).exists()).toBe(false);
      expect(wrapper.text()).not.toContain('RAMON.RASCUNHO_ACOES.ENVIADO');
      expect(wrapper.text()).not.toContain('RAMON.RASCUNHO_ACOES.RESPONDIDO');
      const icones = mount(RascunhoAcoes, { props: { modo: 'icones' } });
      expect(icones.find('[data-testid="rascunho-copiar"]').exists()).toBe(
        true
      );
      expect(icones.find('[data-testid="rascunho-editar"]').exists()).toBe(
        false
      );
    });

    it('cliente escreveu antes da nota: o Enviar continua', () => {
      mensagens.value = [cliente({ created_at: 900 })];

      expect(enviar(mount(RascunhoAcoes)).exists()).toBe(true);
    });

    describe('duas notas de rascunho seguidas', () => {
      const outraNota = (extra = {}) => ({
        id: 70,
        message_type: 1,
        private: true,
        created_at: 1050,
        content: 'RASCUNHO (revisar antes de enviar):\nTexto mais novo.',
        sender: { id: 2, type: 'captain_assistant' },
        ...extra,
      });

      it('a mais antiga (há outra depois): sem Enviar, sem selo, só o Copiar', () => {
        mensagens.value = [outraNota()];
        const wrapper = mount(RascunhoAcoes);

        expect(enviar(wrapper).exists()).toBe(false);
        expect(wrapper.text()).not.toContain('RAMON.RASCUNHO_ACOES.ENVIADO');
        expect(wrapper.text()).not.toContain('RAMON.RASCUNHO_ACOES.RESPONDIDO');
        const icones = mount(RascunhoAcoes, { props: { modo: 'icones' } });
        expect(icones.find('[data-testid="rascunho-copiar"]').exists()).toBe(
          true
        );
        expect(icones.find('[data-testid="rascunho-editar"]').exists()).toBe(
          false
        );
      });

      it('a mais nova (a outra é anterior): o Enviar continua', () => {
        mensagens.value = [outraNota({ created_at: 900 })];

        expect(enviar(mount(RascunhoAcoes)).exists()).toBe(true);
      });

      it('nota privada comum depois: o Enviar continua', () => {
        mensagens.value = [outraNota({ content: 'Liguei e não atendeu.' })];

        expect(enviar(mount(RascunhoAcoes)).exists()).toBe(true);
      });

      it('respondida antes da nota nova: fica o selo da resposta', () => {
        mensagens.value = [
          outraNota({ created_at: 1200 }),
          FORMATOS['carregada ao abrir (jbuilder)']({ created_at: 1100 }),
        ];

        expect(mount(RascunhoAcoes).text()).toContain(
          'RAMON.RASCUNHO_ACOES.ENVIADO'
        );
      });
    });

    // CV-02: o servidor carimba a resposta (Ramon::RascunhoCarimbo: content_attributes.ramon_rascunho_ia
    // com nota_id e desfecho). Com carimbo, ele decide; a comparação de texto fica de reserva.
    describe('resposta com o carimbo do servidor', () => {
      const carimbada = (carimbo, extra = {}) =>
        FORMATOS['chegada pelo websocket']({
          content_attributes: { ramon_rascunho_ia: carimbo },
          ...extra,
        });

      it('carimbo "igual" desta nota: Enviado, mesmo com o texto diferente aqui', () => {
        mensagens.value = [
          carimbada(
            { nota_id: 40, desfecho: 'igual' },
            { content: 'Texto que o WhatsApp formatou diferente' }
          ),
        ];

        expect(mount(RascunhoAcoes).text()).toContain(
          'RAMON.RASCUNHO_ACOES.ENVIADO'
        );
      });

      it('carimbo "editado" desta nota: Respondido, mesmo com o texto parecido aqui', () => {
        mensagens.value = [carimbada({ nota_id: 40, desfecho: 'editado' })];
        const wrapper = mount(RascunhoAcoes);

        expect(wrapper.text()).toContain('RAMON.RASCUNHO_ACOES.RESPONDIDO');
        expect(wrapper.text()).not.toContain('RAMON.RASCUNHO_ACOES.ENVIADO');
      });

      it('carimbo de outra nota: Respondido', () => {
        mensagens.value = [carimbada({ nota_id: 99, desfecho: 'igual' })];

        expect(mount(RascunhoAcoes).text()).toContain(
          'RAMON.RASCUNHO_ACOES.RESPONDIDO'
        );
      });
    });

    it('resposta humana antes da fala do cliente (ambas depois da nota): conta a resposta', () => {
      mensagens.value = [
        cliente({ created_at: 1200 }),
        FORMATOS['carregada ao abrir (jbuilder)']({ created_at: 1100 }),
      ];
      const wrapper = mount(RascunhoAcoes);

      expect(wrapper.text()).toContain('RAMON.RASCUNHO_ACOES.ENVIADO');
    });
  });
});
