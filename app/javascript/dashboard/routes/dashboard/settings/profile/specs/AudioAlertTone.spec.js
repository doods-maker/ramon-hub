import { mount } from '@vue/test-utils';
import AudioAlertTone from '../AudioAlertTone.vue';

// FORK(ramon) 7.6: o botão de ouvir o som tem um anel só (o ring dele) e nome.
describe('AudioAlertTone', () => {
  it('o botão de tocar não soma o contorno global ao ring e tem nome', () => {
    const botao = mount(AudioAlertTone, { props: { value: 'ding' } }).find(
      'button'
    );
    expect(botao.classes()).toContain('focus-visible:outline-none');
    expect(botao.classes()).not.toContain('outline-none');
    expect(botao.attributes('aria-label')).toBeTruthy();
  });
});
