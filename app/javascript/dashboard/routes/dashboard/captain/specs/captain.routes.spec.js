// Só o meta interessa: as telas (que puxam o router e fecham um ciclo) viram stub.
vi.mock('../pages/CaptainPageRouteView.vue', () => ({ default: {} }));
vi.mock('../pages/AssistantsIndexPage.vue', () => ({ default: {} }));
vi.mock('../assistants/Index.vue', () => ({ default: {} }));
vi.mock('../assistants/settings/Settings.vue', () => ({ default: {} }));
vi.mock('../assistants/inboxes/Index.vue', () => ({ default: {} }));
vi.mock('../assistants/playground/Index.vue', () => ({ default: {} }));
vi.mock('../assistants/guardrails/Index.vue', () => ({ default: {} }));
vi.mock('../assistants/guidelines/Index.vue', () => ({ default: {} }));
vi.mock('../assistants/scenarios/Index.vue', () => ({ default: {} }));
vi.mock('../documents/Index.vue', () => ({ default: {} }));
vi.mock('../responses/Index.vue', () => ({ default: {} }));
vi.mock('../responses/Pending.vue', () => ({ default: {} }));
vi.mock('../tools/Index.vue', () => ({ default: {} }));

import { routes } from '../captain.routes';
import { secoesIntranet } from '../../ramon/helpers/navIntranet';

const filhas = routes[0].children;
const permissoes = nome => filhas.find(r => r.name === nome)?.meta.permissions;

// IA-03 / GL-06 (decisão 7a): as telas de configuração da IA só gravam para
// administrador no servidor; o link digitado barra com o mesmo critério.
describe('captain.routes: telas de configuração só para admin', () => {
  it.each([
    'captain_assistants_create_index',
    'captain_assistants_settings_index',
    'captain_assistants_guidelines_index',
    'captain_assistants_guardrails_index',
    'captain_assistants_scenarios_index',
    'captain_ferramentas_index',
    'captain_tools_index',
    'captain_assistants_inboxes_index',
    'captain_execucoes_automacoes',
  ])('%s exige administrador', nome => {
    expect(permissoes(nome)).toEqual(['administrator']);
  });

  it.each([
    'captain_visao_geral_index',
    'captain_assistants_responses_index',
    'captain_assistants_responses_pending',
    'captain_assistants_documents_index',
    'captain_assistants_playground_index',
    'captain_execucoes_index',
    'captain_assistants_index',
  ])('%s segue aberta ao agente', nome => {
    expect(permissoes(nome)).toContain('agent');
  });

  it('toda aba de IA que o agente vê no menu abre para o agente (menu = guard)', () => {
    const ia = secoesIntranet(false)
      .find(s => s.label === 'RAMON.NAV.INTELIGENCIA')
      .grupos.flatMap(g => g.abas)
      .flatMap(a => a.names)
      .filter(nome => filhas.some(r => r.name === nome));
    ia.forEach(nome => expect(permissoes(nome)).toContain('agent'));
  });
});
