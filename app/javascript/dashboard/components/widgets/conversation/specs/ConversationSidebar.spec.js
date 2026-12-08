import { shallowMount } from '@vue/test-utils';
import { createStore } from 'vuex';
import ConversationSidebar from '../ConversationSidebar.vue';
import { FADE_ENTRADA } from 'dashboard/routes/dashboard/ramon/helpers/ui';

const build = () =>
  createStore({
    state: { currentUser: { ui_settings: { is_contact_sidebar_open: true } } },
    getters: {
      getUISettings: state => state.currentUser.ui_settings,
    },
  });

const mountSidebar = (id = 42) =>
  shallowMount(ConversationSidebar, {
    props: { currentChat: { id, inbox_id: 1 } },
    global: {
      plugins: [build()],
      mocks: { $t: k => k },
      stubs: { ContactPanel: true, LeadConversationPanel: true },
    },
  });

describe('ConversationSidebar', () => {
  it('renders LeadConversationPanel instead of ContactPanel by default', () => {
    const wrapper = mountSidebar();
    expect(
      wrapper.findComponent({ name: 'LeadConversationPanel' }).exists()
    ).toBe(true);
    expect(wrapper.findComponent({ name: 'ContactPanel' }).exists()).toBe(
      false
    );
  });

  it('falls back to ContactPanel after discard', async () => {
    const wrapper = mountSidebar();
    wrapper
      .findComponent({ name: 'LeadConversationPanel' })
      .vm.$emit('discarded');
    await wrapper.vm.$nextTick();
    expect(wrapper.findComponent({ name: 'ContactPanel' }).exists()).toBe(true);
    expect(
      wrapper.findComponent({ name: 'LeadConversationPanel' }).exists()
    ).toBe(false);
  });

  it.each([
    ['com lead', false],
    ['sem lead (descartado)', true],
  ])('painel com 340 fixo %s', async (_, descartar) => {
    // id próprio: o descarte é estado de módulo e vaza entre testes
    const w = mountSidebar(descartar ? 77 : 78);
    if (descartar) {
      w.findComponent({ name: 'LeadConversationPanel' }).vm.$emit('discarded');
      await w.vm.$nextTick();
    }
    expect(w.classes()).toEqual(
      expect.arrayContaining(['md:w-[340px]', 'md:min-w-[340px]'])
    );
    expect(w.html()).not.toMatch(/420px|480px|320px|360px/);
  });

  it('abre com fade curto, sem deslizar', () => {
    expect(mountSidebar().classes()).toContain(FADE_ENTRADA);
  });
});
