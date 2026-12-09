import { mount, flushPromises } from '@vue/test-utils';
import ContatoLeadAberto from '../ContatoLeadAberto.vue';
import LinhaDaVidaAPI from 'dashboard/api/linhaDaVida';

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { accountId: '1' } }),
}));
vi.mock('dashboard/api/linhaDaVida', () => ({ default: { show: vi.fn() } }));

const montar = async () => {
  LinhaDaVidaAPI.show.mockResolvedValue({
    data: {
      leads: [{ id: 5, name: 'Caso aberto', stage_name: 'Negociação' }],
    },
  });
  const wrapper = mount(ContatoLeadAberto, {
    props: { contactId: 9 },
    global: {
      mocks: { $t: key => key },
      stubs: {
        RouterLink: {
          props: ['to'],
          template:
            '<span :data-to="JSON.stringify(to)"><slot :navigate="() => {}" /></span>',
        },
      },
    },
  });
  await flushPromises();
  return wrapper;
};

describe('ContatoLeadAberto', () => {
  // CL-12: de quem está no contato até a Linha da Vida da pessoa.
  it('leva à Linha da Vida da pessoa', async () => {
    const wrapper = await montar();
    const link = wrapper.find('[data-testid="contato-linha-da-vida"]');
    expect(JSON.parse(link.element.parentElement.dataset.to)).toEqual({
      name: 'ramon_linha_da_vida',
      params: { contactId: 9 },
    });
  });
});
