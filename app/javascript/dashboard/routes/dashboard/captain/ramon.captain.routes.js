import { FEATURE_FLAGS } from 'dashboard/featureFlags';
import { INSTALLATION_TYPES } from 'dashboard/constants/installationTypes';
import { frontendURL } from '../../../helper/URLHelper';

const meta = {
  permissions: ['administrator', 'agent'],
  featureFlag: FEATURE_FLAGS.CAPTAIN,
  installationTypes: [INSTALLATION_TYPES.CLOUD, INSTALLATION_TYPES.ENTERPRISE],
};
const metaAdmin = { ...meta, permissions: ['administrator'] };

// Telas da IA que são do escritório, entre as rotas do Captain (captain.routes.js).
export const rotasDaIaDaBanca = [
  // Casos de teste da IA — aba do Testar, só administrador.
  {
    path: frontendURL('accounts/:accountId/captain/:assistantId/casos-teste'),
    component: () => import('./casos/CasosTeste.vue'),
    name: 'captain_assistants_casos_teste_index',
    meta: metaAdmin,
  },
  // Telas da área de IA que são da conta, não de um assistente —
  // entram ANTES do catch-all :navigationPath.
  {
    path: frontendURL('accounts/:accountId/captain/ferramentas'),
    component: () => import('./pages/Ferramentas.vue'),
    name: 'captain_ferramentas_index',
    meta: metaAdmin,
  },
  {
    path: frontendURL('accounts/:accountId/captain/execucoes'),
    component: () => import('./pages/Execucoes.vue'),
    name: 'captain_execucoes_index',
    meta,
  },
  // IA-10: Histórico → Automações (execuções de todos os fluxos; só admin, como as automações)
  {
    path: frontendURL('accounts/:accountId/captain/execucoes/automacoes'),
    component: () => import('./pages/ExecucoesAutomacoes.vue'),
    name: 'captain_execucoes_automacoes',
    meta: metaAdmin,
  },
  {
    path: frontendURL('accounts/:accountId/captain/visao-geral'),
    component: () => import('./pages/VisaoGeral.vue'),
    name: 'captain_visao_geral_index',
    meta,
  },
  // Como a IA atende — Perfil da IA por alvo (só admin); ?alvo=padrao|tese:<id>|caixa:<id>.
  {
    path: frontendURL('accounts/:accountId/captain/como-a-ia-atende'),
    component: () => import('./pages/ComoIaAtende.vue'),
    name: 'captain_como_ia_atende_index',
    meta: metaAdmin,
  },
  // Uso e custo da IA — custo, provedor/modelo por função e alerta (só admin).
  {
    path: frontendURL('accounts/:accountId/captain/uso-e-custo'),
    component: () => import('./pages/UsoCusto.vue'),
    name: 'captain_ia_uso_index',
    meta: metaAdmin,
  },
  // O Vigia virou bloco da Visão geral: link antigo cai lá.
  {
    path: frontendURL('accounts/:accountId/captain/watchdog'),
    redirect: to => ({
      name: 'captain_visao_geral_index',
      params: to.params,
    }),
  },
  {
    path: frontendURL('accounts/:accountId/captain/automacoes'),
    component: () => import('./automacoes/Lista.vue'),
    name: 'captain_automacoes_index',
    meta: metaAdmin,
  },
  {
    path: frontendURL('accounts/:accountId/captain/automacoes/:fluxoId'),
    component: () => import('./automacoes/Editor.vue'),
    name: 'captain_automacoes_editor',
    meta: metaAdmin,
  },
  {
    path: frontendURL(
      'accounts/:accountId/captain/automacoes/:fluxoId/execucoes/:execId'
    ),
    component: () => import('./automacoes/Execucao.vue'),
    name: 'captain_automacoes_execucao',
    meta: metaAdmin,
  },
];
