import { mount } from '@vue/test-utils';
import ConversationBasicFilter from '../ConversationBasicFilter.vue';

const dispatch = vi.fn();
const updateUISettings = vi.fn();
vi.mock('dashboard/composables/store.js', async () => {
  const { ref } = await import('vue');
  return {
    useStore: () => ({ dispatch }),
    useMapGetter: nome =>
      ref(nome === 'getChatStatusFilter' ? 'pending' : 'created_at_desc'),
  };
});
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({ updateUISettings }),
}));
// o useToggle do @vueuse resolve outra cópia do vue no vitest (o ref dele não re-renderiza aqui)
vi.mock('@vueuse/core', async original => {
  const { ref } = await import('vue');
  return {
    ...(await original()),
    useToggle: () => {
      const aberto = ref(false);
      const alternar = () => {
        aberto.value = !aberto.value;
      };
      return [aberto, alternar];
    },
  };
});
vi.mock('@vueuse/components', () => ({ vOnClickOutside: {} }));
vi.mock('vue-i18n', async original => ({
  ...(await original()),
  useI18n: () => ({ t: k => k }),
}));

const MENU = {
  name: 'SelectMenu',
  props: ['modelValue', 'options', 'label'],
  template: '<i />',
};

// FORK(ramon): o status mora nos chips do topo da lista; o menu do botão ordenar só ordena.
describe('ConversationBasicFilter (menu de ordenar)', () => {
  const abrir = async () => {
    const w = mount(ConversationBasicFilter, {
      props: { isOnExpandedLayout: false },
      global: {
        mocks: { $t: k => k },
        stubs: { SelectMenu: MENU, NextButton: false },
      },
    });
    await w.find('button').trigger('click');
    return w;
  };

  it('só a ordenação, sem o select de status', async () => {
    const w = await abrir();
    const menus = w.findAllComponents(MENU);
    expect(menus).toHaveLength(1);
    expect(menus[0].props('modelValue')).toBe('created_at_desc');
    expect(w.text()).not.toContain('CHAT_LIST.CHAT_SORT.STATUS');
  });

  it('trocar a ordem guarda o status atual junto', async () => {
    const w = await abrir();
    w.findComponent(MENU).vm.$emit('update:modelValue', 'unread');
    expect(dispatch).toHaveBeenCalledWith('setChatSortFilter', 'unread');
    expect(updateUISettings).toHaveBeenCalledWith({
      conversations_filter_by: { status: 'pending', order_by: 'unread' },
    });
    expect(w.emitted('changeFilter')[0]).toEqual(['unread', 'sort']);
  });
});
