import { frontendURL } from '../../../helper/URLHelper';
import Hoje from './pages/Hoje.vue';

// Radar, Pós-venda e Validação viraram filas do Funil (links, favoritos e notificações
// antigas continuam valendo).
const paraFila = fila => to => ({
  name: 'ramon_funil',
  params: to.params,
  query: { fila },
});

export const routes = [
  {
    path: frontendURL('accounts/:accountId/ramon'),
    name: 'ramon_index',
    component: Hoje,
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/esteira'),
    name: 'ramon_esteira',
    // A Esteira virou a fila do Hoje (links e favoritos antigos continuam valendo).
    redirect: to => ({ name: 'ramon_index', params: to.params }),
  },
  {
    path: frontendURL('accounts/:accountId/ramon/funil-em-numeros'),
    name: 'ramon_funil_numeros',
    component: () => import('./pages/FunilEmNumeros.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/atalhos'),
    name: 'ramon_external_shortcuts',
    component: () => import('./pages/ExternalShortcuts.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/funil'),
    name: 'ramon_funil',
    component: () => import('./pages/Funil.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/agenda'),
    name: 'ramon_agenda',
    component: () => import('./pages/Agenda.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/config'),
    name: 'ramon_funil_config',
    component: () => import('./pages/FunilConfig.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/playbooks'),
    name: 'ramon_playbooks',
    component: () => import('./pages/Playbooks.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    // Configurações num lugar só (GL-17): cartões que levam às telas de sempre.
    path: frontendURL('accounts/:accountId/ramon/configuracoes'),
    name: 'ramon_configuracoes',
    component: () => import('./pages/Configuracoes.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    // Motivos de perda (FU-11): só o gestor — o backend também barra.
    path: frontendURL(
      'accounts/:accountId/ramon/configuracoes/motivos-de-perda'
    ),
    name: 'ramon_motivos_perda',
    component: () => import('./pages/MotivosPerda.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    // Quem vê o quê: só leitura, só o gestor — o backend também barra.
    path: frontendURL('accounts/:accountId/ramon/configuracoes/quem-ve'),
    name: 'ramon_quem_ve',
    component: () => import('./pages/QuemVe.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    // Conexões: estado e teste dos sistemas ligados ao hub; só o gestor — o backend também barra.
    path: frontendURL('accounts/:accountId/ramon/configuracoes/conexoes'),
    name: 'ramon_conexoes',
    component: () => import('./pages/Conexoes.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    // Registro de ações (audit log): só o gestor — o backend também barra.
    path: frontendURL('accounts/:accountId/ramon/registro-de-acoes'),
    name: 'ramon_registro_acoes',
    component: () => import('./pages/RegistroAcoes.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    // Painel dos agentes: só quem está na lista do backend (ADR 0013).
    path: frontendURL('accounts/:accountId/ramon/agentes'),
    name: 'ramon_agentes',
    component: () => import('./pages/PainelAgentes.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    // Sem contactId a mesma página vira a busca de pessoa (entrada do menu).
    path: frontendURL('accounts/:accountId/ramon/pessoa'),
    name: 'ramon_pessoas',
    component: () => import('./pages/LinhaDaVida.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/pessoa/:contactId'),
    name: 'ramon_linha_da_vida',
    component: () => import('./pages/LinhaDaVida.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/radar'),
    name: 'ramon_radar',
    redirect: paraFila('prescrevendo'),
  },
  {
    path: frontendURL('accounts/:accountId/ramon/pos-venda'),
    name: 'ramon_pos_venda',
    redirect: paraFila('falta_documento'),
  },
  {
    path: frontendURL('accounts/:accountId/ramon/lead/:leadId/dossie'),
    name: 'ramon_lead_dossie',
    component: () => import('./pages/Dossie.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    // Sem leadId a mesma página vira a busca de pessoa (entrada do menu).
    path: frontendURL('accounts/:accountId/ramon/calculos'),
    name: 'ramon_calculos',
    component: () => import('./pages/Calculos.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/calculos/:leadId'),
    name: 'ramon_calculos_lead',
    component: () => import('./pages/Calculos.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/reunioes'),
    name: 'ramon_reunioes',
    component: () => import('./pages/Reunioes.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/reunioes/:reuniaoId'),
    name: 'ramon_reuniao',
    component: () => import('./pages/Reunioes.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/conteudo'),
    name: 'ramon_conteudo',
    // O Conteúdo virou o Quadro dentro do Planner (links e favoritos antigos continuam valendo).
    redirect: to => ({
      name: 'ramon_marketing_planner',
      params: to.params,
      query: { visao: 'quadro' },
    }),
  },
  {
    path: frontendURL('accounts/:accountId/ramon/marketing/planner'),
    name: 'ramon_marketing_planner',
    component: () => import('./pages/Planner.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/marketing/calendario'),
    name: 'ramon_marketing_calendario',
    // O Calendário virou o Planner em Mês (links e favoritos antigos continuam valendo).
    redirect: to => ({
      name: 'ramon_marketing_planner',
      params: to.params,
      query: { visao: 'mes' },
    }),
  },
  {
    path: frontendURL('accounts/:accountId/ramon/marketing/temas'),
    name: 'ramon_marketing_temas',
    component: () => import('./pages/Temas.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    // Aba Tráfego: o mesmo embed dos Relatórios, apontando para o dashboard de marketing.
    path: frontendURL('accounts/:accountId/ramon/marketing/trafego'),
    name: 'ramon_marketing_trafego',
    component: () => import('./pages/Relatorios.vue'),
    props: { painel: 'marketing', textos: 'RAMON.MARKETING.TRAFEGO' },
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/marketing/comentarios'),
    name: 'ramon_marketing_comentarios',
    component: () => import('./pages/MarketingComentarios.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/marketing/custos'),
    name: 'ramon_marketing_custos',
    component: () => import('./pages/MarketingCustos.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/portal'),
    name: 'ramon_portal_clientes',
    component: () => import('./pages/PortalClientes.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    // Agente também entra (marca); aplicar no ADVBOX só o admin — o backend barra.
    path: frontendURL('accounts/:accountId/ramon/conferencia-de-fases'),
    name: 'ramon_conferencia_fases',
    component: () => import('./pages/ConferenciaFases.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    // Admin ou time `advogados`: o backend decide (401 = "sem acesso" na tela).
    path: frontendURL('accounts/:accountId/ramon/protocolos'),
    name: 'ramon_protocolos',
    component: () => import('./pages/Protocolos.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/protocolos/:peticaoId'),
    name: 'ramon_protocolo',
    component: () => import('./pages/Protocolos.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/relatorios'),
    name: 'ramon_relatorios',
    component: () => import('./pages/Relatorios.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    // Link só de leitura da TV (RS-22): o admin gera ou revoga; o placar mesmo é /tv (standalone).
    path: frontendURL('accounts/:accountId/ramon/tv'),
    name: 'ramon_tv_link',
    component: () => import('./pages/TvLink.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/bi-escritorio'),
    name: 'ramon_bi_escritorio',
    component: () => import('./pages/BiEscritorio.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
  {
    path: frontendURL('accounts/:accountId/ramon/validacao-apto'),
    name: 'ramon_validacao_apto',
    redirect: paraFila('para_validar'),
  },
  {
    // Agente também entra: o backend só devolve o próprio extrato.
    path: frontendURL('accounts/:accountId/ramon/extrato'),
    name: 'ramon_extrato',
    component: () => import('./pages/Extrato.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    // Agente também entra: o backend só devolve a própria linha.
    path: frontendURL('accounts/:accountId/ramon/painel-do-time'),
    name: 'ramon_painel_time',
    component: () => import('./pages/PainelTime.vue'),
    meta: { permissions: ['administrator', 'agent'], world: 'intranet' },
  },
  {
    // Nosso SLA (GL-17): % no prazo, estourados e minutos por caixa. Só admin, como o backend.
    path: frontendURL('accounts/:accountId/ramon/sla'),
    name: 'ramon_sla',
    component: () => import('./pages/Sla.vue'),
    meta: { permissions: ['administrator'], world: 'intranet' },
  },
];
