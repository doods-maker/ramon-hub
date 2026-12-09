import { mount } from '@vue/test-utils';
import ChipsStatus from '../ChipsStatus.vue';

const contagens = { open: 24, pending: 9, snoozed: 3, resolved: 31 };
const montar = (props = {}) =>
  mount(ChipsStatus, {
    props: { ativo: 'pending', contagens, ...props },
    global: { mocks: { $t: k => k } },
  });
const chip = (w, s) => w.find(`[data-testid="lista-chip-${s}"]`);
const NOME = s => `CHAT_LIST.CHAT_STATUS_FILTER_ITEMS.${s}.TEXT`;

describe('ChipsStatus', () => {
  it('quatro chips na ordem, com os ícones do mockup', () => {
    const w = montar();
    const ids = w
      .findAll('[data-testid^="lista-chip-"]')
      .map(b => b.attributes('data-testid').replace('lista-chip-', ''));
    expect(ids).toEqual(['open', 'pending', 'snoozed', 'resolved']);
    expect(chip(w, 'open').find('.i-lucide-circle-dot').exists()).toBe(true);
    expect(chip(w, 'pending').find('.i-lucide-clock').exists()).toBe(true);
    expect(chip(w, 'snoozed').find('.i-lucide-alarm-clock').exists()).toBe(
      true
    );
    expect(chip(w, 'resolved').find('.i-lucide-circle-check').exists()).toBe(
      true
    );
  });

  it('só o ativo mostra o nome; os outros têm o nome no title', () => {
    const w = montar();
    expect(chip(w, 'pending').text()).toContain(NOME('pending'));
    expect(chip(w, 'pending').text()).toContain('9');
    expect(chip(w, 'open').text()).toBe('24');
    expect(chip(w, 'open').attributes('title')).toBe(NOME('open'));
    expect(chip(w, 'pending').attributes('aria-pressed')).toBe('true');
    expect(chip(w, 'open').attributes('aria-pressed')).toBe('false');
  });

  it('inativo sem fundo, com o hover leve do kit (n-hover)', () => {
    const cls = chip(montar(), 'open').classes();
    expect(cls).toEqual(expect.arrayContaining(['hover:bg-n-hover']));
    expect(cls.some(c => c.startsWith('bg-'))).toBe(false);
  });

  it('Pendentes ativo é neutro (resposta 14)', () => {
    const cls = chip(montar(), 'pending').classes();
    expect(cls).toEqual(
      expect.arrayContaining(['bg-n-sunken', 'text-n-slate-12'])
    );
    expect(cls.some(c => c.includes('amber'))).toBe(false);
  });

  it('Abertas ativo azul translúcido; Resolvidas ativo teal', () => {
    expect(chip(montar({ ativo: 'open' }), 'open').classes()).toEqual(
      expect.arrayContaining(['bg-n-blue-9/10', 'text-n-blue-11'])
    );
    expect(chip(montar({ ativo: 'resolved' }), 'resolved').classes()).toContain(
      'bg-n-teal-9/15'
    );
  });

  it('sem contagem (filtro avançado) não mostra número', () => {
    const w = montar({ contagens: null });
    w.findAll('[data-testid^="lista-chip-"]').forEach(b =>
      expect(b.text()).not.toMatch(/\d/)
    );
  });

  it('número grande compacto; nome do ativo trunca e o número não encolhe', () => {
    const w = montar({
      ativo: 'resolved',
      contagens: { ...contagens, resolved: 1204 },
    });
    const b = chip(w, 'resolved');
    expect(b.text()).toContain('1.2K');
    const spans = b.findAll('span:not([class*="i-lucide"])');
    expect(spans[0].classes()).toContain('truncate');
    expect(spans[spans.length - 1].classes()).toContain('shrink-0');
  });

  it('clicar emite trocar; no ativo não', async () => {
    const w = montar();
    await chip(w, 'open').trigger('click');
    expect(w.emitted('trocar')).toEqual([['open']]);
    await chip(w, 'pending').trigger('click');
    expect(w.emitted('trocar')).toHaveLength(1);
  });

  it('caixa do escritório: Pendentes vira "Conferir andamento" (nome e title); fora dela, o nome de sempre (CV-14)', () => {
    const escritorio = chip(montar({ escritorio: true }), 'pending');
    expect(escritorio.text()).toContain('RAMON.LISTA.CONFERIR_ANDAMENTO');
    expect(escritorio.attributes('title')).toBe(
      'RAMON.LISTA.CONFERIR_ANDAMENTO'
    );
    expect(chip(montar(), 'pending').text()).toContain(NOME('pending'));
    expect(
      chip(montar({ escritorio: true, ativo: 'open' }), 'open').text()
    ).toContain(NOME('open'));
  });
});
