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

// Desmonta tudo no fim de cada teste: janela esquecida aberta prende o Esc dos próximos.
const montados = [];
afterEach(() => {
  montados.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});
const montar = async (
  clientes = [],
  permissoes = { gerir_acesso: true, excluir: false }
) => {
  PortalClientesAPI.get.mockResolvedValue({
    data: {
      payload: clientes,
      metricas: null,
      email_configurado: true,
      permissoes,
    },
  });
  const w = mount(PortalClientes, {
    global: {
      stubs: { PortalClienteDetalhe: true },
      mocks: { $t: k => k },
    },
    attachTo: document.body,
  });
  montados.push(w);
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

  it('já convidado: "Nova senha provisória" mora no ⋯, com o aviso de desconexão', async () => {
    const w = await montar([{ ...CLIENTE, convidado_em: '2026-11-01' }]);
    expect(w.find('[data-testid="portal-convidar-linha"]').exists()).toBe(
      false
    );
    await w.find('[data-testid="portal-mais"]').trigger('click');
    const item = w.find('[data-testid="portal-nova-senha"]');
    expect(item.text()).toContain('RAMON.PORTAL_CLIENTES.REINVITE');
    await item.trigger('click');
    expect(w.findComponent(ConfirmModal).props('message')).toContain(
      'RAMON.PORTAL_CLIENTES.CONFIRM_NEW_PASSWORD_EMAIL'
    );
    expect(w.find('[data-testid="portal-menu"]').exists()).toBe(false);
  });
});

describe('Painel do cliente: ações perigosas no ⋯ (CL-17, CL-19)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    document.body.innerHTML = '';
  });
  const CONVIDADO = { ...CLIENTE, convidado_em: '2026-11-01' };
  const TODAS = { gerir_acesso: true, excluir: true };

  it('suspender e excluir não ficam expostos na linha', async () => {
    const w = await montar([CONVIDADO], TODAS);
    expect(w.text()).not.toContain('RAMON.PORTAL_CLIENTES.SUSPEND');
    expect(w.text()).not.toContain('RAMON.PORTAL_CLIENTES.DELETE');
    const mais = w.find('[data-testid="portal-mais"]');
    expect(mais.attributes('aria-haspopup')).toBe('menu');
    expect(mais.attributes('aria-expanded')).toBe('false');
    expect(mais.attributes('aria-label')).toContain(
      'RAMON.PORTAL_CLIENTES.MORE_ACTIONS'
    );
  });

  it('o ⋯ abre suspender e "Excluir acesso" em vermelho; excluir confirma com o foco no Cancelar', async () => {
    const w = await montar([CONVIDADO], TODAS);
    await w.find('[data-testid="portal-mais"]').trigger('click');
    expect(
      w.find('[data-testid="portal-mais"]').attributes('aria-expanded')
    ).toBe('true');
    expect(w.find('[data-testid="portal-suspender"]').exists()).toBe(true);
    const excluir = w.find('[data-testid="portal-excluir"]');
    expect(excluir.attributes('role')).toBe('menuitem');
    expect(excluir.text()).toBe('RAMON.PORTAL_CLIENTES.DELETE');
    expect(excluir.classes().join(' ')).toContain('ramon-perigo');
    await excluir.trigger('click');
    const janela = w.findComponent(ConfirmModal);
    expect(janela.props('confirmColor')).toBe('ruby');
    expect(janela.props('confirmLabel')).toBe('RAMON.PORTAL_CLIENTES.DELETE');
    expect(document.activeElement).toBe(
      w.find('[data-testid="confirm-modal-cancel"]').element
    );
  });

  it('fechar a janela aberta pelo ⋯ devolve o foco ao ⋯', async () => {
    const w = await montar([CONVIDADO], TODAS);
    const mais = w.find('[data-testid="portal-mais"]');
    await mais.trigger('click');
    await w.find('[data-testid="portal-excluir"]').trigger('click');
    await w.find('[data-testid="confirm-modal-cancel"]').trigger('click');
    expect(w.find('dialog').exists()).toBe(false);
    expect(document.activeElement).toBe(mais.element);
  });

  it('Esc fecha o ⋯ e devolve o foco a ele', async () => {
    const w = await montar([CONVIDADO], TODAS);
    const mais = w.find('[data-testid="portal-mais"]');
    await mais.trigger('click');
    w.find('[data-testid="portal-excluir"]').element.focus();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(w.find('[data-testid="portal-menu"]').exists()).toBe(false);
    expect(document.activeElement).toBe(mais.element);
  });

  it('sem nenhuma ação de acesso, a linha não tem ⋯', async () => {
    const w = await montar([CLIENTE], { gerir_acesso: false, excluir: false });
    expect(w.find('[data-testid="portal-mais"]').exists()).toBe(false);
    expect(w.find('[data-testid="portal-convidar-linha"]').exists()).toBe(true);
  });
});

