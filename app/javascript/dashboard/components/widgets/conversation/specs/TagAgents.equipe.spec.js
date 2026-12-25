import { flushPromises, mount } from '@vue/test-utils';
import { domPurifyConfig } from 'shared/helpers/HTMLSanitizer';
import VueDOMPurifyHTML from 'vue-dompurify-html';
import { createStore } from 'vuex';
import TagAgents from '../TagAgents.vue';

// FORK(ramon): lista do @ na caixa Equipe (participantes do chat).
const ITENS = [
  { id: 2, name: 'Ana', thumbnail: '', type: 'user' },
  { id: 0, name: 'todos', type: 'todos' },
  { id: 3, name: 'Bia', thumbnail: '', type: 'user' },
];

const montar = (searchKey = '') =>
  mount(TagAgents, {
    props: { searchKey, itens: ITENS },
    global: {
      plugins: [
        createStore({
          getters: {
            'agents/getVerifiedAgents': () => [{ id: 9, name: 'Agente' }],
            'teams/getTeams': () => [{ id: 5, name: 'Time' }],
            'accounts/isRTL': () => false,
          },
        }),
        [VueDOMPurifyHTML, domPurifyConfig],
      ],
      stubs: { teleport: true },
    },
  });

const opcoes = w => w.findAll('[role="option"]').map(o => o.text());

describe('TagAgents na Equipe', () => {
  it('mostra só quem está no chat, com "todos" primeiro', () => {
    const textos = opcoes(montar());
    expect(textos).toHaveLength(3);
    ['todos', 'Ana', 'Bia'].forEach((nome, i) =>
      expect(textos[i]).toContain(nome)
    );
  });

  it('filtra pela busca', () => {
    expect(opcoes(montar('an'))).toEqual([expect.stringContaining('Ana')]);
  });

  it('emite o item escolhido, inclusive "todos" com id 0', async () => {
    const w = montar();
    await flushPromises();
    await w.findAll('[role="option"]')[0].trigger('click');
    expect(w.emitted('selectAgent')[0][0]).toMatchObject({
      id: 0,
      name: 'todos',
      type: 'todos',
    });
  });
});
