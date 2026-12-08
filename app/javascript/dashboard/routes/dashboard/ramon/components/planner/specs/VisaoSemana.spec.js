import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import VisaoSemana from '../VisaoSemana.vue';
import PainelLateral from '../PainelLateral.vue';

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

describe('Semana: peça, Trial Reel e Sem data', () => {
  it('peça vira capa prevista (gancho + tese) com hora e "N opções para escolher"', () => {
    const w = mount(VisaoSemana, {
      props: {
        dias: semana(
          reel({
            formato: 'carrossel',
            tese: 'Auxílio-acidente',
            peca: { id: 9, gancho: 'Voltar a trabalhar', status: 'rascunho' },
            opcoes: [{ id: 9 }, { id: 10 }, { id: 11 }],
          })
        ),
      },
    });
    const el = w.get('[data-testid="slot-cheio"]');
    const capa = el.get('[data-testid="capa-prevista"]');
    expect(capa.text()).toContain('Voltar a trabalhar');
    expect(capa.text()).toContain('Auxílio-acidente');
    expect(el.get('[data-testid="cartao-opcoes"]').text()).toContain(
      'RAMON.PLANNER.OPCOES_ESCOLHER'
    );
    expect(el.text()).toMatch(/\d\d:\d\d/);
    expect(el.text()).not.toContain('RAMON.PLANNER.STATUS.RASCUNHO');
  });

  it('sem opções, o selo é o status da peça', () => {
    const w = mount(VisaoSemana, {
      props: {
        dias: semana(
          reel({ peca: { id: 9, gancho: 'G', status: 'agendado' } })
        ),
      },
    });
    expect(w.get('[data-testid="slot-cheio"]').text()).toContain(
      'RAMON.PLANNER.STATUS.AGENDADO'
    );
  });

  it('aprovada: selo verde com ✓', () => {
    const w = mount(VisaoSemana, {
      props: {
        dias: semana(
          reel({ peca: { id: 9, gancho: 'G', status: 'aprovado' } })
        ),
      },
    });
    const selo = w.get('[data-testid="selo-aprovada"]').element.parentElement;
    expect(selo.className).toContain('bg-n-teal-9/15');
    expect(w.find('[data-testid="selo-aprovada"]').exists()).toBe(true);
  });

  it('Reel sem peça não mostra "quem grava"; Trial Reel é linha compacta sem Story', () => {
    const w = mount(VisaoSemana, {
      props: {
        dias: semana(reel({ formato: 'trial_reel', tema: 'Corte do Reel' })),
      },
    });
    const el = w.get('[data-testid="slot-vazio"]');
    expect(el.find('.i-lucide-flask-conical').exists()).toBe(true);
    expect(el.text()).toContain('Corte do Reel');
    expect(w.find('[data-testid="linha-story"]').exists()).toBe(false);
  });

  it('Sem data vazio explica o que fazer em vez de "Sem data 0"', () => {
    const vazio = mount(PainelLateral, { props: { semData: [] } });
    expect(vazio.find('[data-testid="sem-data-vazio"]').exists()).toBe(true);
    expect(vazio.text()).toContain('RAMON.PLANNER.SEM_DATA_VAZIO');
    expect(vazio.text()).not.toContain('0');
    const cheio = mount(PainelLateral, {
      props: { semData: [{ id: 1, formato: 'reel', gancho: 'G' }] },
    });
    expect(cheio.find('[data-testid="sem-data-vazio"]').exists()).toBe(false);
    expect(cheio.text()).toContain('RAMON.PLANNER.SEM_DATA 1');
  });
});
