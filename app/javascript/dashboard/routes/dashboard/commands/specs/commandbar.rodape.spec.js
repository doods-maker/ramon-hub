import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import CommandBar from '../commandbar.vue';

vi.mock('@chatwoot/ninja-keys', () => ({}));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k, tm: () => ({}) }) }));
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: vi.fn() }),
}));
vi.mock('dashboard/composables', () => ({ useTrack: vi.fn() }));
vi.mock('shared/composables/useLocale', () => ({
  useLocale: () => ({ resolvedLocale: ref('pt_BR') }),
}));
const vazio = vi.hoisted(() => nome => () => ({ [nome]: { value: [] } }));
vi.mock('dashboard/composables/commands/useAppearanceHotKeys', () => ({
  useAppearanceHotKeys: vazio('goToAppearanceHotKeys'),
}));
vi.mock('dashboard/composables/commands/useInboxHotKeys', () => ({
  useInboxHotKeys: vazio('inboxHotKeys'),
}));
vi.mock('dashboard/composables/commands/useGoToCommandHotKeys', () => ({
  useGoToCommandHotKeys: vazio('goToCommandHotKeys'),
}));
vi.mock('dashboard/composables/commands/useBulkActionsHotKeys', () => ({
  useBulkActionsHotKeys: vazio('bulkActionsHotKeys'),
}));
vi.mock('dashboard/composables/commands/useConversationHotKeys', () => ({
  useConversationHotKeys: vazio('conversationHotKeys'),
}));
vi.mock('dashboard/composables/commands/useIntranetHotKeys', () => ({
  useIntranetHotKeys: vazio('intranetHotKeys'),
}));
vi.mock('dashboard/composables/commands/useRamonLeadHotKeys', () => ({
  useRamonLeadHotKeys: () => ({
    ramonLeadHotKeys: ref([]),
    ensureLeadsLoaded: vi.fn(),
    buscarLeads: vi.fn(),
  }),
}));

// smoke 10/12: o rodapé nativo do ninja-keys vem em inglês ("to select", "to navigate"...).
// O componente aceita um rodapé próprio no slot "footer": vai o nosso, traduzido.
describe('Ctrl+K: rodapé', () => {
  it('troca o rodapé em inglês pelo nosso, com as quatro dicas traduzidas', () => {
    const w = mount(CommandBar);
    const rodape = w.find('[slot="footer"]');
    expect(rodape.exists()).toBe(true);
    ['SELECIONAR', 'NAVEGAR', 'FECHAR', 'VOLTAR'].forEach(dica =>
      expect(rodape.text()).toContain(`RAMON.CTRL_K.RODAPE.${dica}`)
    );
    expect(rodape.text()).not.toMatch(/to (select|navigate|close)/);
  });
});
