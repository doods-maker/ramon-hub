import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import ConfigCondicoes from '../ConfigCondicoes.vue';

const store = createStore({
  modules: {
    leadConfig: {
      namespaced: true,
      getters: { getStages: () => [{ id: 1, name: 'Novo' }] },
    },
    theses: { namespaced: true, getters: { getTheses: () => [] } },
    inboxes: { namespaced: true, getters: { getInboxes: () => [] } },
    agents: { namespaced: true, getters: { getAgents: () => [] } },
    labels: { namespaced: true, getters: { getLabels: () => [] } },
  },
});

it('sugere os 4 rótulos fixos na condição de prioridade', () => {
  const wrapper = mount(ConfigCondicoes, {
    props: {
      config: {
        condicoes: [{ campo: 'prioridade', operador: 'igual', valor: '' }],
      },
    },
    global: { plugins: [store] },
  });
  const opcoes = wrapper
    .findAll('datalist option')
    .map(o => o.element.getAttribute('value'));
  expect(opcoes).toEqual(['Urgente', 'Alta', 'Média', 'Baixa']);
});
