import { mount, flushPromises } from '@vue/test-utils';
import BuscaDaLista from '../BuscaDaLista.vue';
import { useBuscaDaLista } from '../../../composables/useBuscaDaLista';

const push = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));

const montar = () =>
  mount(BuscaDaLista, {
    attachTo: document.body,
    global: {
      mocks: { $t: k => k },
      stubs: {
        ComposeConversation: {
          template: '<div><slot name="trigger" :is-open="false" /></div>',
        },
      },
    },
  });

describe('BuscaDaLista', () => {
  let w;
  beforeEach(async () => {
    push.mockClear();
    w = montar();
    await flushPromises();
  });
  afterEach(() => w.unmount());

  it('Enter com texto abre a busca com q', async () => {
    const input = w.find('[data-testid="lista-busca"]');
    await input.setValue('maria');
    await input.trigger('keydown.enter');
    expect(push).toHaveBeenCalledWith({
      name: 'search',
      query: { q: 'maria' },
    });
  });

  it('digitar filtra a lista já carregada (texto compartilhado com a lista), sem sair da caixa (CV-16)', async () => {
    await w.find('[data-testid="lista-busca"]').setValue('maria');
    expect(useBuscaDaLista().texto.value).toBe('maria');
    expect(push).not.toHaveBeenCalled();
    await w.find('[data-testid="lista-busca"]').setValue('');
  });

  it('Enter vazio abre a busca', async () => {
    await w.find('[data-testid="lista-busca"]').trigger('keydown.enter');
    expect(push).toHaveBeenCalledWith({ name: 'search', query: {} });
  });

  it('"/" do teclado ABNT2 (code IntlRo) foca a busca', () => {
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: '/', code: 'IntlRo', bubbles: true })
    );
    expect(document.activeElement).toBe(
      w.find('[data-testid="lista-busca"]').element
    );
  });

  it('"/" digitado dentro de outro campo não rouba o foco', () => {
    const ta = document.createElement('textarea');
    document.body.appendChild(ta);
    ta.focus();
    ta.dispatchEvent(
      new KeyboardEvent('keydown', { key: '/', code: 'Slash', bubbles: true })
    );
    expect(document.activeElement).toBe(ta);
    ta.remove();
  });

  it('"+" é o gatilho da Nova conversa', () => {
    const b = w.find('[data-testid="lista-nova-conversa"]');
    expect(b.exists()).toBe(true);
    expect(b.attributes('aria-label')).toBe('RAMON.LISTA.NOVA_CONVERSA');
  });

  it('foco dentro do campo acende o anel do kit; placeholder em slate-11', () => {
    expect(w.find('[data-testid="lista-busca-campo"]').classes()).toEqual(
      expect.arrayContaining([
        // azul 9 no claro e azul 11 no escuro, pelo token --ramon-foco
        'focus-within:ring-[rgb(var(--ramon-foco))]',
      ])
    );
    expect(w.find('[data-testid="lista-busca"]').classes()).toContain(
      'placeholder:text-n-slate-11'
    );
  });
});
