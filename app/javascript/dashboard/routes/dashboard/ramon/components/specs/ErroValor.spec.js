import { mount } from '@vue/test-utils';
import ErroValor from '../ErroValor.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));

describe('ErroValor', () => {
  it.each([['mil'], ['-1.500'], ['12abc']])(
    '"%s" não é valor: diz o que corrigir, em perigo',
    valor => {
      const w = mount(ErroValor, {
        props: { valor },
        attrs: { 'data-testid': 'campo-erro' },
      });
      const erro = w.find('[data-testid="campo-erro"]');
      expect(erro.text()).toBe('RAMON.CAMPO_VALOR.INVALIDO');
      expect(erro.classes()).toContain('text-n-ruby-11');
    }
  );

  it.each([[''], ['   '], [null], ['1.500'], ['1.234,56'], ['1518']])(
    '"%s" (vazio ou valor): sem erro',
    valor => {
      expect(mount(ErroValor, { props: { valor } }).text()).toBe('');
    }
  );
});
