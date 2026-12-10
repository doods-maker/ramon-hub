import { mount } from '@vue/test-utils';
import FiltrosAtivos from '../FiltrosAtivos.vue';
import { ETIQUETA_FILTRO } from '../../helpers/ui';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k) }),
}));

const ITENS = [
  { chave: 'status', rotulo: 'Status', valor: 'Falhou' },
  { chave: 'fluxo_id', rotulo: 'Automação', valor: 'Boas-vindas' },
];
const por = (w, id) => w.find(`[data-testid="${id}"]`);

describe('FiltrosAtivos (7.4)', () => {
  it('cada filtro ligado vira etiqueta "Rótulo: valor" com a pele do kit', () => {
    const w = mount(FiltrosAtivos, { props: { itens: ITENS } });
    const etiqueta = por(w, 'filtro-ativo-status');
    expect(etiqueta.text()).toContain('Status:');
    expect(etiqueta.text()).toContain('Falhou');
    expect(etiqueta.classes()).toEqual(
      expect.arrayContaining(ETIQUETA_FILTRO.split(' '))
    );
  });

  it('o ✕ tem nome e tira só aquele filtro; "Limpar filtros" tira todos', async () => {
    const w = mount(FiltrosAtivos, { props: { itens: ITENS } });
    const x = por(w, 'filtro-ativo-tirar-fluxo_id');
    expect(x.attributes('aria-label')).toBe(
      'RAMON.FILTROS_ATIVOS.TIRAR {"nome":"Automação"}'
    );
    await x.trigger('click');
    await por(w, 'filtros-ativos-limpar').trigger('click');
    expect(w.emitted('tirar')).toEqual([['fluxo_id']]);
    expect(w.emitted('limpar')).toHaveLength(1);
  });

  it('sem filtro ligado não desenha nada; com um só, sem "Limpar filtros"', () => {
    expect(mount(FiltrosAtivos, { props: { itens: [] } }).html()).toBe(
      '<!--v-if-->'
    );
    const um = mount(FiltrosAtivos, { props: { itens: [ITENS[0]] } });
    expect(por(um, 'filtros-ativos-limpar').exists()).toBe(false);
  });
});
