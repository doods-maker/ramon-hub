import { withFullI18n } from 'test-i18n';
import { mount } from '@vue/test-utils';
import AvisoFalha from '../AvisoFalha.vue';

withFullI18n();

describe('AvisoFalha', () => {
  it('diz o que falhou, com ícone, em perigo, e "Tentar de novo" avisa o pai', async () => {
    const w = mount(AvisoFalha, {
      props: { frase: 'Não deu para abrir o BI.' },
    });
    const raiz = w.find('[data-testid="aviso-falha"]');
    expect(raiz.attributes('role')).toBe('alert');
    expect(raiz.classes().join(' ')).toContain('ramon-perigo-texto');
    expect(raiz.find('.i-lucide-triangle-alert').exists()).toBe(true);
    expect(raiz.text()).toContain('Não deu para abrir o BI.');
    const botao = w.find('[data-testid="aviso-falha-tentar"]');
    expect(botao.text()).toBe('Try again');
    await botao.trigger('click');
    expect(w.emitted('tentar')).toHaveLength(1);
  });
});
