// Menu da Intranet agrupado (decisão Eduardo 06/10): telas irmãs viram um item
// só, com abas no topo da página. Rotas e telas não mudam.
// Aba: `name` = rota de destino; `names` = rotas que acendem (deep-links
// contextuais acendem a aba-mãe). `adminOnly` espelha o guard da rota; `soPainel`
// só aparece para quem o backend liberou no painel dos agentes. `soJuridico`:
// agente do time `advogados` também vê, mesmo sendo aba de admin (o backend
// decide o que ele pode: só leitura no Marketing, tudo em Protocolos).
// `assistente`: rota com :assistantId (Captain). `query`: a aba só acende quando
// a query bate (ex.: Registro com tipo=ia = "Mudanças da IA").
// `nativa`: alguma tela da aba (a rota ou uma que acende) não monta a PaginaIntranet (tela do
// Chatwoot, PageLayout do Captain, editor de fluxo). Item com aba nativa mostra as abas na faixa
// do topo em todas as telas dele (7.1, abasNoCabecalho); o spec paginasDaIntranet confere.
const aba = (name, label, extra = {}) => ({
  name,
  label: `RAMON.NAV.${label}`,
  names: [name, ...(extra.acende || [])],
  adminOnly: !!extra.adminOnly,
  soPainel: !!extra.soPainel,
  soJuridico: !!extra.soJuridico,
  assistente: !!extra.assistente,
  query: extra.query || null,
  nativa: !!extra.nativa,
});
// ponytail: o flag CAPTAIN da conta não é checado aqui (instalação de 1 conta, ligado);
// o guard da rota segue barrando se um dia desligar.
const doAssistente = (name, label, extra = {}) =>
  aba(name, label, { ...extra, assistente: true });
const NATIVA_ADMIN = { adminOnly: true, nativa: true };

// Telas nativas que os cartões de Intranet → Configurações abrem: estão no mundo Intranet
// (settings.routes.js, CONFIG_NA_INTRANET) e acendem a aba "Todas as configurações". O spec
// settings/specs/configNaIntranet.spec.js quebra se uma rota desses módulos ficar fora daqui.
// Respostas prontas e Macros ficam nas Conversas (o agente usa): ver menuConversas.itemConfiguracoes.
export const NATIVAS_CONFIG = [
  'general_settings_index',
  'agent_list',
  'agent_bots',
  'attributes_list',
  'labels_wrapper',
  'labels_list',
  'settings_inbox_list',
  'settings_inbox_new',
  'settings_inbox_finish',
  'settings_inboxes_page_channel',
  'settings_inboxes_add_agents',
  'settings_inbox_show',
  'settings_applications',
  'settings_applications_integration',
  'settings_integrations_dashboard_apps',
  'settings_integrations_webhook',
  'settings_integrations_slack',
  'settings_integrations_linear',
  'settings_integrations_notion',
  'settings_integrations_shopify',
  'settings_integrations_stripe',
  'settings_integrations_google_translate',
  'settings_teams_list',
  'settings_teams_new',
  'settings_teams_finish',
  'settings_teams_add_agents',
  'settings_teams_edit',
  'settings_teams_edit_members',
  'settings_teams_edit_finish',
  'conversation_workflow_index',
  'settings_templates',
  'settings_data_imports',
  'settings_data_export_show',
  'settings_data_import_show',
  'copilot_settings_index',
];

