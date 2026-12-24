import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import { nextTick } from 'vue';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import ResolveAction from '../ResolveAction.vue';
import ramon from 'dashboard/i18n/locale/pt_BR/ramon.json';
import { findSnoozeTime } from 'dashboard/helper/snoozeHelpers';
import { useEmitter } from 'dashboard/composables/emitter';
import { useAlert } from 'dashboard/composables';
import { CMD_MUDAR_STATUS } from 'dashboard/routes/dashboard/ramon/helpers/cabecalho';

// RAMON.* vem do pt_BR de verdade; o resto devolve a própria chave.
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: k => k.split('.').reduce((o, c) => o?.[c], ramon) ?? k,
  }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/composables/emitter', () => ({ useEmitter: vi.fn() }));
vi.mock('dashboard/composables/useKeyboardEvents', () => ({
  useKeyboardEvents: vi.fn(),
}));
vi.mock('dashboard/composables/useConversationRequiredAttributes', () => ({
  useConversationRequiredAttributes: () => ({
    checkMissingAttributes: () => ({ hasMissing: false, missing: [] }),
  }),
}));

const montar = (chat, inbox = {}, props = {}, resposta = Promise.resolve()) => {
  const toggleStatus = vi.fn(() =>
    typeof resposta === 'function' ? resposta() : resposta
  );
  const store = createStore({
    state: () => ({ chat }),
    getters: {
      getSelectedChat: state => state.chat,
      'inboxes/getInbox': () => () => inbox,
    },
    actions: { toggleStatus: (_ctx, payload) => toggleStatus(payload) },
  });
  const wrapper = mount(ResolveAction, {
    props,
    global: {
      plugins: [store],
      stubs: { ConversationResolveAttributesModal: true },
      directives: { onClickaway: {} },
    },
  });
  return { wrapper, toggleStatus };
};

const rotulos = wrapper => wrapper.findAll('button').map(b => b.text());

