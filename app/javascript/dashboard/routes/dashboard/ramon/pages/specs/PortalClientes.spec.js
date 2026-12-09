import { mount, flushPromises } from '@vue/test-utils';
import PortalClientesAPI from 'dashboard/api/portalClientes';
import RamonCalculosAPI from 'dashboard/api/ramonCalculos';
import PortalClientes from '../PortalClientes.vue';
import ConfirmModal from '../../components/ConfirmModal.vue';

const t = (key, params) => (params ? `${key} ${JSON.stringify(params)}` : key);
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t }) }));
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/api/portalClientes', () => ({
  default: { get: vi.fn(), convidar: vi.fn(), create: vi.fn() },
}));
vi.mock('dashboard/api/ramonCalculos', () => ({
  default: { advboxCustomers: vi.fn() },
}));
vi.mock('dashboard/api/leads', () => ({
  default: { zapsignTemplates: vi.fn() },
}));

// Cliente fictício.
const CLIENTE = {
  id: 7,
  nome: 'Cliente Teste',
  cpf: '000.000.000-00',
  email: 'cliente@example.com',
  advbox_customer_id: 99,
  convidado_em: null,
  suspenso_em: null,
  ultimo_acesso_em: null,
  envios_count: 0,
};

const montar = async (clientes = []) => {
  PortalClientesAPI.get.mockResolvedValue({
    data: {
      payload: clientes,
      metricas: null,
      email_configurado: true,
      permissoes: { gerir_acesso: true, excluir: false },
    },
  });
  const w = mount(PortalClientes, {
    global: {
      stubs: { RamonPageHeader: true, PortalClienteDetalhe: true },
    },
  });
  await flushPromises();
  return w;
};
const buscar = async (w, texto) => {
  await w.find('input[type="search"]').setValue(texto);
  await w.find('[data-testid="portal-buscar"]').trigger('click');
};

describe('Painel do cliente: convidar pelo ADVBOX (CL-07)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('menos de 3 letras: dica, sem gastar consulta do ADVBOX', async () => {
    const w = await montar();
    await buscar(w, 'ab');
    await flushPromises();
    expect(RamonCalculosAPI.advboxCustomers).not.toHaveBeenCalled();
    expect(w.find('[data-testid="portal-busca-dica"]').exists()).toBe(true);
  });

  it('buscando: botão desabilitado e o segundo clique não consulta de novo', async () => {
    let soltar;
    RamonCalculosAPI.advboxCustomers.mockReturnValue(
      new Promise(r => {
        soltar = () => r({ data: { payload: [] } });
      })
    );
    const w = await montar();
    await buscar(w, 'Fulano');
    const botao = w.find('[data-testid="portal-buscar"]');
    expect(botao.attributes('disabled')).toBeDefined();
    await botao.trigger('click');
    await w.find('input[type="search"]').trigger('keyup.enter');
    expect(RamonCalculosAPI.advboxCustomers).toHaveBeenCalledTimes(1);
    soltar();
    await flushPromises();
    expect(botao.attributes('disabled')).toBeUndefined();
  });

  it('sem resultado: diz que ninguém foi achado (só depois da resposta)', async () => {
    let soltar;
    RamonCalculosAPI.advboxCustomers.mockReturnValue(
      new Promise(r => {
        soltar = () => r({ data: { payload: [] } });
      })
    );
    const w = await montar();
    await buscar(w, 'Fulano');
    expect(w.find('[data-testid="portal-busca-vazia"]').exists()).toBe(false);
    soltar();
    await flushPromises();
    expect(w.find('[data-testid="portal-busca-vazia"]').text()).toContain(
      'RAMON.PORTAL_CLIENTES.BUSCA_VAZIA'
    );
  });
});

describe('Painel do cliente: 1º convite (CL-08)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('nunca convidado: "Convidar" e a janela fala de gerar o acesso, sem "perde a senha"', async () => {
    const w = await montar([CLIENTE]);
    const botao = w.find('[data-testid="portal-convidar-linha"]');
    expect(botao.text()).toContain('RAMON.PORTAL_CLIENTES.INVITE');
    await botao.trigger('click');
    const janela = w.findComponent(ConfirmModal);
    expect(janela.props('title')).toContain(
      'RAMON.PORTAL_CLIENTES.CONFIRM_FIRST_INVITE_TITLE'
    );
    expect(janela.props('message')).toContain(
      'RAMON.PORTAL_CLIENTES.CONFIRM_FIRST_INVITE_EMAIL'
    );
    expect(janela.props('confirmLabel')).toBe(
      'RAMON.PORTAL_CLIENTES.CONFIRM_FIRST_INVITE_BTN'
    );
  });

  it('já convidado: segue "Nova senha provisória" com o aviso de desconexão', async () => {
    const w = await montar([{ ...CLIENTE, convidado_em: '2026-11-01' }]);
    const botao = w.find('[data-testid="portal-convidar-linha"]');
    expect(botao.text()).toContain('RAMON.PORTAL_CLIENTES.REINVITE');
    await botao.trigger('click');
    expect(w.findComponent(ConfirmModal).props('message')).toContain(
      'RAMON.PORTAL_CLIENTES.CONFIRM_NEW_PASSWORD_EMAIL'
    );
  });
});