const SECOES = [
  {
    label: 'RAMON.NAV.OPERACAO',
    grupos: [
      {
        key: 'hoje',
        label: 'RAMON.NAV.HOJE',
        icon: 'i-lucide-layout-dashboard',
        abas: [aba('ramon_index', 'OVERVIEW'), aba('ramon_esteira', 'ESTEIRA')],
      },
      {
        key: 'funil',
        label: 'RAMON.NAV.FUNIL',
        icon: 'i-lucide-filter',
        abas: [
          aba('ramon_funil', 'FUNIL'),
          aba('ramon_radar', 'RADAR'),
          aba('ramon_pos_venda', 'POS_VENDA'),
        ],
      },
      {
        key: 'agenda',
        label: 'RAMON.NAV.AGENDA',
        icon: 'i-lucide-calendar-days',
        abas: [
          aba('ramon_agenda', 'AGENDA'),
          aba('ramon_reunioes', 'REUNIOES', { acende: ['ramon_reuniao'] }),
        ],
      },
      {
        key: 'clientes',
        label: 'RAMON.NAV.CLIENTES',
        icon: 'i-lucide-heart-pulse',
        abas: [
          aba('ramon_pessoas', 'LINHA_DA_VIDA', {
            acende: ['ramon_linha_da_vida', 'ramon_lead_dossie'],
          }),
          aba('ramon_portal_clientes', 'PORTAL'),
          aba('ramon_conferencia_fases', 'CONFERENCIA_FASES'),
          aba('ramon_calculos', 'CALCULOS', {
            acende: ['ramon_calculos_lead'],
          }),
          // CL-11: SDR/Closer não veem (401 e lista sempre vazia para eles).
          aba('ramon_protocolos', 'PROTOCOLOS', {
            acende: ['ramon_protocolo'],
            adminOnly: true,
            soJuridico: true,
          }),
          aba('ramon_validacao_apto', 'VALIDACAO_APTO', {
            adminOnly: true,
            soJuridico: true,
          }),
        ],
      },
    ],
  },
  {
    label: 'RAMON.NAV.GESTAO',
    grupos: [
      {
        // Área Marketing (spec 2026-11-07): conteúdo + tráfego (Metabase) + custos e metas.
        key: 'marketing',
        label: 'RAMON.NAV.MARKETING',
        icon: 'i-lucide-megaphone',
        abas: [
          aba('ramon_marketing_planner', 'PLANNER', {
            adminOnly: true,
            soJuridico: true,
          }),
          aba('ramon_marketing_temas', 'TEMAS', {
            adminOnly: true,
            soJuridico: true,
          }),
          aba('ramon_marketing_comentarios', 'COMENTARIOS', {
            adminOnly: true,
          }),
          aba('ramon_marketing_trafego', 'TRAFEGO', { adminOnly: true }),
          aba('ramon_marketing_custos', 'CUSTOS_METAS', { adminOnly: true }),
          // Campanhas do Chatwoot: só a do WhatsApp (resgate do Radar); SMS e chat do site
          // não têm canal aqui e saíram do menu (2026-11-22). Precisa do número oficial.
          aba('campaigns_whatsapp_index', 'CAMPANHAS_WHATSAPP', {
            adminOnly: true,
            nativa: true,
          }),
        ],
      },
      {
        key: 'resultados',
        label: 'RAMON.NAV.RESULTADOS',
        icon: 'i-lucide-bar-chart-3',
        abas: [
          aba('ramon_painel_time', 'PAINEL_TIME'),
          aba('ramon_extrato', 'EXTRATO'),
          // Nosso SLA (GL-17): substitui o SLA nativo do plano pago; o cartão "SLA" de Configurações aponta para cá.
          aba('ramon_sla', 'SLA', { adminOnly: true }),
          aba('ramon_relatorios', 'RELATORIOS', { adminOnly: true }),
          aba('ramon_bi_escritorio', 'BI_ESCRITORIO', { adminOnly: true }),
          // Aba = link só de leitura da TV (RS-22); o placar standalone abre de lá.
          aba('ramon_tv_link', 'TV', { adminOnly: true }),
        ],
      },
      {
        // Relatórios nativos do atendimento (vieram do menu de Conversas, 2026-11-22):
        // item próprio para não inchar Resultados.
        key: 'atendimento',
        label: 'RAMON.NAV.ATENDIMENTO',
        icon: 'i-lucide-headset',
        abas: [
          aba('account_overview_reports', 'REL_AO_VIVO', NATIVA_ADMIN),
          aba('conversation_reports', 'REL_CONVERSAS', NATIVA_ADMIN),
          aba('agent_reports_index', 'REL_ATENDENTES', {
            ...NATIVA_ADMIN,
            acende: ['agent_reports', 'agent_reports_show'],
          }),
          aba('label_reports_index', 'REL_ETIQUETAS', {
            ...NATIVA_ADMIN,
            acende: ['label_reports', 'label_reports_show'],
          }),
          aba('inbox_reports_index', 'REL_CAIXAS', {
            ...NATIVA_ADMIN,
            acende: ['inbox_reports', 'inbox_reports_show'],
          }),
          aba('team_reports_index', 'REL_TIMES', {
            ...NATIVA_ADMIN,
            acende: ['team_reports', 'team_reports_show'],
          }),
          aba('csat_reports', 'REL_CSAT', NATIVA_ADMIN),
          // SLA nativo (plano pago) saiu: o nosso é Resultados → SLA (decisão 12, parte B).
          aba('bot_reports', 'REL_BOT', NATIVA_ADMIN),
        ],
      },
      {
        key: 'agentes',
        label: 'RAMON.NAV.PAINEL_AGENTES',
        icon: 'i-lucide-bot',
        abas: [
          aba('ramon_agentes', 'PAINEL_AGENTES', {
            adminOnly: true,
            soPainel: true,
          }),
        ],
      },
      {
        key: 'configuracoes',
        label: 'RAMON.NAV.CONFIGURACOES',
        icon: 'i-lucide-sliders-horizontal',
        // GL-17 (decisão 12): a 1ª aba é a página com um cartão por tela de configuração.
        abas: [
          aba('ramon_configuracoes', 'CONFIGURACOES_TODAS', {
            ...NATIVA_ADMIN,
            acende: NATIVAS_CONFIG,
          }),
          aba('ramon_funil_config', 'FUNIL_CONFIG', { adminOnly: true }),
          aba('ramon_motivos_perda', 'MOTIVOS_PERDA', { adminOnly: true }),
          aba('ramon_registro_acoes', 'REGISTRO_ACOES', { adminOnly: true }),
          aba('ramon_quem_ve', 'QUEM_VE', { adminOnly: true }),
          aba('ramon_conexoes', 'CONEXOES', { adminOnly: true }),
        ],
      },
    ],
  },
  {
    // Inteligência num lugar só (plano 2026-11-22): toda a IA do hub aqui.
    label: 'RAMON.NAV.INTELIGENCIA',
    grupos: [
      {
        key: 'ia_visao_geral',
        label: 'RAMON.NAV.IA_VISAO_GERAL',
        icon: 'i-lucide-sparkles',
        abas: [aba('captain_visao_geral_index', 'IA_VISAO_GERAL')],
      },
      {
        key: 'ia_como_atende',
        label: 'RAMON.NAV.IA_COMO_ATENDE',
        icon: 'i-lucide-route',
        abas: [
          aba('captain_como_ia_atende_index', 'IA_COMO_ATENDE', {
            adminOnly: true,
          }),
        ],
      },
      {
        key: 'ia_teses',
        label: 'RAMON.NAV.IA_TESES',
        icon: 'i-lucide-book-open',
        abas: [
          aba('ramon_playbooks', 'IA_TESES', { adminOnly: true }),
          doAssistente('captain_assistants_responses_index', 'IA_FAQS', {
            nativa: true,
            acende: [
              'captain_assistants_faq_suggestions',
              'captain_assistants_documents_index',
            ],
          }),
        ],
      },
      {
        key: 'ia_assistentes',
        label: 'RAMON.NAV.IA_ASSISTENTES',
        icon: 'i-lucide-bot-message-square',
        // IA-03 (decisão 7a): configuração só do admin, como as rotas.
        abas: [
          // IA-20: Caixas saiu do menu; abre pelo "Gerenciar caixas" do cartão, com o assistente certo.
          aba('captain_assistants_create_index', 'IA_ASSISTENTES', {
            ...NATIVA_ADMIN,
            acende: ['captain_assistants_inboxes_index'],
          }),
          doAssistente('captain_assistants_settings_index', 'IA_REGRAS', {
            ...NATIVA_ADMIN,
            acende: [
              'captain_assistants_guidelines_index',
              'captain_assistants_guardrails_index',
            ],
          }),
          doAssistente(
            'captain_assistants_scenarios_index',
            'IA_SKILLS',
            NATIVA_ADMIN
          ),
          aba('captain_ferramentas_index', 'IA_ACOES', {
            ...NATIVA_ADMIN,
            acende: ['captain_tools_index'],
          }),
        ],
      },
      {
        key: 'ia_automacoes',
        label: 'RAMON.NAV.IA_AUTOMACOES',
        icon: 'i-lucide-workflow',
        abas: [
          aba('captain_automacoes_index', 'IA_AUTOMACOES', {
            ...NATIVA_ADMIN,
            acende: [
              'captain_automacoes_editor',
              'captain_automacoes_execucao',
            ],
          }),
        ],
      },
      {
        key: 'ia_testar',
        label: 'RAMON.NAV.IA_TESTAR',
        icon: 'i-lucide-flask-conical',
        abas: [
          doAssistente('captain_assistants_playground_index', 'IA_TESTAR', {
            nativa: true,
          }),
          doAssistente(
            'captain_assistants_casos_teste_index',
            'IA_CASOS',
            NATIVA_ADMIN
          ),
        ],
      },
      {
        key: 'ia_historico',
        label: 'RAMON.NAV.IA_HISTORICO',
        icon: 'i-lucide-history',
        abas: [
          aba('captain_execucoes_index', 'IA_EXECUCOES'),
          // IA-10: o que todas as automações fizeram e o que falhou (como as automações, só admin)
          aba('captain_execucoes_automacoes', 'IA_HIST_AUTOMACOES', {
            adminOnly: true,
          }),
          aba('captain_ia_uso_index', 'IA_USO', { adminOnly: true }),
          aba('ramon_registro_acoes', 'IA_MUDANCAS', {
            adminOnly: true,
            query: { tipo: 'ia' },
          }),
        ],
      },
    ],
  },
];

