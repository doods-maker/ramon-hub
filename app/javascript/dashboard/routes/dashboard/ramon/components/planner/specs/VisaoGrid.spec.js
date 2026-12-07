import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import VisaoGrid from '../VisaoGrid.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: key => key }),
}));

const dias = [
  {
    data: '2026-12-09',
    slots: [
      {
        peca: {
          id: 3,
          status: 'agendado',
          capa: 'c3.jpg',
          permalink: null,
          agendado_para: '2026-12-09T15:00:00Z',
          gancho: 'Planejada',
        },
      },
    ],
    avulsas: [],
  },
  {
    data: '2026-12-01',
    slots: [],
    avulsas: [
      {
        id: 1,
        status: 'publicado',
        capa: 'c1.jpg',
        permalink: 'https://ig.com/p/1',
        agendado_para: '2026-12-01T15:00:00Z',
        gancho: 'Publicada',
      },
    ],
  },
];

describe('VisaoGrid', () => {
  it('planejada tracejada, publicada com capa e link; clicar abre a peça', async () => {
    const w = mount(VisaoGrid, { props: { dias } });
    const [plan, pub] = w.findAll('[data-testid="grid-peca"]');
    expect(plan.classes()).toContain('border-dashed');
    expect(plan.text()).toContain('RAMON.PLANNER.GRID.PLANEJADA');
    expect(pub.find('img').attributes('src')).toBe('c1.jpg');
    const link = w.get('[data-testid="grid-link"]');
    expect(link.attributes()).toMatchObject({
      href: 'https://ig.com/p/1',
      target: '_blank',
      rel: 'noopener noreferrer',
    });
    await plan.trigger('click');
    expect(w.emitted('abrir')[0][0]).toEqual({ tipo: 'peca', id: 3 });
  });

  it('sem peças mostra o aviso', () => {
    const w = mount(VisaoGrid, { props: { dias: [] } });
    expect(w.text()).toContain('RAMON.PLANNER.GRID.VAZIO');
  });
});
