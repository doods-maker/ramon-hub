import { withFullI18n } from 'test-i18n';
import { mount, flushPromises } from '@vue/test-utils';
import RamonIaUsoAPI from 'dashboard/api/ramonIaUso';
import CaptainPreferencesAPI from 'dashboard/api/captain/preferences';
import UsoCusto from '../UsoCusto.vue';

withFullI18n();

vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/api/ramonIaUso', () => ({
  default: { get: vi.fn() },
}));
vi.mock('dashboard/api/captain/preferences', () => ({
  default: { updatePreferences: vi.fn() },
}));

const MODELOS = [
  { id: 'deepseek-chat', display_name: 'DeepSeek Chat', provider: 'deepseek' },
  { id: 'gpt-4.1-mini', display_name: 'GPT-4.1 Mini', provider: 'openai' },
  {
    id: 'claude-haiku-4-5',
    display_name: 'Claude Haiku 4.5',
    provider: 'anthropic',
  },
];

const DADOS = {
  periodo: '7d',
  anterior: {
    inicio: '2026-09-29T00:00:00-03:00',
    fim: '2026-10-05T14:00:00-03:00',
    custo_usd: 2.5,
    chamadas: 150,
  },
  total: {
    chamadas: 120,
    input_tokens: 900000,
    output_tokens: 80000,
    custo_usd: 1.75,
    erros: 2,
    sem_preco: 1,
  },
  por_dia: [
    { dia: '2026-10-05', custo_usd: 0.5, chamadas: 40 },
    { dia: '2026-10-06', custo_usd: 1.25, chamadas: 80 },
  ],
  por_funcao: [
    {
      chave: 'atendimento',
      chamadas: 80,
      input_tokens: 700000,
      output_tokens: 60000,
      custo_usd: 1.25,
      erros: 0,
    },
    {
      chave: 'copiloto',
      chamadas: 40,
      input_tokens: 200000,
      output_tokens: 20000,
      custo_usd: 0.5,
      erros: 2,
    },
  ],
  por_assistente: [],
  por_modelo: [],
  hoje_usd: 1.25,
  teto_diario_usd: 1,
  agente: { hoje: 4, teto: 30, custo_periodo_usd: 3.2 },
  fluxos: { hoje: 12, teto: 200 },
  chaves: { deepseek: true, openai: false, anthropic: true, claude_vps: true },
  escolhas: [
    {
      funcao: 'atendimento',
      feature: 'assistant',
      fonte: 'reserva',
      salvo: null,
      provider: 'deepseek',
      model: 'deepseek-v4-pro',
      modelos: MODELOS,
    },
    {
      funcao: 'copiloto',
      feature: 'copilot',
      fonte: 'tela',
      salvo: 'deepseek-chat',
      provider: 'deepseek',
      model: 'deepseek-chat',
      modelos: MODELOS,
    },
    {
      funcao: 'agente',
      feature: null,
      fonte: 'reserva',
      salvo: null,
      provider: 'claude_vps',
      model: 'claude-vps',
      modelos: [],
    },
  ],
};

const montar = async () => {
  const wrapper = mount(UsoCusto, { attachTo: document.body });
  await flushPromises();
  return wrapper;
};

