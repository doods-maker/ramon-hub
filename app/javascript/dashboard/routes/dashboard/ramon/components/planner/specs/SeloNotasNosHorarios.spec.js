import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import VisaoMes from '../VisaoMes.vue';
import VisaoLista from '../VisaoLista.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));

const dias = [
  {
    data: '2026-12-09',
    eventos: [],
    avulsas: [],
    slots: [
      {
        id: 1,
        inicio: '2026-12-09T15:00:00Z',
        formato: 'reel',
        notas: 2,
        notas_novas: 1,
        peca: {
          id: 7,
          gancho: 'G',
          status: 'montado',
          notas: 1,
          notas_novas: 0,
        },
      },
      {
        id: 2,
        inicio: '2026-12-09T18:00:00Z',
        formato: 'carrossel',
        notas: 0,
        notas_novas: 0,
        peca: null,
      },
    ],
  },
];

describe('selo de notas nos horários', () => {
  it('Mês soma notas do roteiro e da peça e marca "nova"', () => {
    const w = mount(VisaoMes, {
      props: { dias, mesAtual: '2026-12', hoje: '2026-12-09' },
    });
    expect(w.findAll('[data-testid="cartao-notas"]')).toHaveLength(1);
    expect(w.find('[data-testid="cartao-notas"]').text()).toBe('3');
    expect(w.find('[data-testid="cartao-nota-nova"]').exists()).toBe(true);
  });

  it('Lista mostra o selo só na linha com notas', () => {
    const w = mount(VisaoLista, { props: { dias } });
    expect(w.findAll('[data-testid="cartao-notas"]')).toHaveLength(1);
    expect(w.find('[data-testid="cartao-notas"]').text()).toBe('3');
    expect(w.find('[data-testid="cartao-nota-nova"]').exists()).toBe(true);
  });
});
