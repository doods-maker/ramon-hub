import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import RoteiroPassosAPI from 'dashboard/api/roteiroPassos';
import Playbooks from '../Playbooks.vue';

// O endereço manda na tela: push troca a query, como o router de verdade.
const rota = vi.hoisted(() => ({ atual: null, push: null }));
vi.mock('vue-router', async () => {
  const { reactive } = await import('vue');
  rota.atual = reactive({ query: {} });
  rota.push = vi.fn(({ query }) => {
    rota.atual.query = Object.fromEntries(
      Object.entries(query).map(([k, v]) => [k, String(v)])
    );
  });
  return { useRoute: () => rota.atual, useRouter: () => rota };
});

vi.mock('dashboard/api/roteiroPassos', () => ({
  default: {
    get: vi.fn(() =>
      Promise.resolve({
        data: {
          calculadoras: {},
          payload: [
            {
              id: 1,
              thesis_id: null,
              position: 0,
              chave: 'tem_advogado',
              titulo: 'Tem advogado',
              tipo_resposta: 'sim_nao',
              opcoes: [],
              calculadora: null,
              calculadora_campos: {},
              saidas: [],
            },
            {
              id: 2,
              thesis_id: 1,
              position: 0,
              chave: 'sequela',
              titulo: 'Sequela',
              tipo_resposta: 'texto',
              opcoes: [],
              calculadora: null,
              calculadora_campos: {},
              saidas: [],
            },
          ],
        },
      })
    ),
  },
}));

vi.mock('dashboard/api/leads', () => ({
  default: {
    zapsignTemplates: vi.fn(() =>
      Promise.resolve({
        data: [{ token: 'modelo-aa', name: 'Contrato auxílio-acidente' }],
      })
    ),
  },
}));

const theses = [
  {
    id: 1,
    name: 'Auxílio-acidente',
    active: true,
    position: 0,
    items: [
      { id: 11, section: 'abertura', title: 'A', content: 'a', position: 0 },
      { id: 12, section: 'objecao', title: 'O', content: 'o', position: 1 },
      { id: 13, section: 'abertura', title: 'B', content: 'b', position: 2 },
    ],
  },
  { id: 2, name: 'BPC/LOAS', active: false, position: 1 },
];

const buildStore = () =>
  createStore({
    modules: {
      theses: {
        namespaced: true,
        getters: {
          getTheses: () => theses,
          getThesis: () => id => theses.find(t => t.id === id),
          getUIFlags: () => ({ isFetching: false }),
        },
      },
      agents: {
        namespaced: true,
        getters: { getAgents: () => [{ id: 9, name: 'Dra. Rafaela' }] },
      },
    },
  });

const id = nome => `[data-testid="${nome}"]`;
const mountPlaybooks = (query = {}) => {
  rota.atual.query = query;
  const store = buildStore();
  store.dispatch = vi.fn().mockResolvedValue({});
  const wrapper = mount(Playbooks, {
    global: {
      plugins: [store],
      mocks: { $t: k => k },
      stubs: { RouterLink: { props: ['to'], template: '<a><slot /></a>' } },
    },
  });
  return { wrapper, store };
};

