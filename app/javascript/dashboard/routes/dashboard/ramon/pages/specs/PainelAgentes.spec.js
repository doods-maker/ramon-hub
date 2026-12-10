import { mount, flushPromises } from '@vue/test-utils';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/api/ramonPainelAgentes', () => ({
  default: { get: vi.fn() },
}));
vi.mock('../../composables/usePonteAprovacoes', () => ({
  usePonteAprovacoes: vi.fn(),
}));

// O pedido é único por carga da página: cada caso precisa de um módulo novo.
let soltar;
const montar = async (url, { falha = false, pendente = false } = {}) => {
  vi.resetModules();
  const { default: API } = await import('dashboard/api/ramonPainelAgentes');
  API.get.mockReset();
  if (falha) API.get.mockRejectedValueOnce(new Error('rede'));
  API.get.mockResolvedValue({ data: { url } });
  if (pendente)
    API.get.mockReturnValueOnce(
      new Promise(r => {
        soltar = () => r({ data: { url } });
      })
    );
  const { usePonteAprovacoes } = await import(
    '../../composables/usePonteAprovacoes'
  );
  const { default: PainelAgentes } = await import('../PainelAgentes.vue');
  const tela = mount(PainelAgentes);
  await flushPromises();
  return { tela, API, ponte: usePonteAprovacoes.mock.calls[0] };
};

describe('PainelAgentes', () => {
  it('mostra o painel no endereço que o hub entregou', async () => {
    const { tela } = await montar('https://painel.example.com:8443/');
    expect(tela.find('iframe').attributes('src')).toBe(
      'https://painel.example.com:8443/'
    );
  });

  it('celular (7.9): moldura enxuta, o painel ganha a largura da tela', async () => {
    const { tela } = await montar('https://painel.example.com/');
    // PaginaIntranet largura="quadro" (7.1): sem margem na moldura, o painel vai de borda a borda
    expect(tela.classes()).not.toContain('p-4');
    expect(tela.find('iframe').classes()).not.toContain('rounded-xl');
  });

  it('a ponte das aprovações fala com o iframe do painel, no endereço dele', async () => {
    const { tela, ponte } = await montar('https://painel.example.com:8443/');
    const [iframe, url] = ponte;
    expect(iframe.value).toBe(tela.find('iframe').element);
    expect(url.value).toBe('https://painel.example.com:8443/');
  });

  it('sem endereço, avisa que não há acesso e não abre nada', async () => {
    const { tela } = await montar(null);
    expect(tela.find('iframe').exists()).toBe(false);
    expect(tela.text()).toContain('RAMON.AGENTES.SEM_ACESSO');
  });

  it('enquanto pergunta ao hub: esqueleto do tamanho do painel, sem "sem acesso" (HJ-07)', async () => {
    const { tela } = await montar('https://painel.example.com/', {
      pendente: true,
    });
    expect(tela.find('[data-testid="agentes-carregando"]').exists()).toBe(true);
    expect(tela.text()).not.toContain('RAMON.AGENTES.SEM_ACESSO');
    soltar();
    await flushPromises();
    expect(tela.find('[data-testid="agentes-carregando"]').exists()).toBe(
      false
    );
  });

  it('falha de rede não vira "sem acesso": avisa e "Tentar de novo" abre o painel (HJ-07)', async () => {
    const { tela, API } = await montar('https://painel.example.com/', {
      falha: true,
    });
    expect(tela.text()).not.toContain('RAMON.AGENTES.SEM_ACESSO');
    expect(tela.find('iframe').exists()).toBe(false);
    const aviso = tela.find('[data-testid="aviso-falha"]');
    expect(aviso.text()).toContain('RAMON.AGENTES.ERRO_CARGA');

    await tela.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(API.get).toHaveBeenCalledTimes(2);
    expect(tela.find('iframe').attributes('src')).toBe(
      'https://painel.example.com/'
    );
  });

  it('depois de uma falha, o próximo a montar (menu, abas) pergunta de novo', async () => {
    const { API } = await montar('https://painel.example.com/', {
      falha: true,
    });
    const { usePainelAgentes } = await import(
      '../../composables/usePainelAgentes'
    );
    const { url } = usePainelAgentes();
    await flushPromises();
    expect(API.get).toHaveBeenCalledTimes(2);
    expect(url.value).toBe('https://painel.example.com/');
  });
});
