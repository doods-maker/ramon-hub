import { mount, flushPromises } from '@vue/test-utils';
import CaptainFerramentasAPI from 'dashboard/api/captain/ferramentas';
import Ferramentas from '../Ferramentas.vue';

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));
vi.mock('dashboard/components/policy.vue', () => ({
  default: { template: '<div><slot /></div>' },
}));
vi.mock('dashboard/api/captain/ferramentas', () => ({
  default: { get: vi.fn() },
}));

const TOOL = {
  id: 'mover_etapa',
  title: 'Mover de etapa',
  description: 'Move o lead para outra etapa do funil.',
  nivel: 'sugestao',
  sistema: 'funil',
  skills: [],
  erros_7d: 2,
  execucoes_7d: 9,
  ultima_execucao_em: '2026-12-09T12:00:00Z',
};

// IA-13: Ações da IA como tabela densa agrupada por sistema (no lugar de um cartão por ação).
describe('Ações da IA', () => {
  it('cada ação é uma linha de tabela dentro do grupo do sistema, com os erros à direita', async () => {
    CaptainFerramentasAPI.get.mockResolvedValue({ data: { payload: [TOOL] } });
    const wrapper = mount(Ferramentas);
    await flushPromises();
    const grupo = wrapper.get('[data-testid="ferramentas-funil"]');
    const linha = grupo.get('[data-testid="ferramenta"]');
    expect(linha.element.tagName).toBe('TR');
    expect(linha.text()).toContain('Mover de etapa');
    expect(linha.get('[data-testid="ferramenta-erros"]').text()).toBe('2');
  });
});
