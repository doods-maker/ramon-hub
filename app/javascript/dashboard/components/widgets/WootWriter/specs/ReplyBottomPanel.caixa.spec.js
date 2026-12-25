import { withFullI18n } from 'test-i18n';
import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import ReplyBottomPanel from '../ReplyBottomPanel.vue';

withFullI18n();

const setSignatureFlagForInbox = vi.fn();

vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({
    setSignatureFlagForInbox,
    fetchSignatureFlagFromUISettings: () => false,
  }),
}));
vi.mock('dashboard/composables/useKeyboardEvents', () => ({
  useKeyboardEvents: () => {},
}));
vi.mock('activestorage', () => ({ start: () => {} }));

let lead;
let portaria;

const store = createStore({
  getters: {
    getSelectedChat: () => ({ id: 1, inbox_id: 6 }),
    'leads/getLeadByConversationId': () => () => lead,
    'inboxes/getInbox': () => () => ({ portaria_enabled: portaria }),
    'inboxes/getInboxById': () => () => ({ portaria_enabled: portaria }),
    getCurrentAccountId: () => 1,
    'accounts/isFeatureEnabledonAccount': () => () => true,
    'integrations/getUIFlags': () => ({}),
  },
});

const montar = (props = {}, slots = {}) =>
  mount(ReplyBottomPanel, {
    props: {
      inbox: { channel_type: 'Channel::Whatsapp' },
      conversationId: 1,
      portalSlug: '',
      showFileUpload: true,
      showAudioRecorder: true,
      enableWhatsAppTemplates: true,
      isSendDisabled: true,
      ...props,
    },
    slots,
    global: {
      plugins: [store],
      mocks: { $t: k => k },
      directives: { tooltip: {} },
      stubs: {
        FileUpload: { template: '<div><slot /></div>' },
        VideoCallButton: true,
        BotaoSugerirHorarios: true,
        BotaoSugerirResposta: true,
        BotaoAndamento: true,
        NextButton: {
          props: ['icon', 'label', 'disabled'],
          template:
            '<button :data-icon="icon" :disabled="disabled" v-bind="$attrs">{{ label }}<slot name="icon" /><slot /></button>',
        },
      },
    },
  });

const icones = w =>
  w.findAll('button[data-icon]').map(b => b.attributes('data-icon'));

