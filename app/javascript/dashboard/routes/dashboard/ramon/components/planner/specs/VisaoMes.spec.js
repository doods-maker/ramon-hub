import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import VisaoMes from '../VisaoMes.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));

const slot = (id, formato, extra) => ({
  id,
  inicio: '2027-01-04T15:00:00Z',
  formato,
  notas: 0,
  notas_novas: 0,
  peca: null,
  ...extra,
});
const peca = status => ({
  id: 9,
  gancho: 'Gancho',
  status,
  capa: null,
  story: { status: 'agendado' },
});
const montar = slots =>
  mount(VisaoMes, {
    props: {
      dias: [{ data: '2027-01-04', eventos: [], avulsas: [], slots }],
      mesAtual: '2027-01',
      hoje: '2027-01-04',
    },
  });
const ponto = el => el.get('[data-testid="ponto-status"]').classes();

describe('Mês: linha mini', () => {
  it('miniatura + título numa linha + bolinha âmbar com opções para escolher', () => {
    const w = montar([
      slot(1, 'carrossel', {
        peca: peca('rascunho'),
        opcoes: [{ id: 9 }, { id: 10 }],
      }),
    ]);
    const el = w.get('[data-testid="slot-cheio"]');
    expect(
      el.find('[data-testid="capa-prevista"][data-tamanho="mini"]').exists()
    ).toBe(true);
    expect(el.text()).toContain('Gancho');
    expect(ponto(el)).toContain('bg-n-amber-9');
    expect(el.text()).toContain('RAMON.PLANNER.OPCOES');
  });

  it('agendada = bolinha verde com o status curto', () => {
    const el = montar([slot(1, 'estatico', { peca: peca('agendado') })]).get(
      '[data-testid="slot-cheio"]'
    );
    expect(ponto(el)).toContain('bg-n-teal-9');
    expect(el.text()).toContain('RAMON.PLANNER.STATUS.AGENDADO');
  });

  it('Reel sem peça com roteiro a aprovar = bolinha roxa e o tema', () => {
    const el = montar([slot(1, 'reel', { tema: 'B94', roteiro: 'R' })]).get(
      '[data-testid="slot-vazio"]'
    );
    expect(ponto(el)).toContain('bg-n-violet-9');
    expect(el.text()).toContain('B94');
    expect(el.classes()).toContain('border-dashed');
  });

  it('Story fica fora do Mês; Trial Reel segue em linha compacta; legenda embaixo', () => {
    const w = montar([
      slot(1, 'carrossel', { peca: peca('agendado') }),
      slot(2, 'trial_reel', {}),
    ]);
    expect(w.text()).not.toContain('RAMON.PLANNER.STORY');
    expect(w.findAll('[data-testid="slot-vazio"]')).toHaveLength(1);
    expect(
      w
        .get('[data-testid="slot-vazio"]')
        .find('.i-lucide-flask-conical')
        .exists()
    ).toBe(true);
    const legenda = w.get('[data-testid="legenda-mes"]').text();
    ['OPCOES', 'ROTEIRO', 'APROVADA'].forEach(k =>
      expect(legenda).toContain(`RAMON.PLANNER.LEGENDA.${k}`)
    );
  });
});
