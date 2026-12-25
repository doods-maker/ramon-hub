import { ref } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { useRoute } from 'vue-router';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useCommandBar } from '@chatwoot/jumpbar';
import CommandBar from '../CommandBar.vue';

const track = vi.fn();
const dispatch = vi.fn();
let getters;

vi.mock('vue-router');
vi.mock('dashboard/composables/store');
vi.mock('dashboard/composables', () => ({
  useTrack: (...args) => track(...args),
}));
vi.mock('dashboard/composables/useKeyboardEvents', () => ({
  useKeyboardEvents: vi.fn(),
}));
vi.mock('@chatwoot/jumpbar', async importOriginal => ({
  ...(await importOriginal()),
  CommandBar: { template: '<div />' },
}));

const command = (id, extra = {}) => ({
  id,
  title: id,
  section: 'Section',
  ...extra,
});

const sources = {
  goToCommands: [command('goto'), command('goto_billing')],
  appearanceCommands: [command('appearance')],
  inboxCommands: [command('inbox')],
  listCommands: [command('list')],
  bulkActionCommands: [command('bulk')],
  conversationCommands: [
    command('conversation'),
    command('snooze_conversation', { page: true, placeholder: 'Type a time' }),
    command('until_tomorrow', {
      parent: 'snooze_conversation',
      run: vi.fn(),
    }),
  ],
  macroCommands: [command('macro')],
  cannedResponseCommands: [command('canned')],
  accountCommands: [command('account')],
  helpCommands: [command('help')],
  backCommands: [command('back')],
};

const pendingAttributes = ref(null);

vi.mock('dashboard/modules/command-bar/composables/useGoToCommands', () => ({
  useGoToCommands: paywalled => ({
    goToCommands: ref(
      paywalled?.value ? [command('goto_billing')] : sources.goToCommands
    ),
  }),
}));
vi.mock(
  'dashboard/modules/command-bar/composables/useAppearanceCommands',
  () => ({
    useAppearanceCommands: () => ({
      appearanceCommands: ref(sources.appearanceCommands),
    }),
  })
);
vi.mock('dashboard/modules/command-bar/composables/useInboxCommands', () => ({
  useInboxCommands: () => ({ inboxCommands: ref(sources.inboxCommands) }),
}));
vi.mock('dashboard/modules/command-bar/composables/useListCommands', () => ({
  useListCommands: () => ({ listCommands: ref(sources.listCommands) }),
}));
vi.mock(
  'dashboard/modules/command-bar/composables/useBulkActionCommands',
  () => ({
    useBulkActionCommands: () => ({
      bulkActionCommands: ref(sources.bulkActionCommands),
    }),
  })
);
vi.mock(
  'dashboard/modules/command-bar/composables/useConversationCommands',
  () => ({
    useConversationCommands: () => ({
      conversationCommands: ref(sources.conversationCommands),
    }),
  })
);
vi.mock('dashboard/modules/command-bar/composables/useMacroCommands', () => ({
  useMacroCommands: () => ({
    macroCommands: ref(sources.macroCommands),
    pendingAttributes,
    submitPendingAttributes: vi.fn(),
    dismissPendingAttributes: vi.fn(),
  }),
}));
vi.mock(
  'dashboard/modules/command-bar/composables/useCannedResponseCommands',
  () => ({
    useCannedResponseCommands: () => ({
      cannedResponseCommands: ref(sources.cannedResponseCommands),
    }),
  })
);
vi.mock('dashboard/modules/command-bar/composables/useAccountCommands', () => ({
  useAccountCommands: () => ({ accountCommands: ref(sources.accountCommands) }),
}));
vi.mock('dashboard/modules/command-bar/composables/useHelpCommands', () => ({
  useHelpCommands: () => ({ helpCommands: ref(sources.helpCommands) }),
}));
vi.mock(
  'dashboard/modules/command-bar/composables/useSnoozeSuggestions',
  () => ({
    useSnoozeSuggestions: () => ({
      snoozeCommands: () => [],
      searchSnoozeSuggestions: ({ page, text }) =>
        page === 'snooze_conversation' && text
          ? [command('parsed_date', { parent: page })]
          : [],
    }),
  })
);
vi.mock('dashboard/modules/command-bar/composables/useBackCommands', () => ({
  useBackCommands: () => ({ backCommands: ref(sources.backCommands) }),
}));
vi.mock('dashboard/modules/command-bar/composables/useSearchCommands', () => ({
  useSearchCommands: () => ({
    searchLoadedConversations: () => [],
    searchConversations: async () => [command('remote_conversation')],
    searchContacts: async () => [],
    searchArticles: async () => [],
    searchEverything: () => [],
  }),
}));

describe('CommandBar na Equipe (FORK ramon)', () => {
  let wrapper;
  const bar = useCommandBar();

  const ids = () => bar.visible.value.map(item => item.id);

  const mountCommandBar = async (props = {}) => {
    wrapper = mount(CommandBar, {
      props,
      global: { stubs: { ConversationResolveAttributesModal: true } },
    });
    await flushPromises();
    return wrapper;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    getters = {
      getSelectedChat: { id: 7, meta: { sender: { name: 'Sarah' } } },
      'bulkActions/getSelectedConversationIds': [],
      'accounts/isRTL': false,
      getCurrentAccountId: 1,
    };
    useRoute.mockReturnValue({ name: 'inbox_conversation' });
    useStore.mockReturnValue({ dispatch });
    useMapGetter.mockImplementation(key => ({ value: getters[key] }));
    localStorage.clear();
  });

  afterEach(() => {
    bar.close();
    wrapper?.unmount();
    vi.useRealTimers();
  });

  it('conversa da Equipe: sem atendimento, macros nem respostas prontas', async () => {
    getters['inboxes/getInbox'] = () => ({ equipe: true });
    await mountCommandBar();
    bar.open();
    expect(ids()).toContain('goto');
    ['conversation', 'snooze_conversation', 'macro', 'canned'].forEach(id =>
      expect(ids()).not.toContain(id)
    );
  });

  it('caixa comum segue com tudo', async () => {
    getters['inboxes/getInbox'] = () => ({ equipe: false });
    await mountCommandBar();
    bar.open();
    expect(ids()).toEqual(
      expect.arrayContaining(['conversation', 'macro', 'canned'])
    );
  });
});
