import { withFullI18n } from 'test-i18n';
import { mount, flushPromises } from '@vue/test-utils';
import CaptainToolRunsAPI from 'dashboard/api/captainToolRuns';
import Execucoes from '../Execucoes.vue';

withFullI18n();

const push = vi.fn();
const dispatch = vi.fn();
let query = {};
vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
  useRoute: () => ({ query }),
}));
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch }),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params, q) => ({ name, params, query: q }),
  }),
}));
vi.mock('dashboard/api/captainToolRuns', () => ({
  default: { list: vi.fn() },
}));
vi.mock('../ExecucoesAgente.vue', () => ({
  default: { template: '<div data-testid="aba-agente-conteudo" />' },
}));

const RUN = {
  id: 1,
  tool_name: 'mover_etapa',
  status: 'ok',
  duration_ms: 420,
  params: { etapa: 'Reunião' },
  resultado: 'movido',
  lead_id: 123,
  lead_nome: 'Maria Souza',
  conversation_id: 9,
  conversa_display_id: 482,
  assistant_id: 1,
  assistente_nome: 'Atendimento',
  created_at: '2026-10-07T12:00:00Z',
};
const montar = async (extra = {}) => {
  CaptainToolRunsAPI.list.mockResolvedValue({
    data: {
      resumo: {
        total: 2,
        erros: 0,
        por_tool: { mover_etapa: 2 },
        tools: ['mover_etapa'],
      },
      items: [
        RUN,
        {
          ...RUN,
          id: 2,
          lead_id: null,
          lead_nome: null,
          conversa_display_id: null,
          assistente_nome: null,
        },
      ],
      catalogo: [
        { id: 'mover_etapa', title: 'Mover de etapa', nivel: 'sugestao' },
      ],
      ...extra,
    },
  });
  const wrapper = mount(Execucoes);
  await flushPromises();
  return wrapper;
};

describe('Execucoes.vue', () => {
  beforeEach(() => {
    query = {};
  });

  it('caso clicável abre o Funil com o caso selecionado', async () => {
    const wrapper = await montar();
    const caso = wrapper.find('[data-testid="execucoes-caso"]');
    expect(caso.text()).toContain('Maria Souza');
    await caso.trigger('click');
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'ramon_funil' })
    );
    expect(dispatch).toHaveBeenCalledWith('leads/select', 123);
  });

  it('conversa clicável abre a conversa pelo nº; assistente aparece', async () => {
    const wrapper = await montar();
    await wrapper.find('[data-testid="execucoes-conversa"]').trigger('click');
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'inbox_conversation',
        params: { conversation_id: 482 },
      })
    );
    expect(wrapper.find('[data-testid="execucoes-assistente"]').text()).toBe(
      'Atendimento'
    );
  });

  it('linha sem caso nem conversa não mostra os links', async () => {
    const wrapper = await montar();
    const linha = wrapper.findAll('[data-testid="execucoes-linha"]')[1];
    expect(linha.find('[data-testid="execucoes-caso"]').exists()).toBe(false);
    expect(linha.find('[data-testid="execucoes-conversa"]').exists()).toBe(
      false
    );
  });

  it('?aba=agente abre a aba do agente Claude; a aba de ferramentas volta', async () => {
    query = { aba: 'agente' };
    const wrapper = await montar();
    expect(wrapper.find('[data-testid="aba-agente-conteudo"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-testid="execucoes-linha"]').exists()).toBe(
      false
    );
    await wrapper
      .find('[data-testid="execucoes-aba-ferramentas"]')
      .trigger('click');
    expect(wrapper.findAll('[data-testid="execucoes-linha"]')).toHaveLength(2);
  });
});

describe('Execuções — tabela densa e números do período (IA-13, IA-09)', () => {
  beforeEach(() => {
    query = {};
  });

  it('cada execução é uma linha de tabela; clicar abre o que voltou logo abaixo', async () => {
    const wrapper = await montar();
    const linha = wrapper.findAll('[data-testid="execucoes-linha"]')[0];
    expect(linha.element.tagName).toBe('TR');
    expect(wrapper.find('[data-testid="execucoes-detalhe"]').exists()).toBe(
      false
    );
    const abrir = linha.get('[data-testid="execucoes-expandir"]');
    await abrir.trigger('click');
    expect(abrir.attributes('aria-expanded')).toBe('true');
    expect(wrapper.get('[data-testid="execucoes-detalhe"]').text()).toContain(
      'movido'
    );
  });

  // Astryx "Números": o cartão leva à lista filtrada; a Visão geral chega com ?periodo e ?status.
  it('chega da Visão geral já filtrada; o cartão Erros filtra e o Execuções tira o filtro', async () => {
    query = { periodo: 'mes', status: 'erro' };
    const wrapper = await montar();
    expect(CaptainToolRunsAPI.list).toHaveBeenLastCalledWith({
      status: 'erro',
      periodo: 'mes',
    });
    await wrapper
      .get('[data-testid="execucoes-cartao-total"]')
      .trigger('click');
    expect(CaptainToolRunsAPI.list).toHaveBeenLastCalledWith({
      periodo: 'mes',
    });
    const erros = wrapper.get('[data-testid="execucoes-cartao-erros"]');
    await erros.trigger('click');
    expect(CaptainToolRunsAPI.list).toHaveBeenLastCalledWith({
      status: 'erro',
      periodo: 'mes',
    });
    expect(erros.attributes('aria-pressed')).toBe('true');
  });

  it('os números de cima são os do período escolhido', async () => {
    const wrapper = await montar();
    expect(wrapper.get('[data-testid="execucoes-total"]').text()).toBe('2');
  });

  it('filtro sem resultado: lupa e "Limpar filtros" volta a lista inteira', async () => {
    const wrapper = await montar({ items: [] });
    await wrapper.find('[data-testid="execucoes-periodo"]').setValue('hoje');
    await flushPromises();
    await wrapper.get('[data-testid="execucoes-limpar"]').trigger('click');
    expect(CaptainToolRunsAPI.list).toHaveBeenLastCalledWith({});
  });
});

describe('Execuções — período e páginas (I-EX3, I-EX5)', () => {
  beforeEach(() => {
    query = {};
  });

  it('período e "só erros de hoje" vão na API', async () => {
    const wrapper = await montar();
    await wrapper.find('[data-testid="execucoes-periodo"]').setValue('7d');
    expect(CaptainToolRunsAPI.list).toHaveBeenLastCalledWith({ periodo: '7d' });
    await wrapper
      .find('[data-testid="execucoes-so-erros-hoje"]')
      .trigger('click');
    expect(CaptainToolRunsAPI.list).toHaveBeenLastCalledWith({
      status: 'erro',
      periodo: 'hoje',
    });
  });

  it('carregar mais pede antes_de com os mesmos filtros e soma as linhas', async () => {
    const wrapper = await montar({ mais: true });
    await wrapper.find('[data-testid="execucoes-periodo"]').setValue('30d');
    await flushPromises();
    CaptainToolRunsAPI.list.mockResolvedValueOnce({
      data: {
        resumo: {},
        items: [{ ...RUN, id: 99 }],
        catalogo: [],
        mais: false,
      },
    });
    await wrapper.find('[data-testid="execucoes-mais"]').trigger('click');
    await flushPromises();
    expect(CaptainToolRunsAPI.list).toHaveBeenLastCalledWith({
      periodo: '30d',
      antes_de: 2,
    });
    expect(wrapper.findAll('[data-testid="execucoes-linha"]')).toHaveLength(3);
    expect(wrapper.find('[data-testid="execucoes-mais"]').exists()).toBe(false);
  });
});
