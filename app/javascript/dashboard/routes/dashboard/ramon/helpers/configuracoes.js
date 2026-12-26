// Intranet → Configurações (GL-17, decisão 12 do Eduardo, 09/12/2026): um lugar só, com um
// cartão por tela de configuração que JÁ existe. Nenhuma tela é reescrita: o cartão é um link
// para a rota de sempre (nativa do Chatwoot ou nossa). `name` = rota; `assistente` = rota do
// Captain com :assistantId (passa pelo resolvedor, como a aba do menu, via linkDaAba).
// Fora de propósito: Papéis e Auditoria nativa (plano pago; as nossas são "Quem vê o quê" e o
// Registro de ações), Segurança (só SAML, pago) e Cobrança (só na nuvem do Chatwoot). O SLA
// nativo (pago) também: o cartão SLA abre o nosso (Resultados → SLA, decisão 12, parte B).
const cartao = (name, chave, icone, assistente = false) => ({
  name,
  chave,
  icone,
  assistente,
});

export const GRUPOS_CONFIGURACAO = [
  {
    chave: 'ATENDIMENTO',
    cor: 'ramon-cor-azul',
    cartoes: [
      cartao('settings_inbox_list', 'CAIXAS', 'i-lucide-inbox'),
      cartao('settings_teams_list', 'TIMES', 'i-lucide-users'),
      cartao('agent_list', 'AGENTES', 'i-lucide-square-user'),
      cartao('labels_list', 'ETIQUETAS', 'i-lucide-tags'),
      cartao('canned_list', 'RESPOSTAS', 'i-lucide-message-square-quote'),
      cartao('macros_wrapper', 'MACROS', 'i-lucide-toy-brick'),
      cartao('attributes_list', 'ATRIBUTOS', 'i-lucide-code'),
      cartao('agent_bots', 'ROBOS', 'i-lucide-bot'),
      cartao('settings_applications', 'INTEGRACOES', 'i-lucide-blocks'),
      cartao('conversation_workflow_index', 'FLUXO', 'i-lucide-timer'),
      cartao('ramon_sla', 'SLA', 'i-lucide-clock-alert'),
    ],
  },
  {
    // As telas da IA moram no menu Inteligência; aqui entram como atalho.
    chave: 'IA',
    cor: 'ramon-cor-roxo',
    cartoes: [
      cartao(
        'captain_assistants_create_index',
        'ASSISTENTES',
        'i-lucide-bot-message-square'
      ),
      cartao(
        'captain_assistants_settings_index',
        'REGRAS',
        'i-lucide-scroll-text',
        true
      ),
      cartao(
        'captain_assistants_scenarios_index',
        'SKILLS',
        'i-lucide-list-checks',
        true
      ),
      cartao('captain_ferramentas_index', 'ACOES_IA', 'i-lucide-wrench'),
      cartao('captain_como_ia_atende_index', 'LIMITES_IA', 'i-lucide-gauge'),
    ],
  },
  {
    chave: 'FUNIL',
    cor: 'ramon-cor-ambar',
    cartoes: [
      cartao('ramon_funil_config', 'ETAPAS', 'i-lucide-filter'),
      cartao('ramon_playbooks', 'TESES', 'i-lucide-book-open'),
      cartao('ramon_motivos_perda', 'MOTIVOS', 'i-lucide-circle-x'),
    ],
  },
  {
    chave: 'EQUIPE',
    cor: 'ramon-cor-verde',
    cartoes: [
      cartao('ramon_registro_acoes', 'REGISTRO', 'i-lucide-history'),
      cartao('ramon_quem_ve', 'QUEM_VE', 'i-lucide-eye'),
      cartao('ramon_conexoes', 'CONEXOES', 'i-lucide-plug-zap'),
      cartao('general_settings_index', 'CONTA', 'i-lucide-briefcase'),
    ],
  },
];
