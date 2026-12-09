import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import ChaveManterIa from '../ChaveManterIa.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const montar = (chat, inbox = {}, props = {}) => {
  const store = createStore({
    state: () => ({ chat }),
    getters: {
      getSelectedChat: state => state.chat,
      'inboxes/getInbox': () => () => inbox,
    },
  });
  return mount(ChaveManterIa, {
    props: { modelValue: false, ...props },
    global: { plugins: [store] },
  });
};

describe('ChaveManterIa.vue', () => {
  it('IA atendendo sozinha: aparece e já vem ligada', () => {
    const wrapper = montar({ id: 1, status: 'pending', custom_attributes: {} });

    expect(wrapper.find('[data-testid="chave-manter-ia"]').exists()).toBe(true);
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([true]);
  });

  it('Só rascunho: aparece desligada (o rascunho ajuda o humano a assumir)', () => {
    const wrapper = montar({
      id: 1,
      status: 'pending',
      custom_attributes: { ia_pausa: 'rascunho' },
    });

    expect(wrapper.find('[data-testid="chave-manter-ia"]').exists()).toBe(true);
    expect(
      wrapper
        .find('[data-testid="chave-manter-ia-input"]')
        .attributes('aria-pressed')
    ).toBe('false');
  });

  it('pessoa atendendo: não aparece', () => {
    const wrapper = montar({
      id: 1,
      status: 'open',
      meta: { assignee: { id: 2, name: 'Eduardo' } },
      custom_attributes: {},
    });

    expect(wrapper.find('[data-testid="chave-manter-ia"]').exists()).toBe(
      false
    );
  });

  it('pendente atribuída ao SDR do lead: aparece e já vem ligada (a IA atende na frente dele)', () => {
    const wrapper = montar({
      id: 1,
      status: 'pending',
      meta: { assignee: { id: 9, name: 'Sdr Fictício' } },
      ramon_lead: { sdr_id: 9 },
      custom_attributes: {},
    });

    expect(wrapper.find('[data-testid="chave-manter-ia"]').exists()).toBe(true);
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([true]);
  });

  it('caixa do escritório: chave Manter IA não aparece e fica desmarcada', () => {
    const wrapper = montar(
      { id: 1, inbox_id: 7, status: 'pending', custom_attributes: {} },
      { id: 7, portaria_enabled: true }
    );

    expect(wrapper.find('[data-testid="chave-manter-ia"]').exists()).toBe(
      false
    );
    // parte de false e continua false: nunca emite true
    expect(wrapper.emitted('update:modelValue') ?? []).not.toContainEqual([
      true,
    ]);
  });

  it('outra caixa (sem portaria): segue aparecendo e ligada', () => {
    const wrapper = montar(
      { id: 1, inbox_id: 8, status: 'pending', custom_attributes: {} },
      { id: 8, portaria_enabled: false }
    );

    expect(wrapper.find('[data-testid="chave-manter-ia"]').exists()).toBe(true);
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([true]);
  });

  it('sem rótulo (conversa < 640): só o ícone, 28×28', () => {
    const w = montar({ id: 1, status: 'pending', custom_attributes: {} });
    const botao = w.find('[data-testid="chave-manter-ia-input"]');
    expect(botao.text()).not.toContain('RAMON.CAIXA.MANTER_IA_ROTULO');
    expect(botao.classes()).toContain('w-7');
  });

  it('com rótulo (conversa ≥ 640): "Manter a IA" ao lado do ícone', () => {
    const w = montar(
      { id: 1, status: 'pending', custom_attributes: {} },
      {},
      { comRotulo: true }
    );
    expect(w.find('[data-testid="chave-manter-ia-input"]').text()).toContain(
      'RAMON.CAIXA.MANTER_IA_ROTULO'
    );
  });

  it('ligada: aria-pressed, fundo selecionado e a 2ª linha da dica', async () => {
    const w = montar({ id: 1, status: 'pending', custom_attributes: {} });
    await w.setProps({ modelValue: true });
    const botao = w.find('[data-testid="chave-manter-ia-input"]');
    expect(botao.attributes('aria-pressed')).toBe('true');
    expect(botao.classes()).toContain('bg-n-alpha-2');
    expect(w.find('[data-testid="chave-manter-ia-dica"]').text()).toContain(
      'RAMON.CAIXA.MANTER_IA_LIGADO'
    );
  });

  it('desligada: a dica só tem a 1ª linha', () => {
    const w = montar({
      id: 1,
      status: 'pending',
      custom_attributes: { ia_pausa: 'rascunho' },
    });
    const dica = w.find('[data-testid="chave-manter-ia-dica"]');
    expect(dica.text()).toContain('RAMON.CAIXA.MANTER_IA_DICA');
    expect(dica.text()).not.toContain('RAMON.CAIXA.MANTER_IA_LIGADO');
  });

  it('acessibilidade: aria-describedby aponta para a dica (role tooltip)', () => {
    const w = montar({ id: 1, status: 'pending', custom_attributes: {} });
    const dica = w.find('[data-testid="chave-manter-ia-dica"]');
    expect(dica.attributes('role')).toBe('tooltip');
    expect(
      w
        .find('[data-testid="chave-manter-ia-input"]')
        .attributes('aria-describedby')
    ).toBe(dica.attributes('id'));
  });

  it('clicar alterna o valor', async () => {
    const w = montar({
      id: 1,
      status: 'pending',
      custom_attributes: { ia_pausa: 'rascunho' },
    });
    await w.find('[data-testid="chave-manter-ia-input"]').trigger('click');
    expect(w.emitted('update:modelValue').at(-1)).toEqual([true]);
  });
});
