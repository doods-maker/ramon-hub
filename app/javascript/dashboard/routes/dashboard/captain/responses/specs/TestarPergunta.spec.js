import { withFullI18n } from 'test-i18n';
import { mount, flushPromises } from '@vue/test-utils';
import AssistenteDaBancaAPI from 'dashboard/api/captain/assistenteDaBanca';
import TestarPergunta from '../TestarPergunta.vue';

withFullI18n();

vi.mock('dashboard/api/captain/assistenteDaBanca', () => ({
  default: { buscarFaq: vi.fn() },
}));
vi.mock('dashboard/composables/store', async () => {
  const { ref } = await import('vue');
  return {
    useMapGetter: () =>
      ref([
        { id: 4, name: 'Auxílio-acidente (B36)' },
        { id: 5, name: 'BPC/LOAS' },
      ]),
  };
});

const montar = () => mount(TestarPergunta, { props: { assistantId: 1 } });
const perguntar = async (wrapper, texto) => {
  await wrapper.find('[data-testid="testar-pergunta-campo"]').setValue(texto);
  await wrapper.find('form').trigger('submit');
  await flushPromises();
};

describe('TestarPergunta.vue', () => {
  it('mostra as FAQs que o assistente acharia, na ordem da busca', async () => {
    AssistenteDaBancaAPI.buscarFaq.mockResolvedValue({
      data: {
        payload: [
          {
            id: 7,
            question: 'Posso trabalhar recebendo auxílio-acidente?',
            answer: 'Pode.',
            thesis_ids: [4],
            geral: false,
          },
          {
            id: 3,
            question: 'Quanto custa?',
            answer: '30% + 3.',
            thesis_ids: [],
            geral: true,
          },
        ],
      },
    });
    const wrapper = montar();
    await perguntar(wrapper, '  posso trabalhar?  ');

    expect(AssistenteDaBancaAPI.buscarFaq).toHaveBeenCalledWith(
      1,
      'posso trabalhar?',
      ''
    );
    const itens = wrapper.findAll('[data-testid="testar-pergunta-faq"]');
    expect(itens).toHaveLength(2);
    expect(itens[0].text()).toContain('Posso trabalhar recebendo');
    expect(itens[0].text()).toContain('Auxílio-acidente (B36)');
    expect(itens[1].text()).toContain('General');
  });

  it('busca como para um lead da tese escolhida', async () => {
    AssistenteDaBancaAPI.buscarFaq.mockResolvedValue({ data: { payload: [] } });
    const wrapper = montar();
    await wrapper.find('[data-testid="testar-pergunta-tese"]').setValue(5);
    await perguntar(wrapper, 'tenho direito?');
    expect(AssistenteDaBancaAPI.buscarFaq).toHaveBeenCalledWith(
      1,
      'tenho direito?',
      5
    );
  });

  it('nenhuma FAQ: avisa que vale criar uma', async () => {
    AssistenteDaBancaAPI.buscarFaq.mockResolvedValue({ data: { payload: [] } });
    const wrapper = montar();
    await perguntar(wrapper, 'foguete lunar');
    expect(wrapper.find('[data-testid="testar-pergunta-nada"]').exists()).toBe(
      true
    );
  });

  it('em branco não chama a API', async () => {
    const wrapper = montar();
    await perguntar(wrapper, '   ');
    expect(AssistenteDaBancaAPI.buscarFaq).not.toHaveBeenCalled();
  });

  it('erro da API: mensagem, sem lista', async () => {
    AssistenteDaBancaAPI.buscarFaq.mockRejectedValue(new Error('500'));
    const wrapper = montar();
    await perguntar(wrapper, 'posso trabalhar?');
    expect(wrapper.text()).toContain('Could not test right now');
    expect(wrapper.findAll('[data-testid="testar-pergunta-faq"]')).toHaveLength(
      0
    );
  });
});
