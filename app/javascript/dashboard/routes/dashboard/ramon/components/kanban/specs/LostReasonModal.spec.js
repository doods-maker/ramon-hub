import { mount } from '@vue/test-utils';
import LostReasonModal from '../LostReasonModal.vue';

// A tela em inglês: o rótulo é "Other", mas o texto gravado é o "Outro" canônico do servidor.
const traduz = key => (key === 'RAMON.FUNIL.LOST.OTHER' ? 'Other' : key);
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: () => ({ value: { outro: 'Outro', separador: ' — ' } }),
}));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: traduz }),
}));

const REASONS = [
  { id: 1, name: 'Honorário' },
  { id: 2, name: 'Sem retorno' },
];

const mountModal = (lostReasons = REASONS) =>
  mount(LostReasonModal, {
    props: { lostReasons },
    global: { mocks: { $t: traduz }, stubs: { RouterLink: true } },
  });

const confirmBtn = wrapper =>
  wrapper.find('[data-testid="lost-reason-confirm"]');

describe('LostReasonModal.vue', () => {
  it('sem motivo escolhido não confirma', async () => {
    const wrapper = mountModal();
    expect(confirmBtn(wrapper).attributes('disabled')).toBeDefined();
    await confirmBtn(wrapper).trigger('click');
    expect(wrapper.emitted('confirmMove')).toBeFalsy();
  });

  it('confirma com o motivo da lista e o detalhe opcional', async () => {
    const wrapper = mountModal();
    await wrapper.find('[data-testid="lost-reason-select"]').setValue(1);
    await confirmBtn(wrapper).trigger('click');
    await wrapper.find('[data-testid="lost-reason-detail"]').setValue('caro');
    await confirmBtn(wrapper).trigger('click');
    expect(wrapper.emitted('confirmMove')).toEqual([
      [{ lostReason: 'Honorário' }],
      [{ lostReason: 'Honorário — caro' }],
    ]);
  });

  it('o "Outro" do catálogo (pelo nome canônico) não aparece duas vezes: o da janela, com detalhe, vale por ele', () => {
    const wrapper = mountModal([...REASONS, { id: 3, name: 'Outro' }]);
    const opcoes = wrapper
      .findAll('[data-testid="lost-reason-select"] option')
      .map(o => o.text());
    expect(opcoes).not.toContain('Outro');
    expect(opcoes.filter(o => o === 'Other')).toHaveLength(1);
  });

  it('sem motivos, o link leva à tela de Motivos de perda', () => {
    const wrapper = mount(LostReasonModal, {
      props: { lostReasons: [] },
      global: {
        mocks: { $t: k => k },
        stubs: {
          RouterLink: {
            props: ['to'],
            template: '<a data-testid="link" :data-to="to.name"><slot /></a>',
          },
        },
      },
    });
    expect(wrapper.find('[data-testid="link"]').attributes('data-to')).toBe(
      'ramon_motivos_perda'
    );
  });

  it('"Outro" exige o texto livre', async () => {
    const wrapper = mountModal();
    await wrapper.find('[data-testid="lost-reason-select"]').setValue('outro');
    expect(confirmBtn(wrapper).attributes('disabled')).toBeDefined();
    await wrapper
      .find('[data-testid="lost-reason-detail"]')
      .setValue('mudou de cidade');
    await confirmBtn(wrapper).trigger('click');
    expect(wrapper.emitted('confirmMove')).toEqual([
      [{ lostReason: 'Outro — mudou de cidade' }],
    ]);
  });

  it('sem motivos cadastrados ainda dá para usar o "Outro"', async () => {
    const wrapper = mountModal([]);
    expect(wrapper.find('[data-testid="lost-no-reasons"]').exists()).toBe(true);
    await wrapper.find('[data-testid="lost-reason-select"]').setValue('outro');
    await wrapper.find('[data-testid="lost-reason-detail"]').setValue('x');
    await confirmBtn(wrapper).trigger('click');
    expect(wrapper.emitted('confirmMove')).toEqual([
      [{ lostReason: 'Outro — x' }],
    ]);
  });

  it('Esc com texto digitado não fecha nem perde o texto; a ficha não recebe o Esc', async () => {
    const fichaFechou = vi.fn();
    window.addEventListener('keydown', fichaFechou);
    const wrapper = mount(LostReasonModal, {
      props: { lostReasons: REASONS },
      global: { mocks: { $t: k => k }, stubs: { RouterLink: true } },
      attachTo: document.body,
    });
    const detalhe = wrapper.find('[data-testid="lost-reason-detail"]');
    await detalhe.setValue('cliente achou caro');
    detalhe.element.focus();
    detalhe.element.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    const evento = new Event('cancel', { cancelable: true });
    wrapper.find('dialog').element.dispatchEvent(evento);

    expect(fichaFechou).not.toHaveBeenCalled();
    expect(evento.defaultPrevented).toBe(true);
    expect(wrapper.emitted('cancelMove')).toBeFalsy();
    expect(detalhe.element.value).toBe('cliente achou caro');
    window.removeEventListener('keydown', fichaFechou);
    wrapper.unmount();
  });

  it('Esc repetido que o navegador não deixa segurar: com texto, a janela reabre', async () => {
    const wrapper = mountModal();
    await wrapper.find('[data-testid="lost-reason-detail"]').setValue('caro');
    const dialogo = wrapper.find('dialog').element;
    dialogo.dispatchEvent(new Event('cancel', { cancelable: false }));
    dialogo.close();
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('cancelMove')).toBeFalsy();
    expect(dialogo.hasAttribute('open')).toBe(true);
  });

  it('Esc sem texto fecha só a janela (cancelMove)', async () => {
    const wrapper = mountModal();
    wrapper
      .find('dialog')
      .element.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(wrapper.emitted('cancelMove')).toBeTruthy();
  });

  it('Cancelar emite cancelMove', async () => {
    const wrapper = mountModal();
    await wrapper.find('[data-testid="lost-reason-cancel"]').trigger('click');
    expect(wrapper.emitted('cancelMove')).toBeTruthy();
  });
});
