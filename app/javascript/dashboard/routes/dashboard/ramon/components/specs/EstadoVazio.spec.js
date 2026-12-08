import { mount } from '@vue/test-utils';
import EstadoVazio from '../EstadoVazio.vue';

const montar = (props = {}, slots = {}) =>
  mount(EstadoVazio, { props: { titulo: 'Nada aqui', ...props }, slots });

describe('EstadoVazio', () => {
  it('círculo 40 com o ícone, título e texto', () => {
    const w = montar({ icone: 'i-lucide-message-square', texto: 'Explicação' });
    const circulo = w.find('.size-10.rounded-full.bg-n-sunken');
    expect(circulo.find('.i-lucide-message-square').exists()).toBe(true);
    expect(w.find('.font-semibold').text()).toBe('Nada aqui');
    expect(w.find('p.max-w-\\[240px\\]').text()).toBe('Explicação');
  });

  it('largo usa 248', () => {
    const w = montar({ texto: 'x', largo: true });
    expect(w.find('p.max-w-\\[248px\\]').exists()).toBe(true);
    expect(w.find('p.max-w-\\[240px\\]').exists()).toBe(false);
  });

  it('slot visual troca o círculo; slot padrão vem embaixo', () => {
    const w = montar(
      { icone: 'i-lucide-x', texto: 'x' },
      {
        visual: '<svg data-testid="visual" />',
        default: '<button data-testid="acao" />',
      }
    );
    expect(w.find('[data-testid="visual"]').exists()).toBe(true);
    expect(w.find('.size-10').exists()).toBe(false);
    const html = w.html();
    expect(html.indexOf('data-testid="acao"')).toBeGreaterThan(
      html.indexOf('x</p>')
    );
  });
});