describe('ReplyBottomPanel.vue (caixa)', () => {
  beforeEach(() => {
    setSignatureFlagForInbox.mockClear();
    lead = undefined;
    portaria = false;
  });

  it('com ação da caixa: um só divisor; sem ação: nenhum', () => {
    expect(montar().findAll('[data-testid="caixa-divisor"]')).toHaveLength(0);
    lead = { id: 9 };
    portaria = true; // lead e escritório juntos: ainda um divisor só
    expect(montar().findAll('[data-testid="caixa-divisor"]')).toHaveLength(1);
  });

  it('sem divisor na Nota nem com a janela fechada', () => {
    lead = { id: 9 };
    expect(
      montar({ isNote: true }).find('[data-testid="caixa-divisor"]').exists()
    ).toBe(false);
    expect(
      montar({ isEditorDisabled: true })
        .find('[data-testid="caixa-divisor"]')
        .exists()
    ).toBe(false);
  });

  it('@ com a lista aberta: aria-expanded e cor de aberto', () => {
    const fechado = montar({ isNote: true }).find(
      '[data-testid="caixa-mencionar"]'
    );
    expect(fechado.attributes('aria-expanded')).toBe('false');
    expect(fechado.classes()).not.toContain('!bg-n-alpha-2');
    const aberto = montar({ isNote: true, mencaoAberta: true }).find(
      '[data-testid="caixa-mencionar"]'
    );
    expect(aberto.attributes('aria-expanded')).toBe('true');
    expect(aberto.classes()).toContain('!bg-n-alpha-2');
  });

  it('Nota: o ⋯ some inteiro mesmo com artigo disponível', () => {
    const w = montar({
      isNote: true,
      isOnPrivateNote: true,
      portalSlug: 'ajuda',
    });
    expect(w.find('[data-testid="caixa-mais"]').exists()).toBe(false);
    expect(
      montar({ portalSlug: 'ajuda' })
        .find('[data-testid="caixa-mais"]')
        .exists()
    ).toBe(true);
  });

  it('Responder: emoji, anexo, áudio, Modelos e ⋯ em Lucide; Enviar com send-horizontal', () => {
    const w = montar();
    expect(icones(w)).toEqual([
      'i-lucide-smile',
      'i-lucide-paperclip',
      'i-lucide-mic',
      'i-lucide-file-text',
      'i-lucide-ellipsis',
      'i-lucide-send-horizontal',
    ]);
    expect(w.find('[data-testid="caixa-enviar"]').text()).toBe(
      'RAMON.CAIXA.ENVIAR'
    );
  });

  it('Enviar desabilitado com o campo vazio: fica na linha, desabilitado', () => {
    expect(
      montar().find('[data-testid="caixa-enviar"]').attributes('disabled')
    ).toBeDefined();
  });

  it('a chave entra pelo slot, antes do Enviar', () => {
    const w = montar({}, { chave: '<i data-testid="chave" />' });
    const html = w.html();
    expect(html.indexOf('data-testid="chave"')).toBeLessThan(
      html.indexOf('data-testid="caixa-enviar"')
    );
  });

  it('Nota: sai áudio, Modelos, ação e ⋯; entra @; "Só a equipe vê" e "Salvar nota" com cadeado', () => {
    const w = montar(
      {
        isNote: true,
        isOnPrivateNote: true,
        showAudioRecorder: false,
        enableWhatsAppTemplates: false,
        isSendDisabled: false,
      },
      { chave: '<i data-testid="chave" />' }
    );
    expect(icones(w)).toEqual([
      'i-lucide-smile',
      'i-lucide-paperclip',
      'i-lucide-at-sign',
      'i-lucide-lock',
    ]);
    expect(w.find('[data-testid="caixa-so-equipe"]').text()).toBe(
      'RAMON.CAIXA.SO_EQUIPE'
    );
    expect(w.find('[data-testid="caixa-enviar"]').text()).toBe(
      'RAMON.CAIXA.SALVAR_NOTA'
    );
    expect(w.findComponent({ name: 'BotaoSugerirHorarios' }).exists()).toBe(
      false
    );
    expect(w.find('[data-testid="chave"]').exists()).toBe(false);
  });

  it('clicar no @ emite mencionar', async () => {
    const w = montar({ isNote: true, isOnPrivateNote: true });
    await w.find('[data-testid="caixa-mencionar"]').trigger('click');
    expect(w.emitted('mencionar')).toHaveLength(1);
  });

  it('editor desabilitado (janela de 24 h): só Modelos, sem chave', () => {
    const w = montar(
      { isEditorDisabled: true },
      { chave: '<i data-testid="chave" />' }
    );
    expect(icones(w)).toEqual([
      'i-lucide-file-text',
      'i-lucide-send-horizontal',
    ]);
    expect(w.find('[data-testid="chave"]').exists()).toBe(false);
    expect(w.find('[data-testid="caixa-mais"]').exists()).toBe(false);
  });

  it('⋯ abre o menu com Assinatura e alterna a assinatura', async () => {
    const w = montar();
    await w.find('[data-testid="caixa-mais"]').trigger('click');
    const menu = w.find('[data-testid="caixa-mais-menu"]');
    expect(menu.text()).toContain('CONVERSATION.FOOTER.ENABLE_SIGN_TOOLTIP');
    await menu.find('button').trigger('click');
    expect(setSignatureFlagForInbox).toHaveBeenCalledWith(
      'Channel::Whatsapp',
      true
    );
  });

  it('caixa estreita (modelosNoMais): Modelos do WhatsApp sai da linha e entra no ⋯', async () => {
    const w = montar({ degraus: { modelosNoMais: true } });
    expect(icones(w)).not.toContain('i-lucide-file-text');
    await w.find('[data-testid="caixa-mais"]').trigger('click');
    const modelos = w
      .findAll('[data-testid="caixa-mais-menu"] button')
      .find(b => b.text() === 'RAMON.CAIXA.MODELOS');
    await modelos.trigger('click');
    expect(w.emitted('selectWhatsappTemplate')).toHaveLength(1);
  });

  it('janela fechada + caixa estreita: Modelos ficam na linha, fora do ⋯', () => {
    const w = montar({
      isEditorDisabled: true,
      degraus: { modelosNoMais: true },
    });
    expect(icones(w)).toContain('i-lucide-file-text');
    expect(w.find('[data-testid="caixa-mais"]').exists()).toBe(false);
  });

  it('"Sugerir resposta" fica na barra, logo antes do "Sugerir horários"; sai na Nota', () => {
    const w = montar();
    const resposta = w.findComponent({ name: 'BotaoSugerirResposta' });
    expect(resposta.exists()).toBe(true);
    expect(resposta.element.nextElementSibling).toBe(
      w.findComponent({ name: 'BotaoSugerirHorarios' }).element
    );
    expect(
      montar({ isNote: true, isOnPrivateNote: true })
        .findComponent({ name: 'BotaoSugerirResposta' })
        .exists()
    ).toBe(false);
  });

  it('rotuloAcao chega aos botões da caixa como comRotulo', () => {
    const w = montar({ degraus: { rotuloAcao: true } });
    expect(
      w.findComponent({ name: 'BotaoSugerirHorarios' }).attributes('comrotulo')
    ).toBe('true');
  });

  it('Equipe: mantém a caixa de hoje', () => {
    const w = montar({ equipe: true, isSendDisabled: false });
    expect(icones(w)).toContain('i-ph-smiley-sticker');
    expect(icones(w)).toContain('i-ph-paper-plane-right-fill');
    ['caixa-mais', 'caixa-mencionar', 'caixa-so-equipe'].forEach(id =>
      expect(w.find(`[data-testid="${id}"]`).exists()).toBe(false)
    );
  });
});
