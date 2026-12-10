import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import { nextTick } from 'vue';
import MoreActions from '../MoreActions.vue';
import { CONVERSA_NO_DOCK } from 'dashboard/routes/dashboard/ramon/helpers/cabecalho';
import ramon from 'dashboard/i18n/locale/pt_BR/ramon.json';
import { emitter } from 'shared/helpers/mitt';
import {
  CMD_RESOLVE_CONVERSATION,
  CMD_REOPEN_CONVERSATION,
} from 'dashboard/helper/commandbar/events';
import { CMD_MUDAR_STATUS } from 'dashboard/routes/dashboard/ramon/helpers/cabecalho';
import { findSnoozeTime } from 'dashboard/helper/snoozeHelpers';

// RAMON.* vem do pt_BR de verdade; o resto devolve a própria chave.
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (k, p = {}) =>
      k
        .split('.')
        .reduce((o, c) => o?.[c], ramon)
        ?.replace?.(/\{(\w+)\}/g, (_, n) => p[n]) ?? k,
  }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/composables/useAdmin', () => ({
  useAdmin: () => ({ isAdmin: { value: true } }),
}));

const MenuMacrosFalso = {
  template: '<div data-testid="menu-macros-falso" />',
};
const ResolveActionFalso = {
  props: ['semMenu', 'soIcone', 'conversationId', 'status'],
  emits: ['abrirMais'],
  template: '<div data-testid="resolve-action" />',
};

const LigacaoFalsa = {
  name: 'ConversationCallButton',
  props: { inbox: Object, chat: Object, comoItem: Boolean },
  template: '<button role="menuitem" data-testid="ligacao-falsa" />',
};

const montar = (chat = {}, degraus = {}, inbox = {}, provide = {}) => {
  const store = createStore({
    state: () => ({ chat: { id: 5, inbox_id: 1, status: 'open', ...chat } }),
    getters: {
      getSelectedChat: state => state.chat,
      'inboxes/getInbox': () => () => inbox,
    },
    actions: { muteConversation: vi.fn(), toggleStatus: vi.fn() },
  });
  return mount(MoreActions, {
    props: { degraus },
    attachTo: document.body,
    global: {
      plugins: [store],
      provide,
      stubs: {
        ConversationCallButton: LigacaoFalsa,
        ResolveAction: ResolveActionFalso,
        MenuMacros: MenuMacrosFalso,
        EmailTranscriptModal: true,
        RodarFluxo: true,
      },
    },
  });
};

