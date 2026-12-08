import { mount } from '@vue/test-utils';
import EstadoDaLista from '../EstadoDaLista.vue';

const I18nT = {
  template: '<span data-testid="i18n"><slot name="hora" /></span>',
};
// NextButton: false = botão real (o vitest.setup troca por stub)
const montar = (props = {}) =>
  mount(EstadoDaLista, {
    props: { estado: 'vazio', frase: 'Pendentes · Minhas.', ...props },
    global: { mocks: { $t: k => k }, stubs: { I18nT, NextButton: false } },
  });
const id = (w, t) => w.find(`[data-testid="${t}"]`);

describe('EstadoDaLista', () => {
  it('carregando: 8 esqueletos de 88, aria-busy, sem spinner', () => {
    const w = montar({ estado: 'carregando' });
    const raiz = id(w, 'lista-carregando');
    expect(raiz.attributes('aria-busy')).toBe('true');
    expect(raiz.attributes('aria-label')).toBe('RAMON.LISTA.CARREGANDO');
    const linhas = raiz.element.children;
    expect(linhas).toHaveLength(8);
    [...linhas].forEach(l => expect(l.className).toContain('h-[88px]'));
    const barra = raiz.find('.animate-ramon-pulso');
    expect(barra.classes()).toContain('motion-reduce:animate-none');
    expect(w.findComponent({ name: 'Spinner' }).exists()).toBe(false);
  });

  it('vazio: ilustração, título, frase e Limpar só quando pode', async () => {
    const w = montar({ podeLimpar: true });
    const raiz = id(w, 'lista-vazia');
    const svg = raiz.find('svg');
    expect(svg.attributes('width')).toBe('120');
    expect(svg.attributes('height')).toBe('88');
    expect(raiz.text()).toContain('RAMON.LISTA.VAZIO.TITULO');
    expect(raiz.text()).toContain('Pendentes · Minhas.');
    const botao = raiz.find('button');
    expect(botao.find('.i-lucide-filter-x').exists()).toBe(true);
    expect(botao.text()).toContain('RAMON.LISTA.VAZIO.LIMPAR');
    await botao.trigger('click');
    expect(w.emitted('limpar')).toHaveLength(1);
    expect(montar({ podeLimpar: false }).find('button').exists()).toBe(false);
  });

  it('aviso: hora em mono dentro da frase e Tentar de novo', async () => {
    const w = montar({ estado: 'aviso', horaUltima: '14:06' });
    const raiz = id(w, 'lista-aviso-falha');
    expect(raiz.attributes('role')).toBe('alert');
    expect(raiz.find('.i-lucide-cloud-off').exists()).toBe(true);
    const hora = raiz.find('span.font-mono');
    expect(hora.text()).toBe('14:06');
    const botao = raiz.find('button');
    expect(botao.text()).toBe('RAMON.LISTA.ERRO.TENTAR');
    // sem o padding global do <button>: o aviso cabe em 2 linhas a 296 px
    expect(botao.classes()).toEqual(
      expect.arrayContaining(['p-0', 'hover:underline'])
    );
    await botao.trigger('click');
    expect(w.emitted('tentar')).toHaveLength(1);
  });

  it('erro sem lista: linha vermelha + Tentar de novo', async () => {
    const w = montar({ estado: 'erro' });
    const raiz = id(w, 'lista-erro');
    const linha = raiz.find('p');
    expect(linha.text()).toBe('RAMON.LISTA.ERRO.SEM_LISTA');
    expect(linha.classes()).toContain('text-[rgb(var(--ramon-perigo-texto))]');
    await raiz.find('button').trigger('click');
    expect(w.emitted('tentar')).toHaveLength(1);
  });
});
