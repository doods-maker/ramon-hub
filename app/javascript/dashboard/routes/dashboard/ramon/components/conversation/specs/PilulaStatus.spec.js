import { mount } from '@vue/test-utils';
import PilulaStatus from '../PilulaStatus.vue';
import ramon from 'dashboard/i18n/locale/pt_BR/ramon.json';

// t de verdade (pt_BR), com {param}.
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (k, p = {}) =>
      k
        .split('.')
        .reduce((o, c) => o?.[c], { RAMON: ramon.RAMON })
        ?.replace(/\{(\w+)\}/g, (_, n) => p[n]) ?? k,
  }),
}));

const montar = props => mount(PilulaStatus, { props });
const icone = w => w.find('[data-testid="pilula-status-icone"]');

describe('PilulaStatus', () => {
  it('Pendente no comercial é neutra: relógio e texto em slate-11, sem âmbar', () => {
    const w = montar({ status: 'pending' });
    expect(w.text()).toBe('Pendente');
    expect(icone(w).classes()).toContain('i-lucide-clock');
    expect(icone(w).classes()).toContain('text-n-slate-11');
    expect(w.html()).not.toContain('atencao');
  });

  it('Pendente no escritório: "Pendente · Conferir andamento" com o relógio âmbar', () => {
    const w = montar({ status: 'pending', escritorio: true });
    expect(w.text()).toBe('Pendente · Conferir andamento');
    expect(icone(w).classes().join(' ')).toContain('--ramon-atencao-texto');
  });

  it('escritório com semMotivo: só "Pendente"', () => {
    const w = montar({ status: 'pending', escritorio: true, semMotivo: true });
    expect(w.text()).toBe('Pendente');
  });

  it('Aberta com circle-dot azul (text-n-blue-11); Resolvida com circle-check no verde de sucesso', () => {
    const a = montar({ status: 'open' });
    expect(a.text()).toBe('Aberta');
    expect(icone(a).classes()).toEqual(
      expect.arrayContaining(['i-lucide-circle-dot', 'text-n-blue-11'])
    );
    const r = montar({ status: 'resolved' });
    expect(r.text()).toBe('Resolvida');
    expect(icone(r).classes()).toContain('i-lucide-circle-check');
    expect(icone(r).classes().join(' ')).toContain('--ramon-sucesso-texto');
  });

  it('Adiada até 14h (hoje) e "Adiada" sem data', () => {
    const hoje = new Date();
    hoje.setHours(14, 0, 0, 0);
    const a = montar({ status: 'snoozed', snoozedUntil: hoje.toISOString() });
    expect(a.text()).toBe('Adiada até 14h');
    expect(montar({ status: 'snoozed' }).text()).toBe('Adiada');
  });

  it('soIcone: 24×24, sem texto, aria-label e title "Status: Pendente"', () => {
    const w = montar({ status: 'pending', soIcone: true });
    expect(w.text()).toBe('');
    expect(w.classes()).toEqual(expect.arrayContaining(['size-6', 'p-0']));
    expect(w.attributes('aria-label')).toBe('Status: Pendente');
    expect(w.attributes('title')).toBe('Status: Pendente');
  });
});
