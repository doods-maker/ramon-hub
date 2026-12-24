import { frontendURL } from '../../../helper/URLHelper';
import {
  ROLES,
  CONVERSATION_PERMISSIONS,
} from 'dashboard/constants/permissions.js';

import account from './account/account.routes';
import agent from './agents/agent.routes';
import assignmentPolicy from './assignmentPolicy/assignmentPolicy.routes';
import agentBot from './agentBots/agentBot.routes';
import attributes from './attributes/attributes.routes';
import automation from './automation/automation.routes';
import auditlogs from './auditlogs/audit.routes';
import billing from './billing/billing.routes';
import canned from './canned/canned.routes';
import inbox from './inbox/inbox.routes';
import templates from './templates/templates.routes';
import integrations from './integrations/integrations.routes';
import labels from './labels/labels.routes';
import macros from './macros/macros.routes';
import reports from './reports/reports.routes';
import store from '../../../store';
import sla from './sla/sla.routes';
import teams from './teams/teams.routes';
import customRoles from './customRoles/customRole.routes';
import profile from './profile/profile.routes';
import security from './security/security.routes';
import conversationWorkflow from './conversationWorkflow/conversationWorkflow.routes';
import captain from './captain/captain.routes';
import copilot from './copilot/copilot.routes';
import data from './data/data.routes';

// FORK(ramon): GL-17 — as telas que os cartões de Intranet → Configurações abrem ficam no mundo
// Intranet (o item Configurações acende pelas abas de navIntranet.js, NATIVAS_CONFIG). Respostas
// prontas e Macros ficam nas Conversas porque o agente também usa; Perfil é pessoal. O SLA nativo
// (plano pago) saiu: o nosso é Resultados → SLA (rota ramon_sla); a rota nativa segue registrada.
export const CONFIG_NA_INTRANET = [
  account,
  agent,
  agentBot,
  attributes,
  inbox,
  integrations,
  labels,
  teams,
  conversationWorkflow,
  templates,
  data,
  copilot,
];
const naIntranet = new Set(CONFIG_NA_INTRANET.flatMap(m => m.routes));
const noMundo = rota =>
  naIntranet.has(rota)
    ? { ...rota, meta: { ...rota.meta, world: 'intranet' } }
    : rota;

export default {
  routes: [
    {
      path: frontendURL('accounts/:accountId/settings'),
      name: 'settings_home',
      meta: {
        permissions: [...ROLES, ...CONVERSATION_PERMISSIONS],
      },
      redirect: to => {
        if (
          store.getters.getCurrentRole === 'administrator' &&
          store.getters.getCurrentCustomRoleId === null
        ) {
          return { name: 'general_settings_index', params: to.params };
        }

        return { name: 'canned_list', params: to.params };
      },
    },
    ...account.routes,
    ...agent.routes,
    ...assignmentPolicy.routes,
    ...agentBot.routes,
    ...attributes.routes,
    ...automation.routes,
    ...auditlogs.routes,
    ...billing.routes,
    ...canned.routes,
    ...inbox.routes,
    ...templates.routes,
    ...integrations.routes,
    ...data.routes,
    ...labels.routes,
    ...macros.routes,
    ...reports.routes,
    ...sla.routes,
    ...teams.routes,
    ...customRoles.routes,
    ...profile.routes,
    ...security.routes,
    ...conversationWorkflow.routes,
    ...captain.routes,
    ...copilot.routes,
  ].map(noMundo),
};