const abrir = async wrapper => {
  await wrapper.find('[data-testid="mais-abrir"]').trigger('click');
};
describe('MoreActions.vue', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('⋯ ghost 32 com ellipsis e "Mais ações"; aberto em bg-n-alpha-2; menu de 224 alinhado à direita', async () => {
    const wrapper = montar();
    const mais = wrapper.find('[data-testid="mais-abrir"]');
    expect(mais.classes()).toContain('size-8');
    expect(mais.find('.i-lucide-ellipsis').exists()).toBe(true);
    expect(mais.attributes('aria-label')).toBe(
      'CONVERSATION.HEADER.MORE_ACTIONS'
    );
    expect(mais.attributes('title')).toBe('CONVERSATION.HEADER.MORE_ACTIONS');
    expect(mais.classes()).not.toContain('bg-n-alpha-2');
    await abrir(wrapper);
    expect(mais.classes()).toContain('bg-n-alpha-2');
    expect(wrapper.find('[role="menu"]').classes()).toEqual(
      expect.arrayContaining(['w-[224px]', 'right-0', 'absolute'])
    );
  });

  it('itens de hoje: Silenciar (ou Reativar), Enviar transcrição e, para admin, Rodar fluxo', async () => {
    const wrapper = montar();
    await abrir(wrapper);
    expect(wrapper.findAll('[role="menuitem"]').map(i => i.text())).toEqual([
      'CONTACT_PANEL.MUTE_CONTACT',
      'CONTACT_PANEL.SEND_TRANSCRIPT',
      ramon.CAPTAIN_RAMON.FLUXOS.RODAR.ITEM,
    ]);
    const silenciada = montar({ muted: true });
    await abrir(silenciada);
    expect(silenciada.findAll('[role="menuitem"]')[0].text()).toBe(
      'CONTACT_PANEL.UNMUTE_CONTACT'
    );
  });

  it('resolverSemMenu: entram "Adiar até…" (com o submenu) e "Devolver à IA" (comercial) antes de um divisor', async () => {
    const wrapper = montar({}, { resolverSemMenu: true });
    await abrir(wrapper);
    const rotulos = wrapper.findAll('[role="menuitem"]').map(i => i.text());
    expect(rotulos.slice(0, 3)).toEqual([
      'Adiar até…',
      'Devolver à IA',
      'CONTACT_PANEL.MUTE_CONTACT',
    ]);
    expect(wrapper.find('[data-testid="mais-divisor"]').exists()).toBe(true);
    await wrapper.find('[data-testid="mais-adiar"]').trigger('click');
    expect(wrapper.find('[data-testid="submenu-adiar"]').exists()).toBe(true);
  });

  it('Adiar e Pendente (escritório) do ⋯ não gravam aqui: fecham o menu e pedem ao ResolveAction (CMD_MUDAR_STATUS)', async () => {
    const emit = vi.spyOn(emitter, 'emit');
    const wrapper = montar(
      {},
      { resolverSemMenu: true },
      { portaria_enabled: true }
    );
    await abrir(wrapper);
    await wrapper.find('[data-testid="mais-pendente"]').trigger('click');
    expect(emit).toHaveBeenCalledWith(CMD_MUDAR_STATUS, {
      status: 'pending',
      snoozedUntil: undefined,
    });
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    await abrir(wrapper);
    await wrapper.find('[data-testid="mais-adiar"]').trigger('click');
    await wrapper
      .find('[data-testid="adiar-an_hour_from_now"]')
      .trigger('click');
    expect(emit).toHaveBeenCalledWith(CMD_MUDAR_STATUS, {
      status: 'snoozed',
      snoozedUntil: findSnoozeTime('an_hour_from_now'),
    });
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
  });

  it('Alt+M sem o ⌄ (abrirMais do ResolveAction) abre o ⋯', async () => {
    const wrapper = montar({}, { resolverSemMenu: true });
    wrapper.findComponent(ResolveActionFalso).vm.$emit('abrirMais');
    await nextTick();
    expect(wrapper.find('[data-testid="mais-menu"]').exists()).toBe(true);
  });

  it('status lido da store, não do prop: Adiada mostra "Status: Adiada até …"', async () => {
    const wrapper = montar(
      { status: 'snoozed', snoozed_until: null },
      { pilulaEMacrosNoMais: true }
    );
    await abrir(wrapper);
    expect(wrapper.find('[data-testid="mais-status"]').text()).toBe(
      `Status: ${ramon.RAMON.CABECALHO.STATUS.ADIADA_SEM_DATA}`
    );
  });

  it('pilulaEMacrosNoMais: linha "Status: Pendente" (só leitura) e "Macros", que troca o menu pela lista do MenuMacros', async () => {
    const wrapper = montar(
      { status: 'pending' },
      { pilulaEMacrosNoMais: true }
    );
    await abrir(wrapper);
    const status = wrapper.find('[data-testid="mais-status"]');
    expect(status.text()).toBe('Status: Pendente');
    expect(status.element.tagName).not.toBe('BUTTON');
    await wrapper.find('[data-testid="mais-macros"]').trigger('click');
    expect(wrapper.find('[data-testid="menu-macros-falso"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-testid="mais-status"]').exists()).toBe(false);
  });

  it('resolverNoMais: o ResolveAction continua montado e oculto (atalhos vivos); o item "Resolver" emite CMD_RESOLVE_CONVERSATION', async () => {
    const emit = vi.spyOn(emitter, 'emit');
    const wrapper = montar({}, { resolverNoMais: true });
    const resolve = wrapper.find('[data-testid="resolve-action"]');
    expect(resolve.exists()).toBe(true);
    expect(resolve.element.style.display).toBe('none');
    await abrir(wrapper);
    await wrapper.find('[data-testid="mais-resolver"]').trigger('click');
    expect(emit).toHaveBeenCalledWith(CMD_RESOLVE_CONVERSATION);
  });

  it('resolverNoMais em Pendente do comercial: o item é "Abrir" e emite CMD_REOPEN_CONVERSATION; no Escritório é "Resolver"', async () => {
    const emit = vi.spyOn(emitter, 'emit');
    const comercial = montar({ status: 'pending' }, { resolverNoMais: true });
    await abrir(comercial);
    const item = comercial.find('[data-testid="mais-resolver"]');
    expect(item.text()).toBe('CONVERSATION.HEADER.OPEN_ACTION');
    await item.trigger('click');
    expect(emit).toHaveBeenCalledWith(CMD_REOPEN_CONVERSATION);

    const escritorio = montar(
      { status: 'pending' },
      { resolverNoMais: true },
      { portaria_enabled: true }
    );
    await abrir(escritorio);
    expect(escritorio.find('[data-testid="mais-resolver"]').text()).toBe(
      'CONVERSATION.HEADER.RESOLVE_ACTION'
    );
  });

  it('passa semMenu e soIcone ao ResolveAction', async () => {
    const wrapper = montar(
      {},
      { resolverSemMenu: true, resolverSoIcone: true }
    );
    await nextTick();
    const props = wrapper.findComponent(ResolveActionFalso).props();
    expect(props.semMenu).toBe(true);
    expect(props.soIcone).toBe(true);
  });

  it('setas no ⋯: do botão ↓ vai ao 1º item, End ao último, ↑ volta', async () => {
    const wrapper = montar();
    await abrir(wrapper);
    const itens = wrapper.findAll('[role="menuitem"]');
    const mais = wrapper.find('[data-testid="mais-abrir"]');
    mais.element.focus();
    await mais.trigger('keydown', { key: 'ArrowDown' });
    expect(document.activeElement).toBe(itens[0].element);
    await itens[0].trigger('keydown', { key: 'End' });
    expect(document.activeElement).toBe(itens.at(-1).element);
    await itens.at(-1).trigger('keydown', { key: 'ArrowUp' });
    expect(document.activeElement).toBe(itens.at(-2).element);
  });

  describe('no dock (inject CONVERSA_NO_DOCK)', () => {
    const noDock = abrirFicha => ({
      [CONVERSA_NO_DOCK]: { compacto: true, abrirFicha: { value: abrirFicha } },
    });

    it('"Painel do lead" abre o painel do dock e fecha o menu; sem lead ou fora do dock, não aparece', async () => {
      const abrirFicha = vi.fn();
      const wrapper = montar({}, {}, {}, noDock(abrirFicha));
      await abrir(wrapper);
      const item = wrapper.find('[data-testid="mais-painel"]');
      expect(item.text()).toBe('Painel do lead');
      expect(item.find('.i-lucide-panel-right').exists()).toBe(true);
      await item.trigger('click');
      expect(abrirFicha).toHaveBeenCalled();
      expect(wrapper.find('[role="menu"]').exists()).toBe(false);

      const semLead = montar({}, {}, {}, noDock(null));
      await abrir(semLead);
      expect(semLead.find('[data-testid="mais-painel"]').exists()).toBe(false);
      const fora = montar();
      await abrir(fora);
      expect(fora.find('[data-testid="mais-painel"]').exists()).toBe(false);
    });

    it('a ligação mora no ⋯ (como item) e o menu rola em vez de sair do dock; fora do dock, nada disso', async () => {
      const wrapper = montar({}, {}, {}, noDock(null));
      await abrir(wrapper);
      const ligacao = wrapper.findComponent(LigacaoFalsa);
      expect(ligacao.props('comoItem')).toBe(true);
      expect(ligacao.props('chat')).toMatchObject({ id: 5 });
      expect(wrapper.find('[role="menu"]').classes()).toContain(
        'overflow-y-auto'
      );

      // como os outros itens, Ligar fecha o menu
      await wrapper.find('[data-testid="ligacao-falsa"]').trigger('click');
      expect(wrapper.find('[role="menu"]').exists()).toBe(false);

      const fora = montar();
      await abrir(fora);
      expect(fora.findComponent(LigacaoFalsa).exists()).toBe(false);
      expect(fora.find('[role="menu"]').classes()).not.toContain(
        'overflow-y-auto'
      );
    });
  });

  it('sem a prop degraus: só os itens de hoje, ResolveAction com menu', async () => {
    const wrapper = montar();
    const props = wrapper.findComponent(ResolveActionFalso).props();
    expect(props.semMenu).toBe(false);
    expect(props.soIcone).toBe(false);
    await abrir(wrapper);
    expect(wrapper.find('[data-testid="mais-divisor"]').exists()).toBe(false);
  });
});
