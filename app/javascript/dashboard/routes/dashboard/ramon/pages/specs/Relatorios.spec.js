import { mount, flushPromises } from '@vue/test-utils';
import Relatorios from '../Relatorios.vue';
import RamonRelatoriosAPI from 'dashboard/api/ramonRelatorios';

const t = key => key;
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t }) }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }));

vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: vi.fn() }),
}));

vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params) => ({ name, params }),
  }),
}));

vi.mock('dashboard/api/ramonRelatorios', () => ({
  default: { embed: vi.fn() },
}));

const mountPage = () =>
  mount(Relatorios, {
    global: { mocks: { $t: t } },
  });

describe('Relatorios', () => {
  it('mostra aviso quando nao configurado', async () => {
    RamonRelatoriosAPI.embed.mockResolvedValue({ data: { configured: false } });
    const wrapper = mountPage();
    await flushPromises();
    expect(wrapper.text()).toContain('RAMON.RELATORIOS.NOT_CONFIGURED');
    expect(wrapper.find('iframe').exists()).toBe(false);
  });

  it('renderiza o iframe quando configurado', async () => {
    RamonRelatoriosAPI.embed.mockResolvedValue({
      data: {
        configured: true,
        url: 'https://bi.test/embed/dashboard/tok#bordered=false&titled=false',
      },
    });
    const wrapper = mountPage();
    await flushPromises();
    // tema claro: o Metabase fica no claro dele (branco), sem theme no hash
    expect(wrapper.find('iframe').attributes('src')).toBe(
      'https://bi.test/embed/dashboard/tok#bordered=false&titled=false'
    );
  });

  describe('RS-32: o relatório segue o tema do hub', () => {
    afterEach(() => document.body.classList.remove('dark'));
    const embed = () =>
      RamonRelatoriosAPI.embed.mockResolvedValue({
        data: {
          configured: true,
          url: 'https://bi.test/embed/dashboard/tok#bordered=false&titled=false',
        },
      });

    it('no escuro, o embed pede theme=night', async () => {
      document.body.classList.add('dark');
      embed();
      const wrapper = mountPage();
      await flushPromises();
      expect(wrapper.find('iframe').attributes('src')).toBe(
        'https://bi.test/embed/dashboard/tok#bordered=false&titled=false&theme=night'
      );
    });

    it('trocar o tema com a tela aberta troca o embed', async () => {
      embed();
      const wrapper = mountPage();
      await flushPromises();
      const antes = wrapper.find('iframe').element;
      document.body.classList.add('dark');
      await flushPromises();
      expect(wrapper.find('iframe').attributes('src')).toContain(
        '&theme=night'
      );
      // trocar só o #hash não recarrega o iframe: ele é montado de novo
      expect(wrapper.find('iframe').element).not.toBe(antes);
      document.body.classList.remove('dark');
      await flushPromises();
      expect(wrapper.find('iframe').attributes('src')).not.toContain('theme');
    });
  });

  it('troca de painel quando a rota reaproveita a tela (Tráfego ↔ Relatórios pelo Ctrl+K)', async () => {
    RamonRelatoriosAPI.embed.mockReset();
    RamonRelatoriosAPI.embed.mockImplementation(async painel => ({
      data: { configured: true, url: `https://bi.test/${painel || 'geral'}` },
    }));
    const wrapper = mountPage();
    await flushPromises();
    await wrapper.setProps({ painel: 'marketing' });
    await flushPromises();
    expect(RamonRelatoriosAPI.embed).toHaveBeenLastCalledWith('marketing');
    expect(wrapper.find('iframe').attributes('src')).toBe(
      'https://bi.test/marketing'
    );
  });

  it('resposta velha não sobrescreve o painel novo', async () => {
    RamonRelatoriosAPI.embed.mockReset();
    let soltarVelha;
    RamonRelatoriosAPI.embed
      .mockImplementationOnce(
        () =>
          new Promise(resolve => {
            soltarVelha = () =>
              resolve({
                data: { configured: true, url: 'https://bi.test/geral' },
              });
          })
      )
      .mockResolvedValueOnce({
        data: { configured: true, url: 'https://bi.test/marketing' },
      });
    const wrapper = mountPage();
    await wrapper.setProps({ painel: 'marketing' });
    await flushPromises();
    soltarVelha();
    await flushPromises();
    expect(wrapper.find('iframe').attributes('src')).toBe(
      'https://bi.test/marketing'
    );
  });

  it('mostra erro com retry quando a API falha', async () => {
    RamonRelatoriosAPI.embed.mockRejectedValue(new Error('boom'));
    const wrapper = mountPage();
    await flushPromises();
    expect(wrapper.text()).toContain('RAMON.RELATORIOS.LOAD_ERROR');
    // RS-31 (7.2): o aviso de falha do kit, com "Tentar de novo"
    expect(wrapper.find('[data-testid="aviso-falha-tentar"]').exists()).toBe(
      true
    );
  });

  it('carregando: esqueleto no lugar do painel, não um espaço vazio (RS-31)', async () => {
    RamonRelatoriosAPI.embed.mockReturnValue(new Promise(() => {}));
    const wrapper = mountPage();
    await flushPromises();
    expect(wrapper.find('[data-testid="relatorios-carregando"]').exists()).toBe(
      true
    );
  });

  it('renova o link 5 min antes de vencer e tenta de novo uma vez se o iframe falhar', async () => {
    vi.useFakeTimers();
    RamonRelatoriosAPI.embed.mockReset();
    const resposta = () => ({
      data: {
        configured: true,
        url: 'https://bi.test/embed/dashboard/tok',
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      },
    });
    RamonRelatoriosAPI.embed.mockImplementation(async () => resposta());
    const wrapper = mountPage();
    await flushPromises();
    expect(RamonRelatoriosAPI.embed).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(4 * 60 * 1000);
    expect(RamonRelatoriosAPI.embed).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(60 * 1000);
    expect(RamonRelatoriosAPI.embed).toHaveBeenCalledTimes(2);

    await wrapper.find('iframe').trigger('error');
    await wrapper.find('iframe').trigger('error');
    await flushPromises();
    expect(RamonRelatoriosAPI.embed).toHaveBeenCalledTimes(3);
    wrapper.unmount();
    vi.useRealTimers();
  });
});
