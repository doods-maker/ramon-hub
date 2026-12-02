import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import ChaveManterIa from '../ChaveManterIa.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const montar = (chat, inbox = {}) => {
  const store = createStore({
    state: () => ({ chat }),
    getters: {
      getSelectedChat: state => state.chat,
      'inboxes/getInbox': () => () => inbox,
    },
  });
  return mount(ChaveManterIa, {
    props: { modelValue: false },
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
      wrapper.find('[data-testid="chave-manter-ia-input"]').element.checked
    ).toBe(false);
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
});
