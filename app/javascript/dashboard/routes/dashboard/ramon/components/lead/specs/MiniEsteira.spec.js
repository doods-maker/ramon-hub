import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import ramon from 'dashboard/i18n/locale/pt_BR/ramon.json';
import MiniEsteira from '../MiniEsteira.vue';

const i18n = createI18n({
  legacy: false,
  locale: 'pt_BR',
  messages: { pt_BR: ramon },
});

const D2 = [
  { id: 1, position: 1, color: '#737373' },
  { id: 2, position: 2, color: '#0EA5E9' },
  { id: 3, position: 3, color: '#F59E0B' },
  { id: 4, position: 4, color: '#8B5CF6' },
  { id: 5, position: 5, color: '#F97316' },
  { id: 6, position: 6, is_won: true, color: '#14B8A6' },
  { id: 7, position: 7, is_won: true, color: '#D946EF' },
  { id: 9, position: 9, is_lost: true, color: '#E5484D' },
];
const montar = currentId =>
  mount(MiniEsteira, {
    props: { stages: D2, currentId },
    global: { plugins: [i18n] },
  });

describe('MiniEsteira', () => {
  it('desenha total segmentos e pinta os feitos com a cor da etapa atual', () => {
    const w = montar(2);
    const barras = w.findAll('[data-testid="mini-esteira-barra"]');
    expect(barras).toHaveLength(6);
    expect(barras[1].attributes('style')).toContain(
      'background-color: rgb(14, 165, 233)'
    );
    expect(barras[2].attributes('style') ?? '').not.toContain(
      'background-color'
    );
    expect(barras[2].classes()).toContain('bg-n-sunken');
  });

  it('tem rótulo acessível "Etapa 3 de 6"', () => {
    const w = montar(3);
    const raiz = w.get('[data-testid="mini-esteira"]');
    expect(raiz.attributes('role')).toBe('img');
    expect(raiz.attributes('aria-label')).toBe('Etapa 3 de 6');
    expect(raiz.classes()).toContain('ramon-prog');
  });

  it('em perda ou etapa desconhecida não lê "Etapa 0 de N"', () => {
    [9, 99].forEach(id => {
      const raiz = montar(id).get('[data-testid="mini-esteira"]');
      expect(raiz.attributes('aria-label')).toBeUndefined();
      expect(raiz.attributes('role')).toBeUndefined();
      expect(raiz.attributes('aria-hidden')).toBe('true');
    });
  });
});
