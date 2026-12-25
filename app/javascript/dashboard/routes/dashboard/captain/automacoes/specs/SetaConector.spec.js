import { withFullI18n } from 'test-i18n';
import { mount } from '@vue/test-utils';
import SetaConector from '../SetaConector.vue';

withFullI18n();

const no = (x, y, w, h, tipo = 'nota_privada', config = {}) => ({
  computedPosition: { x, y },
  dimensions: { width: w, height: h },
  data: { tipo, config },
});
const montar = props =>
  mount(SetaConector, {
    props: {
      id: 'n1:s',
      sourceHandleId: 's',
      selected: false,
      data: {},
      rotulo: '',
      somenteLeitura: false,
      sourceNode: no(0, 0, 440, 76),
      targetNode: no(0, 196, 440, 118),
      ...props,
    },
    global: {
      stubs: {
        BaseEdge: { props: ['path'], template: '<path :d="path" />' },
        EdgeLabelRenderer: { template: '<div><slot /></div>' },
      },
    },
  });

describe('SetaConector', () => {
  it('eixo: linha do pé do nó ao topo do próximo, "+" no meio e seta no pé', async () => {
    const w = montar();
    expect(w.get('path').attributes('d')).toBe('M 220 76 L 220 196');
    expect(w.find('[data-testid="seta-pe"]').exists()).toBe(true);
    await w.get('[aria-label="Add step here"]').trigger('click');
    expect(w.emitted('inserir')).toHaveLength(1);
  });
  it('vão menor que 40 ou só leitura: sem "+"', () => {
    expect(
      montar({ targetNode: no(0, 100, 440, 76) })
        .find('[aria-label="Add step here"]')
        .exists()
    ).toBe(false);
    expect(
      montar({ somenteLeitura: true })
        .find('[aria-label="Add step here"]')
        .exists()
    ).toBe(false);
  });
  it('lado: do meio da borda direita, rótulo "não" em cima, sem "+" nem seta', () => {
    const w = montar({
      sourceHandleId: 'nao',
      rotulo: 'no',
      sourceNode: no(0, 196, 440, 76, 'se'),
      targetNode: no(472, 207, 204, 54, 'parar'),
    });
    expect(w.get('path').attributes('d')).toBe('M 440 234 L 472 234');
    expect(w.get('[data-testid="seta-rotulo"]').text()).toBe('no');
    expect(w.find('[aria-label="Add step here"]').exists()).toBe(false);
    expect(w.find('[data-testid="seta-pe"]').exists()).toBe(false);
  });
  it('seguido (execução): linha de 2 px e rótulo da saída na cor de sucesso, 600', () => {
    const w = montar({
      sourceHandleId: 'sim',
      rotulo: 'yes',
      sourceNode: no(0, 0, 440, 76, 'se'),
      data: { seguido: true },
    });
    expect(w.get('path').classes().join(' ')).toContain('[stroke-width:2]');
    expect(w.get('[data-testid="seta-rotulo"]').classes()).toEqual(
      expect.arrayContaining([
        'font-semibold',
        'text-[rgb(var(--ramon-sucesso-texto))]',
      ])
    );
  });
  it('apagado a 35% (linha, rótulo e "+"); selecionada em azul', () => {
    const w = montar({
      data: { apagado: true },
      rotulo: 'sim',
      sourceHandleId: 'sim',
      sourceNode: no(0, 0, 440, 76, 'se'),
    });
    expect(w.get('[data-testid="seta"]').classes()).toContain('opacity-[.35]');
    expect(w.get('[data-testid="seta-rotulo"]').classes()).toContain(
      'opacity-[.35]'
    );
    expect(
      montar({ data: { apagado: true } })
        .get('[aria-label="Add step here"]')
        .classes()
    ).toContain('opacity-[.35]');
    expect(montar({ selected: true }).get('path').classes()).toContain(
      '!stroke-n-brand'
    );
  });
});
