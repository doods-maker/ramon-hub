import { mount, flushPromises } from '@vue/test-utils';
import AvisoDesfazer, { oferecerDesfazer } from '../AvisoDesfazer.vue';

const montar = () =>
  mount(AvisoDesfazer, {
    global: { mocks: { $t: k => k } },
    attachTo: document.body,
  });

const aviso = w => w.find('[data-testid="aviso-desfazer"]');
const botaoDesfazer = w => w.find('[data-testid="aviso-desfazer-acao"]');

describe('AvisoDesfazer (aviso com "Desfazer" do kit)', () => {
  let w;
  beforeEach(() => {
    vi.useFakeTimers();
    w = montar();
  });
  afterEach(() => {
    w.unmount();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('mostra a frase e o "Desfazer" numa região anunciada ao leitor de tela', async () => {
    oferecerDesfazer('Skill apagada', vi.fn());
    await flushPromises();
    expect(aviso(w).text()).toContain('Skill apagada');
    expect(botaoDesfazer(w).text()).toBe('RAMON.DESFAZER.ACAO');
    const regiao = w.find('[aria-live="polite"]');
    expect(regiao.exists()).toBe(true);
    expect(regiao.element.contains(aviso(w).element)).toBe(true);
  });

  it('"Desfazer" chama a volta uma vez só e fecha o aviso', async () => {
    let terminar;
    const desfazer = vi.fn(
      () =>
        new Promise(r => {
          terminar = r;
        })
    );
    oferecerDesfazer('Feito', desfazer);
    await flushPromises();
    await botaoDesfazer(w).trigger('click');
    await botaoDesfazer(w).trigger('click');
    expect(desfazer).toHaveBeenCalledTimes(1);
    expect(botaoDesfazer(w).attributes('disabled')).toBeDefined();
    terminar();
    await flushPromises();
    expect(aviso(w).exists()).toBe(false);
  });

  it('fica até a pessoa decidir: não some com o tempo (regra 1)', async () => {
    oferecerDesfazer('Regra apagada', vi.fn());
    await flushPromises();
    vi.advanceTimersByTime(10 * 60 * 1000);
    await flushPromises();
    expect(aviso(w).exists()).toBe(true);
  });

  it('o aviso novo toma o lugar do anterior', async () => {
    oferecerDesfazer('Primeiro', vi.fn());
    await flushPromises();
    oferecerDesfazer('Segundo', vi.fn());
    await flushPromises();
    expect(aviso(w).text()).toContain('Segundo');
    expect(aviso(w).text()).not.toContain('Primeiro');
  });

  it('a volta pode oferecer outra ação no lugar (ex.: "Tentar de novo")', async () => {
    const deNovo = vi.fn();
    oferecerDesfazer('Skills apagadas', () => {
      oferecerDesfazer('1 voltou, 1 não', deNovo, { acao: 'Tentar de novo' });
    });
    await flushPromises();
    await botaoDesfazer(w).trigger('click');
    await flushPromises();
    expect(aviso(w).text()).toContain('1 voltou, 1 não');
    expect(botaoDesfazer(w).text()).toBe('Tentar de novo');
    await botaoDesfazer(w).trigger('click');
    expect(deNovo).toHaveBeenCalledTimes(1);
  });

  it('volta que falha troca a frase pelo erro, sem o botão', async () => {
    oferecerDesfazer('Skill apagada', () => Promise.reject(new Error('x')));
    await flushPromises();
    await botaoDesfazer(w).trigger('click');
    await flushPromises();
    expect(aviso(w).text()).toContain('RAMON.DESFAZER.ERRO');
    expect(botaoDesfazer(w).exists()).toBe(false);
  });

  it('o "x" fecha sem desfazer', async () => {
    const desfazer = vi.fn();
    oferecerDesfazer('Feito', desfazer);
    await flushPromises();
    const fechar = w.find('[data-testid="aviso-desfazer-fechar"]');
    expect(fechar.attributes('aria-label')).toBe('RAMON.DESFAZER.FECHAR');
    await fechar.trigger('click');
    expect(aviso(w).exists()).toBe(false);
    expect(desfazer).not.toHaveBeenCalled();
  });
});
