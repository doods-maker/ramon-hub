import { mount, flushPromises } from '@vue/test-utils';
import RegistroAcoes from '../RegistroAcoes.vue';
import RamonRegistroAcoesAPI from 'dashboard/api/ramonRegistroAcoes';
import RamonIaAtendimentoAPI from 'dashboard/api/ramonIaAtendimento';
import { useRoute } from 'vue-router';

const rota = vi.hoisted(() => ({ query: {} }));
const replaceSpy = vi.hoisted(() => vi.fn());
// Rota reativa: a mesma tela vive em duas abas (Configurações × Mudanças da IA).
vi.mock('vue-router', async () => {
  const { reactive } = await import('vue');
  const reativa = reactive(rota);
  return {
    useRoute: () => reativa,
    useRouter: () => ({ replace: replaceSpy }),
  };
});
vi.mock('dashboard/api/ramonIaAtendimento', () => ({
  default: { desfazer: vi.fn() },
}));

const t = (key, params) =>
  params ? `${key} ${Object.values(params).join(' ')}` : key;
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t }) }));

const alertSpy = vi.fn();
vi.mock('dashboard/composables', () => ({ useAlert: msg => alertSpy(msg) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params) => ({ name, params }),
  }),
}));
vi.mock('dashboard/api/ramonRegistroAcoes', () => ({
  default: { listar: vi.fn() },
}));

const REGISTROS = [
  {
    id: 2,
    quando: '2026-10-06T17:32:00Z',
    tipo: 'lead',
    modelo: 'Lead',
    acao: 'update',
    comentario: null,
    quem: { id: 1, nome: 'Ana Gestora' },
    alvo: { lead_id: 7, contato_id: 3, nome: 'Maria Souza' },
    mudancas: { lead_stage_id: ['Qualificação', 'Negociação'] },
  },
  {
    id: 1,
    quando: '2026-10-06T12:00:00Z',
    tipo: 'contato',
    modelo: 'Contact',
    acao: 'update',
    comentario: 'anonimizado',
    quem: null,
    alvo: { contato_id: 3, nome: 'Titular anonimizado #3' },
    mudancas: { name: ['[anonimizado]', '[anonimizado]'] },
  },
];

const mountPage = async (data = {}) => {
  RamonRegistroAcoesAPI.listar.mockResolvedValue({
    data: {
      registros: REGISTROS,
      total: 2,
      pagina: 1,
      por_pagina: 50,
      pessoas: [{ id: 1, nome: 'Ana Gestora' }],
      tipos: ['lead', 'contato', 'ia', 'configuracao', 'entradas'],
      ...data,
    },
  });
  const wrapper = mount(RegistroAcoes, {
    global: {
      mocks: { $t: t },
      stubs: { RouterLink: { props: ['to'], template: '<a><slot /></a>' } },
    },
  });
  await flushPromises();
  return wrapper;
};

