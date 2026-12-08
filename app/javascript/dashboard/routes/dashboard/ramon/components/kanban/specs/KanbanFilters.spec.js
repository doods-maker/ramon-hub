import { mount } from '@vue/test-utils';
import KanbanFilters from '../KanbanFilters.vue';

const stubStore = {
  getters: {
    'leadConfig/getSources': ['Meta Ads'],
    'leadConfig/getChannels': [{ key: 'meta_ads', label: 'Meta Ads' }],
    'agents/getAgents': [{ id: 3, name: 'Eduardo' }],
  },
};

const mountFilters = () =>
  mount(KanbanFilters, {
    props: {
      filters: {
        priority: null,
        agentId: null,
        source: '',
        q: '',
      },
    },
    global: {
      mocks: { $t: k => k },
      plugins: [
        {
          install: app => {
            app.config.globalProperties.$store = stubStore;
          },
        },
      ],
    },
  });

describe('KanbanFilters', () => {
  it('emite update ao escolher uma prioridade', async () => {
    const wrapper = mountFilters();
    await wrapper.find('[data-testid="filter-priority"]').setValue('high');
    expect(wrapper.emitted().update[0][0]).toEqual({ priority: 'high' });
  });

  it('alterna ganhos/perdidos entre 90 dias e todos', async () => {
    const wrapper = mountFilters();
    const select = wrapper.find('[data-testid="filter-closed-all"]');
    await select.setValue('all');
    await select.setValue('');
    expect(wrapper.emitted().update.map(([partial]) => partial)).toEqual([
      { closedAll: true },
      { closedAll: false },
    ]);
  });
});