describe('ResolveAction.vue', () => {
  it('caixa do escritório, Pendente (IA respondeu): Resolver direto, 1 clique', async () => {
    const { wrapper, toggleStatus } = montar(
      { id: 54, inbox_id: 6, status: 'pending' },
      { id: 6, portaria_enabled: true }
    );

    expect(rotulos(wrapper)).toContain('CONVERSATION.HEADER.RESOLVE_ACTION');
    expect(rotulos(wrapper)).not.toContain('CONVERSATION.HEADER.OPEN_ACTION');

    await wrapper.find('[data-testid="resolver-direto"]').trigger('click');
    expect(toggleStatus).toHaveBeenCalledWith(
      expect.objectContaining({ conversationId: 54, status: 'resolved' })
    );
  });

  it('outras caixas, Pendente: continua Abrir', () => {
    const { wrapper } = montar(
      { id: 30, inbox_id: 1, status: 'pending' },
      { id: 1, portaria_enabled: false }
    );

    expect(rotulos(wrapper)).toContain('CONVERSATION.HEADER.OPEN_ACTION');
    expect(wrapper.find('[data-testid="resolver-direto"]').exists()).toBe(
      false
    );
  });

  it('caixa do escritório, aberta: Resolver de sempre (com o menu ao lado)', () => {
    const { wrapper } = montar(
      { id: 55, inbox_id: 6, status: 'open' },
      { id: 6, portaria_enabled: true }
    );

    expect(rotulos(wrapper)).toContain('CONVERSATION.HEADER.RESOLVE_ACTION');
    expect(wrapper.find('[data-testid="resolver-direto"]').exists()).toBe(
      false
    );
  });

  describe('pele nova', () => {
    const aberta = { id: 7, inbox_id: 1, status: 'open' };
    const abrirMenu = async wrapper => {
      await wrapper.find('[aria-haspopup="menu"]').trigger('click');
    };

    afterEach(() => vi.useRealTimers());

    it('aberta (comercial): botão dividido "Resolver | ⌄"; o ⌄ abre o menu de 232 com Resolver, "Adiar até…" e "Devolver à IA"', async () => {
      const { wrapper } = montar(aberta);
      expect(rotulos(wrapper)[0]).toBe('CONVERSATION.HEADER.RESOLVE_ACTION');
      const seta = wrapper.find('[aria-haspopup="menu"]');
      expect(seta.attributes('aria-label')).toBe('Adiar ou devolver à IA');
      expect(seta.attributes('title')).toBe('Adiar · Devolver à IA');
      expect(seta.attributes('aria-expanded')).toBe('false');
      expect(wrapper.find('[role="menu"]').exists()).toBe(false);

      await abrirMenu(wrapper);
      const menu = wrapper.find('[role="menu"]');
      expect(menu.classes()).toContain('w-[232px]');
      expect(seta.attributes('aria-expanded')).toBe('true');
      expect(menu.findAll('[role="menuitem"]').map(i => i.text())).toEqual([
        'CONVERSATION.HEADER.RESOLVE_ACTION',
        'Adiar até…',
        'Devolver à IA',
      ]);
    });

    it('escritório: o ⌄ segue com "Marcar como pendente"', async () => {
      const { wrapper } = montar(aberta, { portaria_enabled: true });
      const seta = wrapper.find('[aria-haspopup="menu"]');
      expect(seta.attributes('aria-label')).toBe(
        'Adiar ou marcar como pendente'
      );
      await abrirMenu(wrapper);
      expect(wrapper.find('[data-testid="resolver-pendente"]').text()).toBe(
        'Marcar como pendente'
      );
    });

    it('"Adiar até…" abre o submenu com "Daqui a 1 hora 15:06", "Amanhã de manhã seg, 09:00", "Próxima semana seg, 14/12" e "Escolher data e hora…"', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 11, 6, 14, 6));
      const { wrapper } = montar(aberta);
      await abrirMenu(wrapper);
      await wrapper.find('[data-testid="resolver-adiar"]').trigger('click');
      const sub = wrapper.find('[data-testid="submenu-adiar"]');
      expect(sub.text()).toContain('Adiar até');
      const linhas = sub.findAll('[role="menuitem"]').map(i =>
        i
          .findAll('span')
          .map(x => x.text())
          .filter(Boolean)
          .join(' ')
      );
      expect(linhas).toEqual([
        'Daqui a 1 hora 15:06',
        'Amanhã de manhã seg, 09:00',
        'Próxima semana seg, 14/12',
        'Escolher data e hora…',
      ]);
    });

    it('"Daqui a 1 hora" grava snoozed com o horário de findSnoozeTime', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 11, 6, 14, 6));
      const { wrapper, toggleStatus } = montar(aberta);
      await abrirMenu(wrapper);
      await wrapper.find('[data-testid="resolver-adiar"]').trigger('click');
      await wrapper
        .find('[data-testid="adiar-an_hour_from_now"]')
        .trigger('click');
      expect(toggleStatus).toHaveBeenCalledWith({
        conversationId: 7,
        status: 'snoozed',
        snoozedUntil: findSnoozeTime('an_hour_from_now'),
      });
    });

    it('"Devolver à IA" (comercial) grava pending', async () => {
      const { wrapper, toggleStatus } = montar(aberta);
      await abrirMenu(wrapper);
      await wrapper.find('[data-testid="resolver-pendente"]').trigger('click');
      expect(toggleStatus).toHaveBeenCalledWith(
        expect.objectContaining({ conversationId: 7, status: 'pending' })
      );
    });

    it('semMenu: sem o ⌄', () => {
      const { wrapper } = montar(aberta, {}, { semMenu: true });
      expect(wrapper.find('[aria-haspopup="menu"]').exists()).toBe(false);
      expect(rotulos(wrapper)).toEqual(['CONVERSATION.HEADER.RESOLVE_ACTION']);
    });

    it('soIcone: 32×32, só circle-check, aria-label e title "Resolver"; Pendente do comercial vira circle-dot "Abrir"', () => {
      const { wrapper } = montar(aberta, {}, { soIcone: true });
      const b = wrapper.find('button');
      expect(b.classes()).toEqual(expect.arrayContaining(['w-8', '!px-0']));
      expect(b.text()).toBe('');
      expect(b.find('.i-lucide-circle-check').exists()).toBe(true);
      expect(b.attributes('aria-label')).toBe(
        'CONVERSATION.HEADER.RESOLVE_ACTION'
      );
      expect(b.attributes('title')).toBe('CONVERSATION.HEADER.RESOLVE_ACTION');

      const pend = montar(
        { id: 8, inbox_id: 1, status: 'pending' },
        {},
        { soIcone: true }
      ).wrapper.find('button');
      expect(pend.find('.i-lucide-circle-dot').exists()).toBe(true);
      expect(pend.attributes('aria-label')).toBe(
        'CONVERSATION.HEADER.OPEN_ACTION'
      );
    });

    it('Pendente do comercial: "Abrir" secundário com circle-dot, sem ⌄; Escritório: resolver-direto com circle-check', () => {
      const com = montar({ id: 8, inbox_id: 1, status: 'pending' }).wrapper;
      expect(com.find('.i-lucide-circle-dot').exists()).toBe(true);
      expect(com.find('[aria-haspopup="menu"]').exists()).toBe(false);
      const esc = montar(
        { id: 9, inbox_id: 6, status: 'pending' },
        { portaria_enabled: true }
      ).wrapper;
      const direto = esc.find('[data-testid="resolver-direto"]');
      expect(direto.find('.i-lucide-circle-check').exists()).toBe(true);
      expect(esc.find('[aria-haspopup="menu"]').exists()).toBe(false);
    });

    it('Alt+M clica o ⌄ (botão nativo) e abre o menu', async () => {
      useKeyboardEvents.mockClear();
      const { wrapper } = montar(aberta);
      const mapa = useKeyboardEvents.mock.calls[0][0];
      mapa['Alt+KeyM'].action();
      await nextTick();
      expect(wrapper.find('[role="menu"]').exists()).toBe(true);
    });

    it('Alt+M sem o ⌄ (abaixo de 900): pede ao ⋯ que abra (abrirMais), onde Adiar/Pendente estão', () => {
      useKeyboardEvents.mockClear();
      const sem = montar(aberta, {}, { semMenu: true });
      useKeyboardEvents.mock.calls.at(-1)[0]['Alt+KeyM'].action();
      expect(sem.wrapper.find('[role="menu"]').exists()).toBe(false);
      expect(sem.wrapper.emitted('abrirMais')).toHaveLength(1);
      // Pendente do comercial: não há Adiar/Pendente em lugar nenhum
      const pend = montar(
        { id: 8, inbox_id: 1, status: 'pending' },
        {},
        { semMenu: true }
      );
      useKeyboardEvents.mock.calls.at(-1)[0]['Alt+KeyM'].action();
      expect(pend.wrapper.emitted('abrirMais')).toBeUndefined();
    });

    const mudarStatus = () =>
      useEmitter.mock.calls.findLast(
        ([evento]) => evento === CMD_MUDAR_STATUS
      )[1];

    it('CMD_MUDAR_STATUS (o ⋯ usa) passa pelo mesmo toggleStatus; clique duplo grava uma vez só', async () => {
      useEmitter.mockClear();
      const { toggleStatus } = montar(aberta, {}, {}, new Promise(() => {}));
      mudarStatus()({ status: 'pending' });
      mudarStatus()({ status: 'pending' });
      expect(toggleStatus).toHaveBeenCalledTimes(1);
      expect(toggleStatus).toHaveBeenCalledWith(
        expect.objectContaining({ conversationId: 7, status: 'pending' })
      );
    });

    it('falha ao mudar o status: alerta de erro de hoje e o botão destrava', async () => {
      useEmitter.mockClear();
      useAlert.mockClear();
      const { wrapper } = montar(aberta, {}, {}, () =>
        Promise.reject(new Error('500'))
      );
      await mudarStatus()({ status: 'snoozed', snoozedUntil: 1 });
      await nextTick();
      expect(useAlert).toHaveBeenCalledWith(
        'CONVERSATION.CHANGE_STATUS_FAILED'
      );
      expect(wrapper.find('button').attributes('disabled')).toBeUndefined();
    });

    it('resolvida: "Reabrir" com rotate-ccw e o ⌄', () => {
      const { wrapper } = montar({ id: 9, inbox_id: 1, status: 'resolved' });
      expect(wrapper.find('.i-lucide-rotate-ccw').exists()).toBe(true);
      expect(wrapper.find('[aria-haspopup="menu"]').exists()).toBe(true);
    });

    it('carregando: o ícone vira spinner e o botão fica disabled', async () => {
      const { wrapper } = montar(aberta, {}, {}, new Promise(() => {}));
      await wrapper.find('button').trigger('click');
      await nextTick();
      expect(wrapper.find('.i-lucide-loader-circle').exists()).toBe(true);
      expect(wrapper.find('button').attributes('disabled')).toBeDefined();
    });
  });
});
