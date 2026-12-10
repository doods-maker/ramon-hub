import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import CommandBar from '../commandbar.vue';
import {
  ATALHO,
  TEXTO_META,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';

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
// O componente troca o rodapé por quem vier no slot "footer" (filho direto): vai o nosso.
describe('Ctrl+K: rodapé', () => {
  it('nosso rodapé vai no slot "footer" do ninja-keys, com as dicas traduzidas e a tecla do kit', () => {
    const w = mount(CommandBar);
    const rodape = w.find('ninja-keys > [slot="footer"]');
    expect(rodape.exists()).toBe(true);
    ['SELECIONAR', 'NAVEGAR', 'FECHAR', 'VOLTAR', 'TECLA_ESC'].forEach(chave =>
      expect(rodape.text()).toContain(`RAMON.CTRL_K.RODAPE.${chave}`)
    );
    const teclas = rodape.findAll('kbd');
    expect(teclas).toHaveLength(4);
    teclas.forEach(k =>
      expect(k.classes()).toEqual(expect.arrayContaining(ATALHO.split(' ')))
    );
    expect(rodape.classes()).toEqual(
      expect.arrayContaining(TEXTO_META.split(' '))
    );
  });
});
