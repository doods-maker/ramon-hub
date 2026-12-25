import { ref } from 'vue';
import { useComandosDaIntranet } from '../useComandosDaIntranet';
import { useAdmin } from 'dashboard/composables/useAdmin';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
const push = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));
vi.mock('dashboard/composables/useAdmin');
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params, query) => ({
      name,
      params: { accountId: 7, ...params },
      query: { ...query },
    }),
  }),
}));
const painel = ref('');
const juridico = ref(false);
vi.mock(
  'dashboard/routes/dashboard/ramon/composables/usePainelAgentes',
  () => ({ usePainelAgentes: () => ({ url: painel }) })
);
vi.mock('dashboard/routes/dashboard/ramon/composables/useJuridico', () => ({
  useJuridico: () => juridico,
}));

const comandos = isAdmin => {
  useAdmin.mockReturnValue({ isAdmin: ref(isAdmin) });
  return useComandosDaIntranet().comandosDaIntranet.value;
};
const porRota = (lista, rota) => lista.find(c => c.id.endsWith(`_${rota}`));

describe('useComandosDaIntranet (GL-03)', () => {
  beforeEach(() => {
    push.mockClear();
    painel.value = '';
    juridico.value = false;
  });

  it('um comando por aba que o agente vê, na seção das telas da Intranet', () => {
    const lista = comandos(false);
    const funil = porRota(lista, 'ramon_funil');
    expect(funil.section).toBe('RAMON.CMDK.TELAS');
    expect(funil.title).toBe('RAMON.NAV.FUNIL');
    expect(porRota(lista, 'ramon_agenda')).toBeDefined();
    expect(porRota(lista, 'ramon_pessoas')).toBeDefined();
    // aba de admin não aparece para o agente
    expect(porRota(lista, 'ramon_marketing_trafego')).toBeUndefined();
    expect(porRota(lista, 'ramon_bi_escritorio')).toBeUndefined();
  });

  it('admin vê também as abas de admin', () => {
    const lista = comandos(true);
    expect(porRota(lista, 'ramon_marketing_trafego')).toBeDefined();
    expect(porRota(lista, 'ramon_relatorios')).toBeDefined();
  });

  it('respeita o painel dos agentes e o time jurídico', () => {
    expect(porRota(comandos(false), 'ramon_agentes')).toBeUndefined();
    expect(porRota(comandos(false), 'ramon_marketing_planner')).toBeUndefined();
    juridico.value = true;
    expect(porRota(comandos(false), 'ramon_marketing_planner')).toBeDefined();
  });

  it('aba com nome diferente do item mostra onde mora, e o item vira palavra-chave', () => {
    const reunioes = porRota(comandos(false), 'ramon_reunioes');
    expect(reunioes.title).toBe('RAMON.NAV.REUNIOES — RAMON.NAV.AGENDA');
    expect(reunioes.keywords).toContain('RAMON.NAV.AGENDA');
  });

  it('ids únicos mesmo com a mesma rota em dois itens', () => {
    const ids = comandos(true).map(c => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('Enter leva à aba com a conta da URL', () => {
    porRota(comandos(true), 'ramon_marketing_trafego').run();
    expect(push).toHaveBeenCalledWith({
      name: 'ramon_marketing_trafego',
      params: { accountId: 7 },
      query: {},
    });
  });

  it('aba de assistente passa pelo resolvedor do Captain', () => {
    porRota(comandos(false), 'captain_assistants_playground_index').run();
    expect(push).toHaveBeenCalledWith({
      name: 'captain_assistants_index',
      params: {
        accountId: 7,
        navigationPath: 'captain_assistants_playground_index',
      },
      query: {},
    });
  });
});
