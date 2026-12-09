import { mount, flushPromises } from '@vue/test-utils';
import PortalClientesAPI from 'dashboard/api/portalClientes';
import PortalClienteDetalhe from '../PortalClienteDetalhe.vue';

const t = (key, params) => (params ? `${key} ${JSON.stringify(params)}` : key);
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/api/portalClientes', () => ({
  default: { assinatura: vi.fn(), show: vi.fn() },
}));

// Cliente fictício.
const CLIENTE = {
  id: 7,
  nome: 'Cliente Teste',
  cpf: '000.000.000-00',
  email: 'cliente@example.com',
  recados: {},
  processos: [],
  assinaturas: [],
  envios: [],
  eventos: [],
};
const TEMPLATES = [{ token: 'tpl-1', name: 'Procuração INSS' }];

const montar = () =>
  mount(PortalClienteDetalhe, {
    props: { cliente: CLIENTE, templates: TEMPLATES },
    global: { mocks: { $t: k => k } },
    attachTo: document.body,
  });

describe('Painel do cliente: Enviar pra assinatura (CL-09)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('confirma com o modelo, o nome do documento e o destinatário antes de mandar ao ZapSign', async () => {
    PortalClientesAPI.assinatura.mockResolvedValue({ data: {} });
    PortalClientesAPI.show.mockResolvedValue({ data: CLIENTE });
    const w = montar();
    await w.find('[data-testid="assinatura-modelo"]').setValue('tpl-1');
    await w.find('[data-testid="assinatura-nome"]').setValue('Procuração');
    await w.find('[data-testid="assinatura-enviar"]').trigger('click');

    expect(PortalClientesAPI.assinatura).not.toHaveBeenCalled();
    const resumo = w.find('[data-testid="assinatura-resumo"]').text();
    expect(resumo).toContain('Procuração INSS');
    expect(resumo).toContain('Procuração');
    expect(resumo).toContain('Cliente Teste');
    expect(resumo).toContain('cliente@example.com');
    const confirmar = w.find('[data-testid="confirm-modal-confirm"]');
    expect(confirmar.text()).toBe('RAMON.PORTAL_CLIENTES.SEND_SIGNATURE');
    expect(document.activeElement).toBe(
      w.find('[data-testid="confirm-modal-cancel"]').element
    );

    await confirmar.trigger('click');
    await flushPromises();
    // o botão ficou desabilitado no envio: ao terminar, o foco volta a ele
    expect(document.activeElement).toBe(
      w.find('[data-testid="assinatura-enviar"]').element
    );
    expect(PortalClientesAPI.assinatura).toHaveBeenCalledTimes(1);
    expect(PortalClientesAPI.assinatura).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ template_id: 'tpl-1', nome: 'Procuração' })
    );
    expect(w.find('dialog').exists()).toBe(false);
  });

  it('o nome padrão do documento vem do i18n', () => {
    const w = montar();
    expect(w.find('[data-testid="assinatura-nome"]').element.value).toBe(
      'RAMON.PORTAL_CLIENTES.DOC_NAME_DEFAULT'
    );
  });

  it('Cancelar na confirmação não manda nada', async () => {
    const w = montar();
    await w.find('[data-testid="assinatura-modelo"]').setValue('tpl-1');
    await w.find('[data-testid="assinatura-enviar"]').trigger('click');
    await w.find('[data-testid="confirm-modal-cancel"]').trigger('click');
    await flushPromises();
    expect(PortalClientesAPI.assinatura).not.toHaveBeenCalled();
    expect(w.find('dialog').exists()).toBe(false);
  });

  // CL-21: "Cancelar" ao lado de "Cancelar documento" convidava ao clique errado.
  it('cancelar documento: a saída diz "Manter documento"', async () => {
    const w = mount(PortalClienteDetalhe, {
      props: {
        cliente: {
          ...CLIENTE,
          assinaturas: [{ id: 3, nome: 'Procuração', status: 'pendente' }],
        },
        templates: TEMPLATES,
      },
      global: { mocks: { $t: k => k } },
      attachTo: document.body,
    });
    await w
      .find('[data-testid="assinatura-cancelar-documento"]')
      .trigger('click');
    expect(w.find('[data-testid="confirm-modal-cancel"]').text()).toBe(
      'RAMON.PORTAL_CLIENTES.MANTER_DOCUMENTO'
    );
  });
});