// Seções visíveis para o papel: tira aba adminOnly e grupo/seção que esvaziar.
export const secoesIntranet = (isAdmin, painel = false, juridico = false) =>
  SECOES.map(secao => ({
    ...secao,
    grupos: secao.grupos
      .map(grupo => ({
        ...grupo,
        abas: grupo.abas.filter(
          a =>
            (isAdmin || !a.adminOnly || (a.soJuridico && juridico)) &&
            (painel || !a.soPainel)
        ),
      }))
      .filter(grupo => grupo.abas.length),
  })).filter(secao => secao.grupos.length);

// Quem vê o quê (Configurações): as telas de uma pessoa pelo MESMO filtro do menu, a partir
// dos fatos que o backend manda (admin, painel dos agentes, time jurídico). Nada de regra nova.
export const telasDaPessoa = ({ admin, painel, juridico }) =>
  secoesIntranet(admin, painel, juridico)
    .flatMap(s => s.grupos)
    .map(({ key, label, abas }) => ({
      key,
      label,
      abas: abas.map(({ name, label: rotulo }) => ({ name, label: rotulo })),
    }));

// A aba vale para esta rota (e, se pede query, para esta query).
export const abaBate = (a, routeName, query = {}) =>
  a.names.includes(routeName) &&
  Object.entries(a.query || {}).every(([k, v]) => query[k] === v);

