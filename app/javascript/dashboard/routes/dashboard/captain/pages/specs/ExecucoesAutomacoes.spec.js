import { mount, flushPromises } from '@vue/test-utils';
import RamonAutomacoesExecucoesAPI from 'dashboard/api/ramonAutomacoesExecucoes';
import ExecucoesAutomacoes from '../ExecucoesAutomacoes.vue';

const push = vi.fn();
let query = {};
vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
  useRoute: () => ({ query }),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params, q) => ({ name, params, query: q }),
  }),
}));
vi.mock('dashboard/api/ramonAutomacoesExecucoes', () => ({
  default: { list: vi.fn() },
}));

const EXEC = {
  id: 31,
  fluxo_id: 4,
  fluxo_nome: 'Lembrete de reunião',
  status: 'falhou',
  erro: 'ADVBOX fora do ar',
  alvo_nome: 'José Fictício',
  created_at: '2026-12-09T12:00:00Z',
  updated_at: '2026-12-09T12:05:00Z',
};
const montar = async (dados = {}) => {
  RamonAutomacoesExecucoesAPI.list.mockResolvedValue({
    data: {
      payload: [
        EXEC,
        {
          ...EXEC,
          id: 30,
          status: 'concluida',
          erro: null,
          alvo_nome: 'Maria Teste',
        },
      ],
      fluxos: [{ id: 4, nome: 'Lembrete de reunião' }],
      mais: false,
      ...dados,
    },
  });
  const wrapper = mount(ExecucoesAutomacoes);
  await flushPromises();
  return wrapper;
};

describe('Histórico → Automações (IA-10)', () => {
  beforeEach(() => {
    query = {};
    push.mockClear();
  });

  it('chega do "Falharam 24h" já filtrado e pede assim à API', async () => {
    query = { status: 'falhou', periodo: '24h' };
    const wrapper = await montar();
    expect(RamonAutomacoesExecucoesAPI.list).toHaveBeenLastCalledWith({
      status: 'falhou',
      periodo: '24h',
    });
    expect(wrapper.get('[data-testid="hist-auto-status"]').element.value).toBe(
      'falhou'
    );
  });

  it('7.4: os filtros ligados viram etiquetas removíveis; o ✕ tira só aquele e pede de novo', async () => {
    query = { status: 'falhou', periodo: '24h', fluxo_id: '4' };
    const wrapper = await montar();
    expect(
      wrapper.find('[data-testid="filtro-ativo-fluxo_id"]').text()
    ).toContain('Lembrete de reunião');
    expect(wrapper.find('[data-testid="filtro-ativo-status"]').exists()).toBe(
      true
    );
    await wrapper
      .find('[data-testid="filtro-ativo-tirar-status"]')
      .trigger('click');
    await flushPromises();
    expect(RamonAutomacoesExecucoesAPI.list).toHaveBeenLastCalledWith({
      fluxo_id: '4',
      periodo: '24h',
    });
    expect(wrapper.find('[data-testid="filtro-ativo-status"]').exists()).toBe(
      false
    );
    await wrapper
      .find('[data-testid="filtros-ativos-limpar"]')
      .trigger('click');
    await flushPromises();
    expect(RamonAutomacoesExecucoesAPI.list).toHaveBeenLastCalledWith({});
  });

  it('mostra cada execução numa linha, com a automação, o caso e o erro', async () => {
    const wrapper = await montar();
    const linhas = wrapper.findAll('[data-testid="hist-auto-linha"]');
    expect(linhas).toHaveLength(2);
    expect(linhas[0].element.tagName).toBe('TR');
    expect(linhas[0].text()).toContain('Lembrete de reunião');
    expect(linhas[0].text()).toContain('José Fictício');
    expect(linhas[0].text()).toContain('ADVBOX fora do ar');
  });

  it('clicar na linha abre o caminho daquela execução', async () => {
    const wrapper = await montar();
    await wrapper
      .findAll('[data-testid="hist-auto-abrir"]')[0]
      .trigger('click');
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'captain_automacoes_execucao',
        params: { fluxoId: 4, execId: 31 },
      })
    );
  });

  it('a busca pelo caso filtra o que já está na tela, sem acento nem caixa', async () => {
    const wrapper = await montar();
    await wrapper.get('[data-testid="hist-auto-busca"]').setValue('jose');
    expect(wrapper.findAll('[data-testid="hist-auto-linha"]')).toHaveLength(1);
  });

  it('filtro de fluxo vai na API; filtro sem resultado mostra "Limpar filtros"', async () => {
    const wrapper = await montar({ payload: [] });
    await wrapper.get('[data-testid="hist-auto-fluxo"]').setValue('4');
    expect(RamonAutomacoesExecucoesAPI.list).toHaveBeenLastCalledWith({
      fluxo_id: '4',
    });
    await flushPromises();
    await wrapper.get('[data-testid="hist-auto-limpar"]').trigger('click');
    expect(RamonAutomacoesExecucoesAPI.list).toHaveBeenLastCalledWith({});
  });

  it('erro mostra o aviso com "Tentar de novo", nunca o vazio', async () => {
    RamonAutomacoesExecucoesAPI.list.mockRejectedValue(new Error('rede'));
    const wrapper = mount(ExecucoesAutomacoes);
    await flushPromises();
    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="hist-auto-vazio"]').exists()).toBe(
      false
    );
  });
});
