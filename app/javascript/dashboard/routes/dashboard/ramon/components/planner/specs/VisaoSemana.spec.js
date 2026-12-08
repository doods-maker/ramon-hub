import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import VisaoSemana from '../VisaoSemana.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));

const semana = slot => [
  { data: '2027-01-11', eventos: [], avulsas: [], slots: [slot] },
];
const reel = extra => ({
  id: 1,
  inicio: '2027-01-11T15:00:00Z',
  formato: 'reel',
  notas: 0,
  notas_novas: 0,
  peca: null,
  ...extra,
});

describe('Semana: horário sem peça', () => {
  it('com tema e roteiro, mostra hora + tema + selo, sem "vazio" nem dica de arrastar', () => {
    const w = mount(VisaoSemana, {
      props: {
        dias: semana(reel({ tema: 'Regras de transição', roteiro: 'R' })),
      },
    });
    const txt = w.find('[data-testid="slot-vazio"]').text();
    expect(txt).not.toContain('RAMON.PLANNER.VAZIO_HORA');
    expect(txt).not.toContain('RAMON.PLANNER.SEMANA.BURACO');
    expect(txt).toContain('Regras de transição');
    expect(txt).toMatch(/\d\d:\d\d/);
  });

  it('sem tema nem roteiro, segue "vazio · hora" com a dica de arrastar', () => {
    const w = mount(VisaoSemana, {
      props: { dias: semana(reel({ tema: 'Pauta livre' })) },
    });
    const txt = w.find('[data-testid="slot-vazio"]').text();
    expect(txt).toContain('RAMON.PLANNER.VAZIO_HORA');
    expect(txt).toContain('RAMON.PLANNER.SEMANA.BURACO');
  });
});
