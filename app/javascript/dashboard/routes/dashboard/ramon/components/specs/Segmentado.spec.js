import { mount } from '@vue/test-utils';
import Segmentado from '../Segmentado.vue';
import { FOCO_ANEL_DENTRO, SEGMENTADO_ATIVO } from '../../helpers/ui';

const OPCOES = [
  { valor: 'dia', rotulo: 'Dia', testid: 'v-dia' },
  { valor: 'semana', rotulo: 'Semana', testid: 'v-semana' },
  { valor: null, rotulo: 'Todos', testid: 'v-todos' },
];
const montar = (props = {}) =>
  mount(Segmentado, {
    props: { opcoes: OPCOES, rotulo: 'Visão', modelValue: 'dia', ...props },
  });
const por = (w, id) => w.find(`[data-testid="${id}"]`);

describe('Segmentado (7.4)', () => {
  it('o grupo se anuncia com nome; cada botão diz se está ligado', () => {
    const w = montar();
    expect(w.attributes('role')).toBe('group');
    expect(w.attributes('aria-label')).toBe('Visão');
    expect(por(w, 'v-dia').attributes('aria-pressed')).toBe('true');
    expect(por(w, 'v-semana').attributes('aria-pressed')).toBe('false');
    expect(por(w, 'v-todos').attributes('aria-pressed')).toBe('false');
    expect(por(w, 'v-dia').classes()).toEqual(
      expect.arrayContaining(SEGMENTADO_ATIVO.split(' '))
    );
    expect(por(w, 'v-semana').classes()).not.toContain('font-semibold');
  });

  it('clicar emite o valor (também o null do "Todos")', async () => {
    const w = montar();
    await por(w, 'v-semana').trigger('click');
    await por(w, 'v-todos').trigger('click');
    expect(w.emitted('update:modelValue')).toEqual([['semana'], [null]]);
  });

  it('clicar no ligado também emite (quem usa decide se desliga)', async () => {
    const w = montar();
    await por(w, 'v-dia').trigger('click');
    expect(w.emitted('update:modelValue')).toEqual([['dia']]);
  });

  it('anel de foco por dentro: o trilho com overflow cortaria o de fora', () => {
    expect(por(montar(), 'v-dia').classes()).toEqual(
      expect.arrayContaining(FOCO_ANEL_DENTRO.split(' '))
    );
  });

  it('celular: largura toda e alvo de toque de 44', () => {
    const w = montar({ celular: true });
    expect(w.classes()).toContain('max-sm:w-full');
    expect(por(w, 'v-dia').classes()).toContain('max-sm:min-h-11');
    expect(por(montar(), 'v-dia').classes()).not.toContain('max-sm:min-h-11');
  });

  it('slot do item recebe a opção (contagem ao lado do rótulo)', () => {
    const w = mount(Segmentado, {
      props: { opcoes: OPCOES, rotulo: 'Visão', modelValue: null },
      slots: {
        default:
          '<template #default="{ opcao }">{{ opcao.rotulo }}!</template>',
      },
    });
    expect(por(w, 'v-todos').text()).toBe('Todos!');
  });
});
