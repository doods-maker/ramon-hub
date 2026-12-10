import { mount } from '@vue/test-utils';
import EsqueletoLinhas from '../EsqueletoLinhas.vue';

// Esqueleto de lista do kit (7.2): n linhas com a forma de uma linha de lista.
describe('EsqueletoLinhas', () => {
  it('desenha n linhas, cada uma com título e apoio, e se anuncia ocupado', () => {
    const w = mount(EsqueletoLinhas, { props: { n: 4 } });
    expect(w.attributes('aria-busy')).toBe('true');
    const linhas = w.findAll('[data-testid="esqueleto-linha"]');
    expect(linhas).toHaveLength(4);
    expect(linhas[0].findAll('.animate-ramon-pulso')).toHaveLength(2);
    // respeita quem pediu menos movimento
    expect(linhas[0].find('.animate-ramon-pulso').classes()).toContain(
      'motion-reduce:animate-none'
    );
  });

  it('avatar à esquerda e ação à direita quando a lista tem', () => {
    const w = mount(EsqueletoLinhas, {
      props: { n: 1, avatar: true, acao: true },
    });
    const linha = w.find('[data-testid="esqueleto-linha"]');
    expect(linha.findAll('.animate-ramon-pulso')).toHaveLength(4);
    const barras = linha.findAll('.animate-ramon-pulso');
    expect(barras[0].classes()).toContain('!rounded-full'); // avatar redondo, à esquerda
  });

  it('sem apoio: uma barra por linha', () => {
    const w = mount(EsqueletoLinhas, { props: { n: 2, apoio: false } });
    expect(
      w.find('[data-testid="esqueleto-linha"]').findAll('.animate-ramon-pulso')
    ).toHaveLength(1);
  });
});
