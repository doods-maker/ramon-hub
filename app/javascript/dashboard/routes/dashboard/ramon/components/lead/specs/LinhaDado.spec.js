import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import LinhaDado from '../LinhaDado.vue';
import SecaoRecolhivel from '../SecaoRecolhivel.vue';

const MENU = '<p data-testid="pop">x</p>';
const montaComMenu = (props = {}, slots = {}) =>
  mount(LinhaDado, {
    attachTo: document.body,
    props: { rotulo: 'Time', ...props },
    slots: { menu: MENU, ...slots },
    global: { stubs: { transition: true } },
  });

describe('LinhaDado', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('linha sem menu: ícone, rótulo e valor; não é focável e não tem chevron', () => {
    const w = mount(LinhaDado, {
      props: { icone: 'i-lucide-users', rotulo: 'Time' },
      slots: { default: 'Comercial' },
    });
    expect(w.attributes('tabindex')).toBeUndefined();
    expect(w.find('[data-testid="linha-dado-seta"]').exists()).toBe(false);
    expect(w.text()).toBe('TimeComercial');
  });

  it('vazio pinta o valor de slate-10 (e tira o slate-12)', () => {
    const w = mount(LinhaDado, {
      props: { rotulo: 'Closer', vazio: true },
      slots: { default: 'Sem Closer' },
    });
    const classes = w.find('[data-testid="linha-dado-valor"]').classes();
    expect(classes).toContain('text-n-slate-10');
    expect(classes).not.toContain('text-n-slate-12');
  });

  it('com menu: Enter abre, Esc fecha e devolve o foco à linha', async () => {
    const w = montaComMenu();
    expect(w.attributes('tabindex')).toBe('0');
    expect(w.attributes('aria-haspopup')).toBe('menu');
    await w.trigger('keydown', { key: 'Enter' });
    expect(w.find('[data-testid="pop"]').exists()).toBe(true);
    expect(w.attributes('aria-expanded')).toBe('true');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(w.find('[data-testid="pop"]').exists()).toBe(false);
    expect(document.activeElement).toBe(w.element);
  });

  it('Espaço e clique também abrem; clique fora fecha', async () => {
    const w = montaComMenu();
    await w.trigger('keydown', { key: ' ' });
    expect(w.find('[data-testid="pop"]').exists()).toBe(true);
    document.body.click();
    await nextTick();
    expect(w.find('[data-testid="pop"]').exists()).toBe(false);
    await w.trigger('click');
    expect(w.attributes('aria-expanded')).toBe('true');
  });

  it('fechar() do slot fecha o popover', async () => {
    const w = montaComMenu(
      {},
      {
        menu: '<template #menu="{ fechar }"><button data-testid="ok" @click="fechar">ok</button></template>',
      }
    );
    await w.trigger('click');
    expect(w.attributes('aria-expanded')).toBe('true');
    await w.find('[data-testid="ok"]').trigger('click');
    expect(w.attributes('aria-expanded')).toBe('false');
  });

  it('clique dentro do popover não o fecha nem reabre', async () => {
    const w = montaComMenu();
    await w.trigger('click');
    await w.find('[data-testid="pop"]').trigger('click');
    expect(w.attributes('aria-expanded')).toBe('true');
  });

  it('clique num link dentro do valor (@click.stop) não abre o popover', async () => {
    const w = montaComMenu(
      {},
      { default: '<a data-testid="lnk" @click.stop>Assumir</a>' }
    );
    await w.find('[data-testid="lnk"]').trigger('click');
    expect(w.attributes('aria-expanded')).toBe('false');
  });

  it('o popover usa a pele do MENU_FLUTUANTE ancorada à direita (não passa dos 340)', async () => {
    const w = montaComMenu();
    await w.trigger('click');
    expect(w.find('[role="menu"]').classes()).toEqual(
      expect.arrayContaining(['right-1', 'w-[248px]', 'bg-n-solid-2'])
    );
    expect(w.find('[role="menu"]').classes()).not.toContain('z-20');
    expect(w.classes()).toContain('relative');
  });

  it('linha só clicável (Protocolo): hover, foco, Enter copia, sem chevron', async () => {
    const onClick = vi.fn();
    const p = mount(LinhaDado, {
      props: { rotulo: 'Protocolo' },
      attrs: { onClick },
      attachTo: document.body,
    });
    expect(p.classes()).toContain('hover:bg-n-hover');
    expect(p.classes()).not.toContain('hover:bg-n-alpha-1');
    expect(p.attributes('tabindex')).toBe('0');
    expect(p.find('[data-testid="linha-dado-seta"]').exists()).toBe(false);
    await p.trigger('keydown', { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('seta: chevron sem tornar a linha focável', () => {
    const w = mount(LinhaDado, { props: { rotulo: 'Tese', seta: true } });
    expect(w.find('[data-testid="linha-dado-seta"]').exists()).toBe(true);
    expect(w.classes()).toContain('hover:bg-n-hover');
    expect(w.attributes('tabindex')).toBeUndefined();
  });

  it('alta: linha cresce e o valor quebra', () => {
    const w = mount(LinhaDado, { props: { rotulo: 'Etiquetas', alta: true } });
    expect(w.classes()).toEqual(
      expect.arrayContaining(['h-auto', 'min-h-8', 'items-start'])
    );
    expect(w.classes()).not.toContain('h-8');
    expect(w.classes()).not.toContain('items-center');
    expect(w.find('[data-testid="linha-dado-valor"]').classes()).toEqual(
      expect.arrayContaining(['flex-wrap', 'whitespace-normal'])
    );
  });
});

describe('SecaoRecolhivel', () => {
  it('abre por padrão e o botão do título recolhe e reabre', async () => {
    const w = mount(SecaoRecolhivel, {
      attachTo: document.body,
      props: { titulo: 'Atendimento' },
      slots: { default: '<p data-testid="corpo">x</p>' },
    });
    const botao = w.find('button');
    expect(botao.attributes('aria-expanded')).toBe('true');
    expect(w.find('[data-testid="corpo"]').isVisible()).toBe(true);
    await botao.trigger('click');
    expect(botao.attributes('aria-expanded')).toBe('false');
    expect(w.find('[data-testid="corpo"]').isVisible()).toBe(false);
    await botao.trigger('click');
    expect(w.find('[data-testid="corpo"]').isVisible()).toBe(true);
  });
});
