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

  it('Limpar avisa o board (limpar) em vez de decidir sozinho', async () => {
    const wrapper = mountFilters();
    await wrapper.setProps({
      filters: { priority: 'high', agentId: null, source: '', q: '' },
    });
    await wrapper.find('[data-testid="filter-clear"]').trigger('click');
    expect(wrapper.emitted().limpar).toHaveLength(1);
    expect(wrapper.emitted().update).toBeUndefined();
  });

  it('FU-20: cada seletor tem nome fixo (não só a 1ª opção, que some ao escolher)', () => {
    const w = mountFilters();
    const nomes = {
      'filter-priority': 'RAMON.FUNIL.FILTERS.PRIORITY',
      'filter-agent': 'RAMON.FUNIL.FILTERS.AGENT',
      'filter-source': 'RAMON.FUNIL.FILTERS.SOURCE',
      'filter-channel': 'RAMON.FUNIL.FILTERS.CHANNEL',
      'filter-stage': 'RAMON.FUNIL.FILTERS.STAGE',
      'filter-closed-all': 'RAMON.FUNIL.FILTERS.CLOSED_ROTULO',
    };
    Object.entries(nomes).forEach(([id, nome]) =>
      expect(w.find(`[data-testid="${id}"]`).attributes('aria-label')).toBe(
        nome
      )
    );
  });
});
