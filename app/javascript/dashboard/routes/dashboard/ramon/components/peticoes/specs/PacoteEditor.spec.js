import { mount, flushPromises } from '@vue/test-utils';
import RamonPeticoesAPI from 'dashboard/api/ramonPeticoes';
import PacoteEditor from '../PacoteEditor.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/api/ramonPeticoes', () => ({
  default: { removerArquivo: vi.fn() },
}));

const peticao = {
  id: 7,
  status: 'rascunho',
  arquivos: [
    {
      id: 11,
      nome_numerado: '01 Petição.pdf',
      tipo: 'peticao',
      principal: true,
      tamanho: 1000,
    },
    {
      id: 12,
      nome_numerado: '02 RG.pdf',
      tipo: 'documento',
      principal: false,
      tamanho: 1000,
    },
  ],
};

const montar = () =>
  mount(PacoteEditor, {
    props: { peticao, tipos: ['peticao', 'documento'] },
    global: { mocks: { $t: k => k }, stubs: { ConfirmModal: true } },
  });

// CL-13 (17/11): a lixeira do pacote pede confirmação antes de tirar o arquivo.
describe('PacoteEditor — remover arquivo', () => {
  beforeEach(() => vi.clearAllMocks());

  it('a lixeira abre a confirmação; só o confirmar remove', async () => {
    RamonPeticoesAPI.removerArquivo.mockResolvedValue({ data: peticao });
    const w = montar();
    await w.get('[data-testid="pacote-remover-12"]').trigger('click');
    expect(RamonPeticoesAPI.removerArquivo).not.toHaveBeenCalled();
    const confirmacao = w.findComponent({ name: 'ConfirmModal' });
    expect(confirmacao.exists()).toBe(true);

    confirmacao.vm.$emit('confirm');
    await flushPromises();
    expect(RamonPeticoesAPI.removerArquivo).toHaveBeenCalledWith(7, 12);
    expect(w.findComponent({ name: 'ConfirmModal' }).exists()).toBe(false);
  });

  it('Manter fecha sem remover', async () => {
    const w = montar();
    await w.get('[data-testid="pacote-remover-12"]').trigger('click');
    w.findComponent({ name: 'ConfirmModal' }).vm.$emit('cancel');
    await flushPromises();
    expect(RamonPeticoesAPI.removerArquivo).not.toHaveBeenCalled();
    expect(w.findComponent({ name: 'ConfirmModal' }).exists()).toBe(false);
  });
});