it('CL-19: as buscas do painel do cliente têm nome', async () => {
  const w = await montar();
  w.findAll('input[type="search"]').forEach(campo =>
    expect(campo.attributes('aria-label')).toMatch(/^RAMON\.PORTAL_CLIENTES\./)
  );
  expect(w.findAll('input[type="search"]').length).toBeGreaterThan(0);
});

it('CL-19: o e-mail do convite tem rótulo visível acima do campo', async () => {
  RamonCalculosAPI.advboxCustomers.mockResolvedValue({
    data: { payload: [{ id: 5, name: 'Cliente Teste', identification: '1' }] },
  });
  const w = await montar();
  await buscar(w, 'Cliente');
  await flushPromises();
  await w.find('ul li button').trigger('click');
  const rotulo = w.find('[data-testid="portal-email-rotulo"]');
  expect(rotulo.element.tagName).toBe('LABEL');
  expect(rotulo.text()).toContain('RAMON.PORTAL_CLIENTES.EMAIL');
  expect(rotulo.find('input[type="email"]').exists()).toBe(true);
});

describe('Painel do cliente: filtro rápido segmentado (CL-18, 7.4)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('um por vez, com "Todos", e o ligado tem aria-pressed', async () => {
    const w = await montar([
      CLIENTE,
      { ...CLIENTE, id: 2, suspenso_em: '2026-11-02' },
    ]);
    const grupo = w.find('[data-testid="portal-filtros-rapidos"]');
    expect(grupo.attributes('role')).toBe('group');
    expect(grupo.attributes('aria-label')).toBe(
      'RAMON.PORTAL_CLIENTES.FILTERS.GRUPO'
    );
    const ligado = chave =>
      w
        .find(`[data-testid="portal-filtro-${chave}"]`)
        .attributes('aria-pressed');
    expect(ligado('todos')).toBe('true');
    expect(ligado('suspensos')).toBe('false');
    await w.find('[data-testid="portal-filtro-suspensos"]').trigger('click');
    expect(ligado('suspensos')).toBe('true');
    expect(ligado('todos')).toBe('false');
    await w.find('[data-testid="portal-filtro-todos"]').trigger('click');
    expect(ligado('todos')).toBe('true');
  });
});

// CL-17 (7.5): azul cheio só no que conclui (Convidar); buscar e copiar são secundários.
describe('Painel do cliente: um botão principal (CL-17, 7.5)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('Buscar não é botão cheio', async () => {
    const w = await montar();
    expect(w.find('[data-testid="portal-buscar"]').classes()).not.toContain(
      'text-white'
    );
  });
});

// CL-15 (7.2): vazio do kit; filtro sem resultado = lupa + "Limpar filtros".
describe('Painel do cliente: vazio e filtro sem resultado (CL-15, 7.2)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('filtro sem ninguém: vazio com lupa e Limpar filtros, que volta a lista', async () => {
    const w = await montar([CLIENTE]);
    await w.find('[data-testid="portal-filtro-suspensos"]').trigger('click');
    const vazio = w.find('[data-testid="portal-filtro-vazio"]');
    expect(vazio.find('.i-lucide-search').exists()).toBe(true);
    await vazio.find('button').trigger('click');
    expect(w.find('[data-testid="portal-filtro-vazio"]').exists()).toBe(false);
  });

  it('carregando: esqueleto com a forma das linhas', async () => {
    PortalClientesAPI.get.mockReturnValue(new Promise(() => {}));
    const w = mount(PortalClientes, {
      global: { stubs: { PortalClienteDetalhe: true }, mocks: { $t: k => k } },
    });
    montados.push(w);
    await flushPromises();
    const esq = w.find('[data-testid="portal-carregando"]');
    expect(esq.findAll('.animate-ramon-pulso').length).toBeGreaterThan(3);
  });
});

describe('Painel do cliente: vazio completo (7.2)', () => {
  it('ninguém convidado: o porquê e "Buscar cliente", que leva à busca', async () => {
    const w = await montar([]);
    const vazio = w.find('[data-testid="portal-vazio"]');
    expect(vazio.text()).toContain('RAMON.PORTAL_CLIENTES.EMPTY_TEXTO');
    await vazio.find('button').trigger('click');
    expect(document.activeElement?.getAttribute('type')).toBe('search');
  });
});
