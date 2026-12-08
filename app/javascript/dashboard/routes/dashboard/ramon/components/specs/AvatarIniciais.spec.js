import { mount } from '@vue/test-utils';
import AvatarIniciais from '../AvatarIniciais.vue';

const montar = props => mount(AvatarIniciais, { props });

describe('AvatarIniciais', () => {
  it('pessoa: 1ª letra da primeira e da última palavra, sem partículas nem título', () => {
    expect(montar({ nome: 'Larissa Prado' }).text()).toBe('LP');
    expect(montar({ nome: 'Maria das Graças de Souza Pereira' }).text()).toBe(
      'MP'
    );
    expect(montar({ nome: 'Dr. Ramon Antonio' }).text()).toBe('RA');
  });

  it('nome em NFD (acento combinante) mantém as iniciais e o aria-label', () => {
    const nome = 'José Silva';
    const w = montar({ nome });
    expect(w.text()).toBe('JS');
    expect(w.attributes('aria-label')).toBe(nome);
  });

  it('nome de uma palavra: as duas primeiras letras', () => {
    expect(montar({ nome: 'Ana' }).text()).toBe('AN');
  });

  it('ignora emoji e mostra ? quando não há letra', () => {
    expect(montar({ nome: '🙂 João Pedro' }).text()).toBe('JP');
    ['', '   ', '+55 47 99999-0000'].forEach(nome =>
      expect(montar({ nome }).text()).toBe('?')
    );
  });

  it('pessoa é redonda e leva a cor do nome em --c', () => {
    const w = montar({ nome: 'Larissa Prado' });
    expect(w.classes()).toEqual(
      expect.arrayContaining(['rounded-full', 'ramon-avatar-iniciais'])
    );
    expect(w.element.style.getPropertyValue('--c')).toBe('#10B981');
  });

  it('IA é quadrada 25%, petróleo, com o robô e sem letras', () => {
    const w = montar({ nome: 'IA', tipo: 'ia' });
    expect(w.classes()).toEqual(
      expect.arrayContaining(['rounded-[25%]', 'bg-n-ia'])
    );
    expect(w.classes()).not.toContain('ramon-avatar-iniciais');
    expect(w.find('.i-lucide-bot').exists()).toBe(true);
    expect(w.text()).toBe('');
  });

  it('integração é quadrada 25%, rebaixada, com a 1ª letra a 42% do lado', () => {
    const w = montar({ nome: 'ADVBOX', tipo: 'integracao' });
    expect(w.text()).toBe('A');
    expect(w.classes()).toEqual(
      expect.arrayContaining(['rounded-[25%]', 'bg-n-sunken'])
    );
    const z = montar({ nome: 'ZapSign', tipo: 'integracao', tamanho: 28 });
    expect(z.text()).toBe('Z');
    expect(z.classes()).toEqual(
      expect.arrayContaining(['size-7', 'text-[12px]'])
    );
    expect(z.classes()).not.toContain('text-[11px]');
  });

  it('integração na linha de evento: cartão com contorno e letra 9 (ia.html .evento .av-int)', () => {
    const w = montar({
      nome: 'ADVBOX',
      tipo: 'integracao-evento',
      tamanho: 16,
    });
    expect(w.text()).toBe('A');
    expect(w.classes()).toEqual(
      expect.arrayContaining([
        'size-4',
        'rounded-[25%]',
        'bg-n-card',
        'ring-1',
        'ring-inset',
        'ring-n-strong',
        'text-[9px]',
      ])
    );
    expect(w.classes()).not.toContain('bg-n-sunken');
    expect(w.classes()).not.toContain('text-[6.5px]');
  });

  it('o tamanho define a caixa e a letra (padrão 40)', () => {
    expect(montar({ nome: 'Bruno Teixeira' }).classes()).toEqual(
      expect.arrayContaining(['size-10', 'text-sm'])
    );
    expect(montar({ nome: 'Bruno Teixeira', tamanho: 20 }).classes()).toEqual(
      expect.arrayContaining(['size-5', 'text-[9px]'])
    );
  });

  it('é uma imagem acessível com o nome', () => {
    const w = montar({ nome: 'Tereza Bittencourt' });
    expect(w.attributes('role')).toBe('img');
    expect(w.attributes('aria-label')).toBe('Tereza Bittencourt');
  });
});