describe('Uso e custo da IA', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.clearAllMocks();
  });
  beforeEach(() => {
    RamonIaUsoAPI.get.mockResolvedValue({ data: DADOS });
    CaptainPreferencesAPI.updatePreferences.mockResolvedValue({ data: {} });
  });

  it('mostra o custo do período, o estouro do teto e a tabela por função', async () => {
    const wrapper = await montar();

    expect(RamonIaUsoAPI.get).toHaveBeenCalledWith({ periodo: '7d' });
    expect(wrapper.find('[data-testid="uso-custo"]').text()).toContain(
      'US$ 1,75'
    );
    // custo caiu de 2,50 para 1,75 (−30%): menor é melhor
    const variacao = wrapper.find(
      '[data-testid="uso-custo"] [data-testid="variacao"]'
    );
    expect(variacao.attributes('data-seta')).toBe('desce');
    expect(variacao.find('span').classes()).toContain('text-n-teal-11');
    expect(wrapper.find('[data-testid="uso-hoje"] p').classes()).toContain(
      'text-n-ruby-11'
    );
    expect(wrapper.findAll('[data-testid="uso-grafico"] rect')).toHaveLength(2);
    const linhas = wrapper.findAll('[data-testid="uso-tabela"] tbody tr');
    expect(linhas.map(linha => linha.find('td').text())).toEqual([
      'Customer service',
      'Copilot',
    ]);
  });

  it('troca o período e busca de novo', async () => {
    const wrapper = await montar();
    const abas = wrapper.findAll('[data-testid="uso-periodos"] button');

    await abas[0].trigger('click');

    expect(RamonIaUsoAPI.get).toHaveBeenLastCalledWith({ periodo: 'hoje' });
  });

  it('assinatura do Claude só no agente: fixa, sem seletor, e aviso na tela', async () => {
    const wrapper = await montar();
    const agente = wrapper.find('[data-testid="escolha-agente"]');

    expect(agente.find('select').exists()).toBe(false);
    expect(agente.text()).toContain('Claude on the VPS (subscription)');
    const provedores = wrapper
      .find('[data-testid="escolha-copiloto"] [data-testid="select-provedor"]')
      .findAll('option');
    expect(provedores.map(opcao => opcao.attributes('value'))).toEqual([
      'deepseek',
      'openai',
      'anthropic',
    ]);
    expect(provedores[1].attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-testid="aviso-assinatura"]').text()).toContain(
      "manager's internal use"
    );
  });

  it('trocar o select não grava; "Trocar modelo" do atendimento confirma com o nome do modelo', async () => {
    const wrapper = await montar();
    const linha = wrapper.find('[data-testid="escolha-atendimento"]');
    const trocar = () => linha.find('[data-testid="trocar-modelo"]');
    expect(trocar().text()).toBe('Change model');
    expect(trocar().attributes('disabled')).toBeDefined();

    await linha.find('[data-testid="select-provedor"]').setValue('anthropic');
    const modelo = linha.find('[data-testid="select-modelo"]');
    expect(modelo.findAll('option').map(o => o.attributes('value'))).toEqual([
      '',
      'claude-haiku-4-5',
    ]);
    await modelo.setValue('claude-haiku-4-5');
    await flushPromises();
    expect(CaptainPreferencesAPI.updatePreferences).not.toHaveBeenCalled();

    await trocar().trigger('click');
    expect(CaptainPreferencesAPI.updatePreferences).not.toHaveBeenCalled();
    const janela = wrapper.find('dialog');
    expect(janela.text()).toContain(
      'The AI will answer leads with Claude Haiku 4.5.'
    );
    const confirmar = wrapper.find('[data-testid="confirm-modal-confirm"]');
    expect(confirmar.text()).toBe('Change model');
    expect(document.activeElement).toBe(
      wrapper.find('[data-testid="confirm-modal-cancel"]').element
    );
    await confirmar.trigger('click');
    await flushPromises();

    expect(CaptainPreferencesAPI.updatePreferences).toHaveBeenCalledTimes(1);
    expect(CaptainPreferencesAPI.updatePreferences).toHaveBeenCalledWith({
      captain_models: { assistant: 'claude-haiku-4-5' },
    });
    expect(RamonIaUsoAPI.get).toHaveBeenCalledTimes(2);
    expect(wrapper.find('dialog').exists()).toBe(false);
  });

  it('Cancelar na confirmação não troca o modelo do atendimento', async () => {
    const wrapper = await montar();
    const linha = wrapper.find('[data-testid="escolha-atendimento"]');
    await linha.find('[data-testid="select-modelo"]').setValue('deepseek-chat');
    await linha.find('[data-testid="trocar-modelo"]').trigger('click');
    await wrapper.find('[data-testid="confirm-modal-cancel"]').trigger('click');
    await flushPromises();
    expect(CaptainPreferencesAPI.updatePreferences).not.toHaveBeenCalled();
  });

  it('as outras funções gravam no botão, sem janela', async () => {
    const wrapper = await montar();
    const linha = wrapper.find('[data-testid="escolha-copiloto"]');
    await linha.find('[data-testid="select-modelo"]').setValue('');
    await linha.find('[data-testid="trocar-modelo"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('dialog').exists()).toBe(false);
    expect(CaptainPreferencesAPI.updatePreferences).toHaveBeenCalledWith({
      captain_models: { copilot: '' },
    });
  });

  it('o teto mora em Como a IA atende: aqui só mostra o valor e leva até lá (IA-06)', async () => {
    const wrapper = mount(UsoCusto, {
      global: {
        stubs: {
          RouterLink: { props: ['to'], template: '<a><slot /></a>' },
        },
      },
    });
    await flushPromises();
    const alerta = wrapper.get('[data-testid="uso-alerta"]');
    expect(alerta.find('input').exists()).toBe(false);
    expect(alerta.find('[data-testid="salvar-teto"]').exists()).toBe(false);
    expect(alerta.get('[data-testid="teto-valor"]').text()).toContain('$');
    expect(
      alerta.getComponent('[data-testid="teto-mudar"]').props('to')
    ).toEqual({
      name: 'captain_como_ia_atende_index',
      query: { alvo: 'padrao' },
    });
  });

  // IA-12 (7.2): carregando com esqueleto; falha ao trocar de período = aviso do kit em cima, os
  // números ficam na tela (esmaecidos enquanto recarrega, pelo RECARREGANDO).
  it('carregando: esqueleto com a forma dos cartões, não o texto "Carregando…"', async () => {
    RamonIaUsoAPI.get.mockReturnValue(new Promise(() => {}));
    const wrapper = await montar();
    expect(wrapper.find('[data-testid="uso-carregando"]').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('IA_USO.CARREGANDO');
  });

  it('falha ao trocar de período: aviso do kit e os números continuam', async () => {
    const wrapper = await montar();
    RamonIaUsoAPI.get.mockRejectedValueOnce(new Error('x'));
    await wrapper
      .find('[data-testid="uso-periodos"] button:not([aria-pressed="true"])')
      .trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="uso-erro"]').attributes('role')).toBe(
      'alert'
    );
    expect(wrapper.find('[data-testid="uso-custo"]').exists()).toBe(true);
  });
});
