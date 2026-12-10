import { mount, flushPromises } from '@vue/test-utils';
import LinhaDaVida from '../LinhaDaVida.vue';
import LinhaDaVidaAPI from 'dashboard/api/linhaDaVida';
import ContactAPI from 'dashboard/api/contacts';

const route = { params: { accountId: '1' } };
vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: key => key }),
}));
vi.mock('dashboard/api/linhaDaVida', () => ({ default: { show: vi.fn() } }));
vi.mock('dashboard/api/contacts', () => ({ default: { search: vi.fn() } }));

const montar = async () => {
  const wrapper = mount(LinhaDaVida, {
    global: { mocks: { $t: key => key }, stubs: { RouterLink: true } },
  });
  await flushPromises();
  return wrapper;
};

describe('LinhaDaVida.vue', () => {
  afterEach(() => {
    route.params = { accountId: '1' };
    vi.useRealTimers();
  });

  it('busca com erro mostra o erro com tentar de novo, não "ninguém encontrado"', async () => {
    vi.useFakeTimers();
    ContactAPI.search.mockRejectedValueOnce(new Error('rede'));
    const wrapper = await montar();

    await wrapper.find('[data-testid="pessoa-search"]').setValue('João');
    vi.advanceTimersByTime(300);
    await flushPromises();

    expect(
      wrapper.find('[data-testid="pessoa-search-error"]').attributes('role')
    ).toBe('alert');
    expect(wrapper.text()).not.toContain('RAMON.LINHA_DA_VIDA.SEARCH_EMPTY');

    ContactAPI.search.mockResolvedValueOnce({
      data: { payload: [{ id: 9, name: 'João' }] },
    });
    await wrapper
      .find(
        '[data-testid="pessoa-search-error"] [data-testid="aviso-falha-tentar"]'
      )
      .trigger('click');
    await flushPromises();
    expect(wrapper.findAll('[data-testid="pessoa-result"]')).toHaveLength(1);
  });

  it('falha ao abrir a linha da vida: aviso do kit com tentar de novo', async () => {
    route.params = { accountId: '1', contactId: '9' };
    LinhaDaVidaAPI.show.mockRejectedValueOnce(new Error('rede'));
    const wrapper = await montar();

    const aviso = wrapper.find('[data-testid="lifeline-error"]');
    expect(aviso.attributes('role')).toBe('alert');
    expect(aviso.text()).toContain('RAMON.LINHA_DA_VIDA.ERROR');
    // título de reserva (7.1): a página não fica sem título
    expect(wrapper.find('h1').text()).toBe('RAMON.LINHA_DA_VIDA.TITLE');

    LinhaDaVidaAPI.show.mockResolvedValueOnce({
      data: { contact: { id: 9, name: 'João' }, marcos: [], leads: [] },
    });
    await aviso.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="lifeline-error"]').exists()).toBe(false);
  });

  it('caso fechado com prescrição correndo mostra o chip do painel', async () => {
    route.params = { accountId: '1', contactId: '9' };
    LinhaDaVidaAPI.show.mockResolvedValue({
      data: {
        contact: { id: 9, name: 'João' },
        marcos: [],
        leads: [
          {
            id: 5,
            name: 'João — perdido',
            is_lost: true,
            lost_at: '2022-10-06',
            prescription: { lost_installments: 4 },
            benefit_monthly_value: null,
          },
        ],
      },
    });
    const wrapper = await montar();

    expect(
      wrapper
        .find(
          '[data-testid="lifeline-past"] [data-testid="lifeline-prescricao"]'
        )
        .text()
    ).toBe('RAMON.KANBAN.CARD.PRESCRIPTION_LOST');
  });

  // CL-12: as telas da pessoa apontam umas para as outras.
  describe('caminhos da pessoa (CL-12)', () => {
    const montarComLinks = async () => {
      route.params = { accountId: '1', contactId: '9' };
      LinhaDaVidaAPI.show.mockResolvedValue({
        data: {
          contact: { id: 9, name: 'João' },
          marcos: [],
          leads: [
            { id: 5, name: 'João — aberto', is_won: false, is_lost: false },
          ],
        },
      });
      const wrapper = mount(LinhaDaVida, {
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
    const destino = (wrapper, testid) =>
      JSON.parse(
        wrapper.find(`[data-testid="${testid}"]`).element.parentElement.dataset
          .to
      );

    it('sem nascimento, o aviso leva a editar o contato', async () => {
      const wrapper = await montarComLinks();
      expect(destino(wrapper, 'lifeline-editar-contato')).toEqual({
        name: 'contacts_edit',
        params: { contactId: 9 },
      });
    });

    it('cada caso aberto leva aos Cálculos dele', async () => {
      const wrapper = await montarComLinks();
      expect(destino(wrapper, 'lifeline-calculos-link')).toEqual({
        name: 'ramon_calculos_lead',
        params: { leadId: 5 },
      });
    });
  });
});

it('CL-19: a busca tem nome (a lupa não é rótulo)', async () => {
  const wrapper = await montar();
  expect(
    wrapper.find('[data-testid="pessoa-search"]').attributes('aria-label')
  ).toBe('RAMON.LINHA_DA_VIDA.SEARCH_PLACEHOLDER');
});