// Aba com query bate primeiro: Registro com tipo=ia é do Histórico da IA.
const grupoNaLista = (grupos, routeName, query) => {
  const grupoCom = exigeQuery =>
    grupos.find(g =>
      g.abas.some(a => !!a.query === exigeQuery && abaBate(a, routeName, query))
    );
  return grupoCom(true) || grupoCom(false);
};

// Grupo (já filtrado pelo papel) que contém a rota atual; undefined se nenhum.
// Aba com query bate primeiro: Registro com tipo=ia é do Histórico da IA.
export const grupoDaRota = (
  routeName,
  isAdmin,
  painel = false,
  query = {},
  juridico = false
) => {
  const grupos = secoesIntranet(isAdmin, painel, juridico).flatMap(
    s => s.grupos
  );
  return grupoNaLista(grupos, routeName, query);
};

// 7.1: as abas do item da rota moram no cabeçalho da PaginaIntranet (true) ou na faixa do
// topo (false). Item com qualquer aba nativa fica na faixa em todas as telas dele, para as abas
// não pularem dentro do mesmo item. Pela rota e pelo item inteiro, sem papel: a mesma resposta
// para a faixa e para a página, sem depender de quem montou primeiro.
export const abasNoCabecalho = (routeName, query = {}) => {
  const grupo = grupoNaLista(
    SECOES.flatMap(s => s.grupos),
    routeName,
    query || {}
  );
  return !!grupo && !grupo.abas.some(a => a.nativa);
};

// Destino da aba (o componente põe o accountId). Aba de assistente passa pelo
// resolvedor do Captain, como o menu antigo: ele lembra o último assistente e
// abre FAQs sempre no assistente que fala com o lead (I-FQ5).
export const linkDaAba = a => {
  const query = { ...(a.query || {}) };
  if (!a.assistente) return { name: a.name, params: {}, query };
  return {
    name: 'captain_assistants_index',
    params: { navigationPath: a.name },
    query,
  };
};