describe('Playbooks.vue', () => {
  it('a galeria mostra as teses por família; clicar abre o roteiro dela', async () => {
    const { wrapper, store } = mountPlaybooks();
    await flushPromises();
    expect(store.dispatch).toHaveBeenCalledWith('theses/get');
    const cartoes = wrapper.findAll(id('tese-cartao'));
    expect(cartoes).toHaveLength(2);
    expect(cartoes[0].text()).toContain('Auxílio-acidente');

    await cartoes[0].trigger('click');
    expect(rota.push).toHaveBeenLastCalledWith({ query: { tese: 1 } });
    const perguntas = wrapper.findAll(id('pergunta')).map(p => p.text());
    expect(perguntas).toHaveLength(2);
    expect(perguntas[0]).toContain('Tem advogado');
    expect(perguntas[1]).toContain('Sequela');

    await wrapper.find(id('teses-voltar')).trigger('click');
    expect(wrapper.findAll(id('tese-cartao'))).toHaveLength(2);
  });

  it('a busca filtra os cartões', async () => {
    const { wrapper } = mountPlaybooks();
    await flushPromises();
    await wrapper.find(id('teses-busca')).setValue('loas');
    expect(wrapper.findAll(id('tese-cartao'))).toHaveLength(1);
    await wrapper.find(id('teses-busca')).setValue('xyz');
    expect(wrapper.find(id('teses-vazio')).exists()).toBe(true);
  });

  it('?tese=&aba=roteiro (aviso da tela Como a IA atende) abre na tese e no roteiro', async () => {
    const { wrapper } = mountPlaybooks({ tese: '1', aba: 'roteiro' });
    await flushPromises();
    expect(wrapper.find(id('roteiro-da-tese')).exists()).toBe(true);
  });

  it('o "⋯" leva às FAQs filtradas pela tese (Inteligência num lugar só)', async () => {
    const { wrapper } = mountPlaybooks({ tese: '1' });
    await flushPromises();
    await wrapper.find(id('pagina-mais-acoes')).trigger('click');
    expect(wrapper.findComponent(id('tese-faqs')).props('to')).toEqual({
      name: 'captain_assistants_index',
      params: { navigationPath: 'captain_assistants_responses_index' },
      query: { tese: 1 },
    });
  });

  it('roteiro que não carregou avisa e deixa tentar de novo', async () => {
    RoteiroPassosAPI.get.mockRejectedValueOnce(new Error('500'));
    const { wrapper } = mountPlaybooks({ tese: '1' });
    await flushPromises();
    expect(wrapper.find(id('roteiro-da-tese')).exists()).toBe(false);
    await wrapper.find(id('aviso-falha-tentar')).trigger('click');
    await flushPromises();
    expect(wrapper.find(id('roteiro-da-tese')).exists()).toBe(true);
  });

  it('Nova tese cria e abre a tese criada', async () => {
    const { wrapper, store } = mountPlaybooks();
    await flushPromises();
    store.dispatch.mockResolvedValue({ id: 2 });
    await wrapper.find(id('tese-nova')).trigger('click');
    await wrapper.find(id('name-prompt-input')).setValue('Trabalhista');
    await wrapper.find(id('name-prompt-confirm')).trigger('click');
    await flushPromises();
    expect(store.dispatch).toHaveBeenCalledWith('theses/create', {
      name: 'Trabalhista',
    });
    expect(rota.push).toHaveBeenLastCalledWith({ query: { tese: 2 } });
  });

  it('salva mínimo, base e "na tabela" da tese', async () => {
    const { wrapper, store } = mountPlaybooks({ tese: '1', aba: 'dados' });
    await wrapper
      .find('[data-testid="playbooks-honorario-na-tabela"]')
      .setValue(true);
    await wrapper
      .find('[data-testid="playbooks-honorario-minimo-qtd-input"]')
      .setValue('3');
    await wrapper
      .find('[data-testid="playbooks-honorario-minimo-base"]')
      .setValue('sm');
    expect(store.dispatch).toHaveBeenLastCalledWith(
      'theses/update',
      expect.objectContaining({
        id: 1,
        honorario_minimo_qtd: 3,
        honorario_minimo_base: 'sm',
        honorario_na_tabela: true,
      })
    );
  });

  it('salva "passa pela etapa Documentos" da tese', async () => {
    const { wrapper, store } = mountPlaybooks({ tese: '1', aba: 'dados' });
    await wrapper
      .find('[data-testid="playbooks-passa-documentos"]')
      .setValue(true);
    expect(store.dispatch).toHaveBeenLastCalledWith(
      'theses/update',
      expect.objectContaining({ id: 1, passa_documentos: true })
    );
  });

  it('salva quem valida o apto e a comissão do híbrido da tese', async () => {
    const { wrapper, store } = mountPlaybooks({ tese: '1', aba: 'dados' });
    await wrapper.find('[data-testid="playbooks-validador-9"]').setValue(true);
    await wrapper
      .find('[data-testid="playbooks-comissao-apto"]')
      .setValue('25');
    expect(store.dispatch).toHaveBeenLastCalledWith(
      'theses/update',
      expect.objectContaining({ id: 1, validador_ids: [9], comissao_apto: 25 })
    );
  });

  it('desce um item dentro da seção mandando a ordem da tese inteira', async () => {
    const { wrapper, store } = mountPlaybooks({ tese: '1', aba: 'textos' });
    const rows = wrapper.findAll('[data-testid="playbooks-item-row"]');
    expect(
      rows[0].find('[data-testid="playbooks-item-move-up"]').attributes()
    ).toHaveProperty('disabled');
    await rows[0]
      .find('[data-testid="playbooks-item-move-down"]')
      .trigger('click');
    expect(store.dispatch).toHaveBeenCalledWith('theses/reorderItems', {
      thesisId: 1,
      ids: [13, 12, 11],
    });
  });
  it('tese com leads: oferece desativar em vez de excluir', async () => {
    const { wrapper, store } = mountPlaybooks({ tese: '1' });
    await flushPromises();
    store.dispatch.mockImplementation(action =>
      action === 'theses/delete'
        ? Promise.reject(
            Object.assign(new Error('422'), {
              response: { data: { leads_count: 3 } },
            })
          )
        : Promise.resolve({})
    );
    await wrapper.find(id('pagina-mais-acoes')).trigger('click');
    await wrapper.find(id('tese-excluir')).trigger('click');
    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="tese-em-uso"]').exists()).toBe(true);
    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    expect(store.dispatch).toHaveBeenCalledWith('theses/update', {
      id: 1,
      active: false,
    });
  });

  it('grava as palavras-chave ao incluir e ao tirar etiqueta (Enter e ×)', async () => {
    const { wrapper, store } = mountPlaybooks({ tese: '1', aba: 'dados' });
    await flushPromises();
    const caixa = wrapper.find('[data-testid="playbooks-palavras-chave"]');
    const incluir = async texto => {
      await caixa.find('[tabindex="0"]').trigger('click');
      const campo = caixa.find('input');
      await campo.setValue(texto);
      await campo.trigger('keydown', { key: 'Enter' });
      await flushPromises();
    };
    await incluir('acidente');
    await incluir(' sequela, b36');
    expect(store.dispatch).toHaveBeenLastCalledWith(
      'theses/update',
      expect.objectContaining({
        id: 1,
        palavras_chave: ['acidente', 'sequela', 'b36'],
      })
    );

    await caixa.findAll('.i-lucide-x')[0].trigger('click');
    await flushPromises();
    expect(store.dispatch).toHaveBeenLastCalledWith(
      'theses/update',
      expect.objectContaining({ id: 1, palavras_chave: ['sequela', 'b36'] })
    );
  });

  it('escolhe o modelo de contrato do ZapSign da tese', async () => {
    const { wrapper, store } = mountPlaybooks({ tese: '1', aba: 'dados' });
    await flushPromises();
    const campo = wrapper.find('[data-testid="playbooks-zapsign-modelo"]');
    expect(campo.text()).toContain('Contrato auxílio-acidente');

    await campo.setValue('modelo-aa');
    expect(store.dispatch).toHaveBeenLastCalledWith(
      'theses/update',
      expect.objectContaining({ id: 1, zapsign_template_id: 'modelo-aa' })
    );
  });
});
