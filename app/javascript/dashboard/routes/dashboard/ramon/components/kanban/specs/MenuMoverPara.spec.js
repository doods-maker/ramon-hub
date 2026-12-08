import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import MenuMoverPara from '../MenuMoverPara.vue';
import { DEFAULT_STAGE_COLOR } from '../../../helpers/stage';

const K = 'RAMON.KANBAN.MOVER_PARA.';
const etapas = [
  { id: 9, name: 'Perdido', position: 9, is_lost: true },
  { id: 3, name: 'Proposta', position: 3, color: '#111111' },
  {
    id: 7,
    name: 'Documentos',
    position: 7,
    is_won: true,
    label: 'fase-documentos',
  },
  { id: 1, name: 'Novo', position: 1, color: '#222222' },
  { id: 5, name: 'Última chance', position: 5 },
  { id: 8, name: 'Jurídico', position: 8, is_won: true },
  { id: 2, name: 'Qualificação', position: 2 },
  { id: 6, name: 'Fechado', position: 6, is_won: true },
  { id: 4, name: 'Assinatura', position: 4 },
];

const montar = (props = {}) =>
  mount(MenuMoverPara, {
    props: { stages: etapas, atualId: 2, ...props },
    global: {
      plugins: [
        createI18n({
          legacy: false,
          locale: 'x',
          messages: {},
          missingWarn: false,
          fallbackWarn: false,
        }),
      ],
    },
  });

const opcoes = w => w.findAll('[data-testid="move-option"]');
const dicas = w => w.findAll('[data-testid="move-hint"]').map(h => h.text());

describe('MenuMoverPara.vue', () => {
  it('abertas em cima e finais embaixo, cada grupo pela position, com um divisor entre eles', () => {
    const w = montar();
    expect(opcoes(w).map(o => o.text())).toEqual([
      'Novo',
      'Qualificação',
      'Proposta',
      'Assinatura',
      'Última chance',
      `Fechado ${K}PEDE_VALOR`,
      `Documentos ${K}PEDE_VALOR`,
      `Jurídico ${K}PEDE_VALOR`,
      `Perdido ${K}PEDE_MOTIVO`,
    ]);
    expect(opcoes(w).map(o => Number(o.attributes('data-stage-id')))).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
    expect(w.findAll('[data-testid="move-divider"]')).toHaveLength(1);
    expect(w.attributes('role')).toBe('menu');
  });

  it('a atual sai em 600 com check e aria-checked', () => {
    const w = montar();
    const atual = opcoes(w).find(o => o.attributes('data-stage-id') === '2');
    expect(atual.attributes('aria-checked')).toBe('true');
    expect(atual.classes()).toContain('font-semibold');
    expect(atual.attributes('role')).toBe('menuitemradio');
    expect(atual.find('.i-lucide-check').attributes('aria-hidden')).toBe(
      'true'
    );
    const outra = opcoes(w).find(o => o.attributes('data-stage-id') === '1');
    expect(outra.attributes('aria-checked')).toBe('false');
  });

  it('vindo de etapa aberta, Fechado, Documentos e Jurídico pedem valor; Perdido pede motivo', () => {
    expect(dicas(montar())).toEqual([
      `${K}PEDE_VALOR`,
      `${K}PEDE_VALOR`,
      `${K}PEDE_VALOR`,
      `${K}PEDE_MOTIVO`,
    ]);
  });

  it('vindo de Fechado, Documentos e Jurídico não pedem valor (ganho → ganho não é ganho novo)', () => {
    [6, 7, 8].forEach(id => {
      expect(dicas(montar({ atualId: id }))).toEqual([`${K}PEDE_MOTIVO`]);
    });
  });

  it('em Perdido: Perdido com check e sem dica', () => {
    const w = montar({ atualId: 9 });
    const perdido = opcoes(w).find(o => o.attributes('data-stage-id') === '9');
    expect(perdido.attributes('aria-checked')).toBe('true');
    expect(perdido.find('[data-testid="move-hint"]').exists()).toBe(false);
    expect(dicas(w)).toEqual([
      `${K}PEDE_VALOR`,
      `${K}PEDE_VALOR`,
      `${K}PEDE_VALOR`,
    ]);
  });

  it('clicar na atual não emite pick; clicar noutra emite pick com a etapa', async () => {
    const w = montar();
    await opcoes(w)
      .find(o => o.attributes('data-stage-id') === '2')
      .trigger('click');
    expect(w.emitted('pick')).toBeUndefined();
    await opcoes(w)
      .find(o => o.attributes('data-stage-id') === '3')
      .trigger('click');
    expect(w.emitted('pick')[0][0].id).toBe(3);
  });

  it('sem etapas finais, não desenha o divisor', () => {
    const w = montar({ stages: etapas.filter(e => !e.is_won && !e.is_lost) });
    expect(w.findAll('[data-testid="move-divider"]')).toHaveLength(0);
  });

  it('etapa sem cor pinta a bolinha com DEFAULT_STAGE_COLOR', () => {
    const w = montar();
    const bolinha = id =>
      opcoes(w)
        .find(o => o.attributes('data-stage-id') === id)
        .find('span').element.style.backgroundColor;
    const probe = document.createElement('i');
    probe.style.backgroundColor = DEFAULT_STAGE_COLOR;
    expect(bolinha('2')).toBe(probe.style.backgroundColor);
    probe.style.backgroundColor = '#222222';
    expect(bolinha('1')).toBe(probe.style.backgroundColor);
  });
});
