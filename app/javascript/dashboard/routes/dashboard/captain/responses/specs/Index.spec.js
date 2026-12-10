import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import Index from '../Index.vue';

const dispatch = vi.fn();
const respostas = ref([]);
const GETTERS = {
  'captainResponses/getUIFlags': ref({ fetchingList: false }),
  'captainResponses/getMeta': ref({ page: 1, totalCount: 0 }),
  'captainResponses/getRecords': respostas,
  'captainResponses/getPendingCount': ref(2),
  'theses/getTheses': ref([{ id: 4, name: 'Auxílio-acidente' }]),
};
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch }),
  useMapGetter: chave => GETTERS[chave],
}));
const rota = { params: { assistantId: '1' }, query: {} };
vi.mock('vue-router', () => ({
  useRoute: () => rota,
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));
vi.mock('dashboard/composables/useAdmin', () => ({
  useAdmin: () => ({ isAdmin: ref(true) }),
}));
// PageLayout real troca o corpo inteiro pelo emptyState quando isEmpty.
vi.mock('dashboard/components-next/captain/PageLayout.vue', () => ({
  default: {
    props: ['isEmpty'],
    // o real declara `click` (botão "Nova FAQ"); sem isso o clique de dentro subiria como o do botão
    emits: ['click'],
    template:
      '<div><slot name="search" /><div v-if="isEmpty" data-testid="vazio-da-base"><slot name="emptyState" /></div><slot v-else name="body" /></div>',
  },
}));
vi.mock('../TestarPergunta.vue', () => ({ default: { template: '<i />' } }));

const montar = async query => {
  rota.query = query;
  const w = mount(Index, {
    global: {
      stubs: {
        ResponseCard: true,
        BulkSelectBar: true,
        DeleteDialog: true,
        BulkDeleteDialog: true,
        CreateResponseDialog: true,
        Policy: true,
        Banner: {
          template: '<aside data-testid="banner-pendentes"><slot /></aside>',
        },
      },
    },
  });
  await flushPromises();
  return w;
};

describe('FAQs aprovadas', () => {
  beforeEach(() => {
    dispatch.mockClear();
    respostas.value = [];
  });

  it('base vazia de verdade (sem filtro): o vazio de "crie a primeira FAQ"', async () => {
    const w = await montar({});
    expect(w.find('[data-testid="vazio-da-base"]').exists()).toBe(true);
  });

  it('busca sem resultado: lupa, "nenhuma FAQ para essa busca" e Limpar filtros; o aviso de pendentes fica (IA-01)', async () => {
    const w = await montar({ search: 'carência', tese: '4' });
    expect(w.find('[data-testid="vazio-da-base"]').exists()).toBe(false);
    expect(w.find('[data-testid="banner-pendentes"]').exists()).toBe(true);
    const vazio = w.find('[data-testid="faq-busca-vazia"]');
    expect(vazio.find('.i-lucide-search').exists()).toBe(true);
    expect(vazio.text()).toContain('No FAQ for this search');

    dispatch.mockClear();
    await w.find('[data-testid="faq-limpar-filtros"]').trigger('click');
    expect(dispatch).toHaveBeenCalledWith('captainResponses/get', {
      page: 1,
      status: 'approved',
      assistantId: 1,
    });
    expect(w.find('[data-testid="faq-filtro-tese"]').element.value).toBe('');
  });

  // IA-23: ordenar pelas mais usadas ou ver só as que a IA nunca usou.
  it('ordenar vai na API; "nunca usadas" sem resultado é filtro (lupa), não base vazia', async () => {
    const w = await montar({ ordem: 'nunca' });
    expect(dispatch).toHaveBeenCalledWith('captainResponses/get', {
      page: 1,
      status: 'approved',
      assistantId: 1,
      ordem: 'nunca',
    });
    expect(w.find('[data-testid="faq-busca-vazia"]').exists()).toBe(true);

    await w.find('[data-testid="faq-ordem"]').setValue('usadas');
    expect(dispatch).toHaveBeenLastCalledWith('captainResponses/get', {
      page: 1,
      status: 'approved',
      assistantId: 1,
      ordem: 'usadas',
    });
  });
});
