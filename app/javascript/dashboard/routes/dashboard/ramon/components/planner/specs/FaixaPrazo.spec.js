import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import FaixaPrazo from '../FaixaPrazo.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key, args) => (args ? `${key}:${JSON.stringify(args)}` : key),
  }),
}));

// qui 07/01/2027 09h (SP)
const agora = '2027-01-07T12:00:00Z';
const carrossel = (id, inicio) => ({ id, inicio, formato: 'carrossel' });

describe('FaixaPrazo', () => {
  it('sem nada perto de vencer, some', () => {
    const w = mount(FaixaPrazo, { props: { dias: [], agora } });
    expect(w.find('[data-testid="faixa-prazo"]').exists()).toBe(false);
  });

  it('lista os horários com dia, hora e prazo; clicar abre o horário', async () => {
    const dias = [
      {
        data: '2027-01-11',
        slots: [
          carrossel(1, '2027-01-11T15:00:00Z'),
          { id: 2, inicio: '2027-01-13T15:00:00Z', formato: 'reel' },
          carrossel(3, '2027-01-08T15:00:00Z'),
        ],
      },
    ];
    const w = mount(FaixaPrazo, { props: { dias, agora } });
    const itens = w.findAll('[data-testid="faixa-prazo-item"]');
    expect(itens.map(i => i.text())).toEqual([
      'RAMON.PLANNER.PRAZO.OPCAO_ATRASADO:{"dia":"sex 08/01","hora":"12h","prazo":"qua 06/01"}',
      'RAMON.PLANNER.PRAZO.OPCAO:{"dia":"seg 11/01","hora":"12h","prazo":"qui 07/01"}',
      'RAMON.PLANNER.PRAZO.ROTEIRO:{"dia":"qua 13/01","hora":"12h","prazo":"sex 08/01"}',
    ]);
    await itens[1].trigger('click');
    expect(w.emitted('abrir')[0][0]).toEqual({ tipo: 'slot', id: 1 });
  });

  it('mostra até 5 e resume o resto em +N', () => {
    const slots = Array.from({ length: 7 }, (_, i) =>
      carrossel(i + 1, `2027-01-08T1${i}:00:00Z`)
    );
    const w = mount(FaixaPrazo, {
      props: { dias: [{ data: '2027-01-08', slots }], agora },
    });
    expect(w.findAll('[data-testid="faixa-prazo-item"]')).toHaveLength(5);
    expect(w.get('[data-testid="faixa-prazo-resto"]').text()).toBe(
      'RAMON.PLANNER.PRAZO.MAIS:{"n":2}'
    );
  });
});
