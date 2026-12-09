import { mount, flushPromises } from '@vue/test-utils';
import TvLink from '../TvLink.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k) }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));
vi.mock('shared/helpers/clipboard', () => ({ copyTextToClipboard: vi.fn() }));
const api = vi.hoisted(() => ({
  get: vi.fn(),
  gerar: vi.fn(),
  revogar: vi.fn(() => Promise.resolve({})),
}));
vi.mock('dashboard/api/ramonTvLink', () => ({ default: api }));

const montar = async () => {
  const wrapper = mount(TvLink, {
    global: {
      stubs: { RamonPageHeader: true, RouterLink: true, AvisoFalha: true },
    },
  });
  await flushPromises();
  return wrapper;
};

describe('TvLink.vue (link só de leitura da TV, RS-22)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sem link: gera e mostra o link uma vez', async () => {
    api.get.mockResolvedValue({ data: { desde: null } });
    api.gerar.mockResolvedValue({
      data: {
        url: 'https://hub.test/app/tv#t=abc',
        desde: '2026-12-09T10:00:00Z',
      },
    });
    const wrapper = await montar();
    expect(wrapper.find('[data-testid="tv-link-estado"]').text()).toContain(
      'RAMON.TV_LINK.SEM_LINK'
    );
    expect(wrapper.find('[data-testid="tv-link-revogar"]').exists()).toBe(
      false
    );

    await wrapper.find('[data-testid="tv-link-gerar"]').trigger('click');
    await flushPromises();
    expect(api.gerar).toHaveBeenCalled();
    expect(wrapper.find('[data-testid="tv-link-url"]').element.value).toBe(
      'https://hub.test/app/tv#t=abc'
    );
  });

  it('com link: gerar outro e revogar pedem confirmação', async () => {
    api.get.mockResolvedValue({ data: { desde: '2026-12-01T10:00:00Z' } });
    const wrapper = await montar();

    await wrapper.find('[data-testid="tv-link-gerar"]').trigger('click');
    expect(api.gerar).not.toHaveBeenCalled();
    expect(wrapper.findComponent({ name: 'ConfirmModal' }).exists()).toBe(true);
    wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('cancel');
    await flushPromises();

    await wrapper.find('[data-testid="tv-link-revogar"]').trigger('click');
    wrapper.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm');
    await flushPromises();
    expect(api.revogar).toHaveBeenCalled();
    expect(wrapper.find('[data-testid="tv-link-estado"]').text()).toContain(
      'RAMON.TV_LINK.SEM_LINK'
    );
  });
});