describe('RegistroAcoes.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('lista quando (SP), quem, a frase e o antes → depois', async () => {
    const wrapper = await mountPage();
    const linhas = wrapper.findAll('[data-testid="registro-linha"]');

    expect(linhas).toHaveLength(2);
    expect(linhas[0].text()).toContain('06/10/2026 14:32');
    expect(linhas[0].text()).toContain('Ana Gestora');
    expect(linhas[0].find('[data-testid="registro-frase"]').text()).toContain(
      'RAMON.REGISTRO.FRASE.LEAD_ETAPA Qualificação Negociação'
    );
    expect(linhas[0].find('[data-testid="registro-mudanca"]').text()).toContain(
      'Qualificação'
    );
    expect(linhas[1].text()).toContain('RAMON.REGISTRO.AUTOMACAO');
    expect(linhas[1].text()).toContain(
      'RAMON.REGISTRO.FRASE.CONTATO_ANONIMIZOU'
    );
  });

  it('filtro vai pro backend e volta pra página 1', async () => {
    const wrapper = await mountPage();
    await wrapper.find('[data-testid="registro-tipo"]').setValue('lead');
    await wrapper.find('[data-testid="registro-busca"]').setValue('maria');
    vi.advanceTimersByTime(300);
    await flushPromises();

    expect(RamonRegistroAcoesAPI.listar).toHaveBeenLastCalledWith({
      tipo: 'lead',
      q: 'maria',
      page: 1,
    });
  });

  it('7.4: filtro ligado vira etiqueta removível; o ✕ tira só ele e busca de novo', async () => {
    rota.query = {};
    const wrapper = await mountPage();
    expect(wrapper.find('[data-testid="filtros-ativos"]').exists()).toBe(false);
    await wrapper.find('[data-testid="registro-pessoa"]').setValue('1');
    await wrapper.find('[data-testid="registro-tipo"]').setValue('lead');
    vi.advanceTimersByTime(300);
    await flushPromises();
    const pessoa = wrapper.find('[data-testid="filtro-ativo-user_id"]');
    expect(pessoa.text()).toContain('RAMON.REGISTRO.QUEM:');
    expect(pessoa.text()).toContain('Ana Gestora');
    await wrapper
      .find('[data-testid="filtro-ativo-tirar-user_id"]')
      .trigger('click');
    vi.advanceTimersByTime(300);
    await flushPromises();
    expect(RamonRegistroAcoesAPI.listar).toHaveBeenLastCalledWith({
      tipo: 'lead',
      page: 1,
    });
    expect(wrapper.find('[data-testid="filtro-ativo-user_id"]').exists()).toBe(
      false
    );
  });

  it('pagina pra frente quando há mais que uma página', async () => {
    const wrapper = await mountPage({ total: 120 });
    expect(wrapper.find('[data-testid="registro-paginacao"]').text()).toContain(
      '1 2 120'
    );
    await wrapper.find('[data-testid="registro-proxima"]').trigger('click');
    await flushPromises();

    expect(RamonRegistroAcoesAPI.listar).toHaveBeenLastCalledWith({ page: 2 });
  });

  it('Exportar CSV pede o filtro inteiro (todos=1)', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const wrapper = await mountPage();
    await wrapper.find('[data-testid="registro-csv"]').trigger('click');
    await flushPromises();

    expect(RamonRegistroAcoesAPI.listar).toHaveBeenLastCalledWith({ todos: 1 });
    expect(URL.createObjectURL).toHaveBeenCalled();
  });

  it('?tipo=ia já abre filtrado; linha da IA mostra as frases por alvo e desfaz um alvo', async () => {
    rota.query = { tipo: 'ia' };
    const ia = {
      id: 9,
      quando: '2026-10-17T12:00:00Z',
      tipo: 'ia',
      modelo: 'Account',
      acao: 'update',
      comentario: null,
      quem: { id: 1, nome: 'Eduardo' },
      alvo: null,
      mudancas: {},
      ia: [
        {
          alvo: 'tese:3',
          nome_alvo: 'BPC/LOAS',
          campo: 'permissao',
          acao_ou_etapa: 'marcar_reuniao',
          de: 'rascunho',
          para: 'sozinha',
        },
      ],
    };
    RamonIaAtendimentoAPI.desfazer.mockResolvedValue({});
    const wrapper = await mountPage({ registros: [ia], total: 1 });
    rota.query = {};

    expect(RamonRegistroAcoesAPI.listar).toHaveBeenCalledWith({
      tipo: 'ia',
      page: 1,
    });
    const grupo = wrapper.find('[data-testid="registro-ia"]');
    expect(grupo.text()).toContain('BPC/LOAS');
    expect(grupo.text()).toContain('RAMON.REGISTRO.IA.PERMISSAO');

    await grupo.find('[data-testid="registro-desfazer"]').trigger('click');
    await flushPromises();
    expect(RamonIaAtendimentoAPI.desfazer).toHaveBeenCalledWith(9, 'tese:3');
    expect(alertSpy).toHaveBeenCalledWith('RAMON.REGISTRO.IA.DESFEITO');
    expect(RamonRegistroAcoesAPI.listar).toHaveBeenCalledTimes(2);
  });

  it('desfazer troca de modelo muda a IA: confirma com o modelo que volta, foco no Cancelar', async () => {
    const ia = {
      id: 11,
      quando: '2026-12-09T12:00:00Z',
      tipo: 'ia',
      modelo: 'Account',
      acao: 'update',
      comentario: null,
      quem: { id: 1, nome: 'Eduardo' },
      alvo: null,
      mudancas: {},
      ia: [
        {
          alvo: 'modelos',
          nome_alvo: null,
          campo: 'modelo',
          acao_ou_etapa: 'atendimento',
          de: 'deepseek-chat',
          para: 'claude-haiku-4-5',
        },
      ],
    };
    RamonIaAtendimentoAPI.desfazer.mockResolvedValue({});
    RamonRegistroAcoesAPI.listar.mockResolvedValue({
      data: {
        registros: [ia],
        total: 1,
        pagina: 1,
        por_pagina: 50,
        pessoas: [],
      },
    });
    const wrapper = mount(RegistroAcoes, {
      global: {
        mocks: { $t: t },
        stubs: { RouterLink: { props: ['to'], template: '<a><slot /></a>' } },
      },
      attachTo: document.body,
    });
    await flushPromises();
    await wrapper.find('[data-testid="registro-desfazer"]').trigger('click');
    expect(RamonIaAtendimentoAPI.desfazer).not.toHaveBeenCalled();
    const janela = wrapper.find('dialog');
    expect(janela.text()).toContain('RAMON.REGISTRO.IA.DESFAZER_MODELO_TEXTO');
    expect(janela.text()).toContain(
      'IA_USO.ESCOLHA.FUNCOES.atendimento: deepseek-chat'
    );
    expect(document.activeElement).toBe(
      wrapper.find('[data-testid="confirm-modal-cancel"]').element
    );
    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    await flushPromises();
    expect(RamonIaAtendimentoAPI.desfazer).toHaveBeenCalledWith(11, 'modelos');
    wrapper.unmount();
  });

  it('os tipos do filtro vêm do servidor; "Configuração" avisa o que ainda não é registrado', async () => {
    const wrapper = await mountPage();
    const opcoes = wrapper
      .findAll('[data-testid="registro-tipo"] option')
      .map(o => o.attributes('value'));
    expect(opcoes).toEqual([
      '',
      'lead',
      'contato',
      'ia',
      'configuracao',
      'entradas',
    ]);
    expect(wrapper.find('[data-testid="registro-config-aviso"]').exists()).toBe(
      false
    );

    await wrapper
      .find('[data-testid="registro-tipo"]')
      .setValue('configuracao');
    expect(wrapper.find('[data-testid="registro-config-aviso"]').text()).toBe(
      'RAMON.REGISTRO.CONFIG_NAO_REGISTRA'
    );
  });

  it('sem resultado mostra o vazio', async () => {
    const wrapper = await mountPage({ registros: [], total: 0 });
    expect(wrapper.find('[data-testid="registro-vazio"]').exists()).toBe(true);
  });

  // 7.2: recarregar mantém a lista na tela, esmaecida; falha vira aviso do kit em cima dela.
  it('falha ao trocar de página: aviso com Tentar de novo e a lista fica', async () => {
    const wrapper = await mountPage({ total: 120 });
    RamonRegistroAcoesAPI.listar.mockRejectedValueOnce(new Error('x'));
    await wrapper.find('[data-testid="registro-proxima"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-testid="registro-linha"]').length).toBe(2);
  });

  it('falha com filtro novo: as linhas do filtro anterior saem (não passam por resultado dele)', async () => {
    const wrapper = await mountPage();
    RamonRegistroAcoesAPI.listar.mockRejectedValueOnce(new Error('x'));
    await wrapper.find('[data-testid="registro-tipo"]').setValue('lead');
    vi.advanceTimersByTime(300);
    await flushPromises();
    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-testid="registro-linha"]')).toHaveLength(0);
    expect(wrapper.find('[data-testid="registro-vazio"]').exists()).toBe(false);
  });

  it('sem nenhum registro: vazio com o porquê e Atualizar', async () => {
    const wrapper = await mountPage({ registros: [], total: 0 });
    const vazio = wrapper.find('[data-testid="registro-vazio"]');
    expect(vazio.text()).toContain('RAMON.REGISTRO.VAZIO_TEXTO');
    RamonRegistroAcoesAPI.listar.mockClear();
    await vazio.find('button').trigger('click');
    expect(RamonRegistroAcoesAPI.listar).toHaveBeenCalled();
  });

  it('filtro sem resultado: lupa e Limpar filtros', async () => {
    const wrapper = await mountPage({ registros: [], total: 0 });
    await wrapper.find('[data-testid="registro-tipo"]').setValue('lead');
    await flushPromises();
    const vazio = wrapper.find('[data-testid="registro-vazio"]');
    expect(vazio.find('.i-lucide-search').exists()).toBe(true);
    expect(vazio.text()).toContain('RAMON.REGISTRO.VAZIO_FILTRO_TEXTO');
    expect(vazio.find('button').text()).toContain(
      'RAMON.FILTROS_ATIVOS.LIMPAR'
    );
  });

  it('trocar de aba (tipo=ia → sem filtro) troca o filtro; mudar o tipo na tela vai para a URL', async () => {
    rota.query = { tipo: 'ia' };
    const wrapper = await mountPage({ registros: [], total: 0 });
    useRoute().query = {};
    await flushPromises();
    vi.advanceTimersByTime(300);
    await flushPromises();
    expect(RamonRegistroAcoesAPI.listar).toHaveBeenLastCalledWith({ page: 1 });

    await wrapper.find('[data-testid="registro-tipo"]').setValue('lead');
    expect(replaceSpy).toHaveBeenLastCalledWith({ query: { tipo: 'lead' } });
    rota.query = {};
  });
});
