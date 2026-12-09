// Quadro de fluxos (B2): catálogo do que o motor da B1 executa
// (Ramon::Fluxos::Grafo::GATILHOS / TIPOS_PASSO) e as operações puras do
// quadro. Desenho salvo = { nos: [{id, tipo, config, posicao}], setas: [{de, saida, para}] }.

const K = 'CAPTAIN_RAMON.FLUXOS';

export const GATILHOS = [
  {
    tipo: 'conversa_criada',
    icone: 'i-lucide-message-square-plus',
    alvo: 'conversa',
  },
  {
    tipo: 'mensagem_recebida',
    icone: 'i-lucide-message-square',
    alvo: 'conversa',
  },
  {
    tipo: 'conversa_resolvida',
    icone: 'i-lucide-circle-check-big',
    alvo: 'conversa',
  },
  { tipo: 'conversa_reaberta', icone: 'i-lucide-rotate-ccw', alvo: 'conversa' },
  {
    tipo: 'conversa_atribuida',
    icone: 'i-lucide-user-round-check',
    alvo: 'conversa',
  },
  { tipo: 'lead_criado', icone: 'i-lucide-user-plus', alvo: 'lead' },
  {
    tipo: 'lead_mudou_etapa',
    icone: 'i-lucide-git-commit-horizontal',
    alvo: 'lead',
  },
  { tipo: 'lead_ganho', icone: 'i-lucide-trophy', alvo: 'lead' },
  { tipo: 'lead_perdido', icone: 'i-lucide-circle-x', alvo: 'lead' },
  { tipo: 'reuniao_marcada', icone: 'i-lucide-calendar-check', alvo: 'lead' },
  { tipo: 'reuniao_cancelada', icone: 'i-lucide-calendar-x', alvo: 'lead' },
  { tipo: 'reuniao_na_agenda', icone: 'i-lucide-calendar-clock', alvo: 'lead' },
  { tipo: 'contrato_assinado', icone: 'i-lucide-signature', alvo: 'lead' },
  { tipo: 'contrato_recusado', icone: 'i-lucide-file-x', alvo: 'lead' },
  { tipo: 'documento_recebido', icone: 'i-lucide-file-input', alvo: 'lead' },
  { tipo: 'evento_advbox', icone: 'i-lucide-scale', alvo: 'lead' },
  { tipo: 'lead_parado', icone: 'i-lucide-timer-off', alvo: 'lead' },
  { tipo: 'relogio', icone: 'i-lucide-alarm-clock', alvo: 'lead' },
  { tipo: 'manual', icone: 'i-lucide-hand', alvo: 'lead' },
  { tipo: 'horario_conta', icone: 'i-lucide-building-2', alvo: 'conta' },
  { tipo: 'nota_escrita', icone: 'i-lucide-sticky-note', alvo: 'conversa' },
  // B5-externos: o alvo é o registro do evento, não lead nem conversa (o "Testar com um lead" não serve)
  { tipo: 'assinatura_painel', icone: 'i-lucide-pen-line', alvo: 'outro' },
  { tipo: 'documento_painel', icone: 'i-lucide-file-up', alvo: 'outro' },
  { tipo: 'chegada_cliente', icone: 'i-lucide-door-open', alvo: 'outro' },
  { tipo: 'reuniao_gravada', icone: 'i-lucide-mic', alvo: 'outro' },
  { tipo: 'peca_publicada', icone: 'i-lucide-image-up', alvo: 'outro' },
  { tipo: 'peca_mudou_status', icone: 'i-lucide-images', alvo: 'outro' },
];
export const gatilhoInfo = tipo => GATILHOS.find(g => g.tipo === tipo);

// cor = chave de COR_PASSO (a do nó e a da paleta); rascunho = selo "sai como rascunho".
// Cor e ícone por tipo moram só aqui; corDoPasso/iconeDoPasso só tratam o que varia com a config.
export const PASSOS = {
  gatilho: { grupo: null, icone: 'i-lucide-zap', cor: 'gatilho' },
  se: { grupo: 'CONDICAO', icone: 'i-lucide-filter', cor: 'condicao' },
  escolha: { grupo: 'CONDICAO', icone: 'i-lucide-git-fork', cor: 'condicao' },
  rascunho_texto: {
    grupo: 'MENSAGEM',
    icone: 'i-lucide-send',
    cor: 'mensagem',
    rascunho: true,
  },
  acao_chatwoot: { grupo: 'CONVERSA', icone: 'i-lucide-tag', cor: 'etapa' },
  nota_privada: {
    grupo: 'CONVERSA',
    icone: 'i-lucide-sticky-note',
    cor: 'mensagem',
  },
  mover_etapa: { grupo: 'LEAD', icone: 'i-lucide-kanban', cor: 'etapa' },
  criar_tarefa: { grupo: 'LEAD', icone: 'i-lucide-list-todo', cor: 'esperar' },
  avisar_sino: { grupo: 'AVISAR', icone: 'i-lucide-bell', cor: 'mensagem' },
  avisar_push: {
    grupo: 'AVISAR',
    icone: 'i-lucide-smartphone',
    cor: 'mensagem',
  },
  perguntar_ia: {
    grupo: 'IA',
    icone: 'i-lucide-message-circle-question',
    cor: 'ia',
  },
  rascunho_ia: {
    grupo: 'IA',
    icone: 'i-lucide-sparkles',
    cor: 'ia',
    rascunho: true,
  },
  rodar_skill: { grupo: 'IA', icone: 'i-lucide-wand-sparkles', cor: 'ia' },
  trocar_responsavel: {
    grupo: 'LEAD',
    icone: 'i-lucide-user-round-cog',
    cor: 'atribuir',
  },
  preencher_campo: {
    grupo: 'LEAD',
    icone: 'i-lucide-text-cursor-input',
    cor: 'etapa',
  },
  registrar_atividade: {
    grupo: 'LEAD',
    icone: 'i-lucide-history',
    cor: 'esperar',
  },
  apagar_reuniao: {
    grupo: 'LEAD',
    icone: 'i-lucide-calendar-x',
    cor: 'esperar',
  },
  rotina: { grupo: 'LEAD', icone: 'i-lucide-package-check', cor: 'esperar' },
  registrar_retomada: {
    grupo: 'LEAD',
    icone: 'i-lucide-repeat',
    cor: 'esperar',
  },
  advbox: { grupo: 'INTEGRACOES', icone: 'i-lucide-scale', cor: 'esperar' },
  webhook: { grupo: 'INTEGRACOES', icone: 'i-lucide-webhook', cor: 'esperar' },
  esperar: { grupo: 'CONTROLE', icone: 'i-lucide-hourglass', cor: 'esperar' },
  parar: { grupo: 'CONTROLE', icone: 'i-lucide-octagon-x', cor: 'esperar' },
};
export const TIPOS_PASSO = Object.keys(PASSOS).filter(t => t !== 'gatilho');

// "+ Adicionar passo": tudo que o motor roda (B1 + B2b).
export const PALETA = [
  {
    grupo: 'CONDICAO',
    itens: [
      { chave: 'se', tipo: 'se' },
      { chave: 'escolha', tipo: 'escolha' },
    ],
  },
  {
    grupo: 'MENSAGEM',
    itens: [{ chave: 'rascunho_texto', tipo: 'rascunho_texto' }],
  },
  {
    grupo: 'CONVERSA',
    itens: [
      {
        chave: 'etiqueta',
        tipo: 'acao_chatwoot',
        config: { acoes: [{ action_name: 'add_label', action_params: [] }] },
      },
      {
        chave: 'atribuir',
        tipo: 'acao_chatwoot',
        config: { acoes: [{ action_name: 'assign_agent', action_params: [] }] },
      },
      { chave: 'acao_chatwoot', tipo: 'acao_chatwoot' },
      { chave: 'nota_privada', tipo: 'nota_privada' },
    ],
  },
  {
    grupo: 'LEAD',
    itens: [
      { chave: 'mover_etapa', tipo: 'mover_etapa' },
      { chave: 'criar_tarefa', tipo: 'criar_tarefa' },
      { chave: 'trocar_responsavel', tipo: 'trocar_responsavel' },
      { chave: 'preencher_campo', tipo: 'preencher_campo' },
      { chave: 'registrar_atividade', tipo: 'registrar_atividade' },
      { chave: 'apagar_reuniao', tipo: 'apagar_reuniao' },
      { chave: 'registrar_retomada', tipo: 'registrar_retomada' },
      { chave: 'rotina', tipo: 'rotina' },
    ],
  },
  {
    grupo: 'IA',
    itens: [
      { chave: 'perguntar_ia', tipo: 'perguntar_ia' },
      { chave: 'rascunho_ia', tipo: 'rascunho_ia' },
      { chave: 'rodar_skill', tipo: 'rodar_skill' },
    ],
  },
  {
    grupo: 'INTEGRACOES',
    itens: [
      { chave: 'advbox', tipo: 'advbox' },
      { chave: 'webhook', tipo: 'webhook' },
    ],
  },
  {
    grupo: 'AVISAR',
    itens: [
      { chave: 'avisar_sino', tipo: 'avisar_sino' },
      { chave: 'avisar_push', tipo: 'avisar_push' },
    ],
  },
  {
    grupo: 'CONTROLE',
    itens: [
      { chave: 'esperar', tipo: 'esperar' },
      { chave: 'parar', tipo: 'parar' },
    ],
  },
];

// Ações nativas editáveis na tela (parametro = que formulário abre).
// Mensagem ao cliente/transcript/webhook nunca (Grafo::PROIBIDAS_CHATWOOT);
// nota privada e "mudar status" já têm passo próprio / resolver-abrir-pendente.
export const ACOES_CHATWOOT = [
  { nome: 'add_label', parametro: 'etiquetas' },
  { nome: 'remove_label', parametro: 'etiquetas' },
  { nome: 'assign_agent', parametro: 'pessoa' },
  { nome: 'remove_assigned_agent', parametro: null },
  { nome: 'assign_team', parametro: 'time' },
  { nome: 'remove_assigned_team', parametro: null },
  { nome: 'change_priority', parametro: 'prioridade' },
  { nome: 'resolve_conversation', parametro: null },
  { nome: 'open_conversation', parametro: null },
  { nome: 'pending_conversation', parametro: null },
  { nome: 'snooze_conversation', parametro: null },
  { nome: 'mute_conversation', parametro: null },
  { nome: 'send_email_to_team', parametro: 'email_time' },
];
// = Grafo.permitidas_chatwoot (o que a regra nativa aceita, menos as proibidas)
export const CHATWOOT_PERMITIDAS = [
  ...ACOES_CHATWOOT.map(a => a.nome),
  'change_status',
  'add_private_note',
  'add_sla',
];
export const PRIORIDADES = ['urgent', 'high', 'medium', 'low', 'nil'];
// = handlers do Ramon::AdvboxEventProcessor::RULES (chave do filtro do gatilho evento_advbox)
export const REGRAS_ADVBOX = [
  'contrato_fechado',
  'requerimento_protocolado',
  'indeferimento',
  'decisao',
  'exigencia',
  'reativacao_futura',
  'exito',
  'marco',
  'concessao',
  'arquivado',
];
// Fluxos do sistema (B3, db/seeds/ramon/fluxos/sistema/*.json): grupos da aba "Do sistema"
// na ordem da tela, e o selo de quem sai para fora sem uma pessoa no meio.
export const GRUPOS_SISTEMA = [
  'leads_conversas',
  'contrato_documentos',
  'painel_cliente',
  'rotinas_relatorios',
  'instagram',
];
export const ALCANCES = ['fala_com_cliente', 'publica'];
export const PAPEIS = ['sdr', 'closer']; // Ramon::Papeis::COLUNA

// Ramon::Fluxos::Contexto#dados — o que o {chave} dos textos e as condições enxergam.
export const VARIAVEIS = [
  'nome',
  'nome_completo',
  'telefone',
  'responsavel',
  'etapa',
  'tese',
  'origem',
  'canal',
  'prioridade',
  'caixa',
  'status',
  'texto',
  'documentos_faltantes',
  'resposta_ia',
  'quando',
  'regra',
  'documento',
  'evento',
  'titulo',
  'titulo_tarefa',
  'resumo',
  'resumo_antes',
  'primeiro_nome',
  'hoje',
  'sla_minutos',
  'escalada_minutos',
  'tentativa',
  'dias_parado',
];
export const CAMPOS = [
  'etapa',
  'tese',
  'origem',
  'canal',
  'prioridade',
  'responsavel',
  'caixa',
  'status',
  'etiquetas',
  'valor',
  'texto',
  'nome',
  'telefone',
  'documentos_completos',
  'regra',
  'evento',
  'reuniao_de_pe',
  'horario_passou',
  'primeira_resposta',
];
export const OPERADORES = [
  'igual',
  'diferente',
  'contem',
  'nao_contem',
  'maior',
  'menor',
  'existe',
  'vazio',
  'em_horario_comercial',
];
export const SEM_VALOR = ['existe', 'vazio', 'em_horario_comercial'];
export const TIPOS_TAREFA = ['follow_up', 'document', 'meeting', 'other']; // LeadTask::KINDS
// = Ramon::Fluxos::Passos::Lead::TIPOS_ATIVIDADE (as de reunião aparecem como as do código)
export const TIPOS_ATIVIDADE = [
  'fluxo',
  'meeting_scheduled',
  'meeting_rescheduled',
  'meeting_cancelled',
  'advbox_contrato_fechado',
  'advbox_inss_protocolado',
  'advbox_indeferido',
  'advbox_decisao',
  'advbox_exigencia',
  'advbox_reativacao_futura',
  'advbox_exito',
  'advbox_marco',
  'advbox_concessao',
  'advbox_arquivado',
];
// Rotinas prontas do hub (= Ramon::Fluxos::Passos::Rotina::ROTINAS): nome → alvo ('conta' | 'lead' | 'outro')
export const ROTINAS_INFO = [
  ...[
    'dossie_passagem',
    'pesquisa_nps',
    'pesquisa_nps_exito',
    'abrir_caso_advbox',
    'concluir_tarefas',
  ].map(chave => ({ chave, alvo: 'lead' })),
  { chave: 'resumo_do_dia', alvo: 'conta' },
  { chave: 'escalar_chegada', alvo: 'outro' },
];
export const ROTINAS = ROTINAS_INFO.map(r => r.chave);
export const rotinaAlvo = chave =>
  ROTINAS_INFO.find(r => r.chave === chave)?.alvo;
// = Ramon::Fluxos::HorarioConta::SEM_LEAD_ALVOS: alvos sem lead ('conta' | 'outro'); lead e conversa = um grupo só
export const semLead = alvo => ['conta', 'outro'].includes(alvo);
const grupoDoAlvo = alvo => (semLead(alvo) ? alvo : 'lead');
// o select do passo: só as rotinas do mesmo alvo do gatilho (conta, evento de fora do funil, ou lead/conversa)
export const rotinasPara = alvo =>
  ROTINAS_INFO.filter(r => grupoDoAlvo(r.alvo) === grupoDoAlvo(alvo)).map(
    r => r.chave
  );
// = Ramon::Fluxos::HorarioConta::PASSOS — o que roda sem lead (Horário da conta e gatilhos de fora do funil)
export const PASSOS_CONTA = [
  'se',
  'escolha',
  'esperar',
  'parar',
  'avisar_push',
  'rotina',
];
export const UNIDADES = ['minutos', 'horas', 'dias'];
// Ramon::Fluxos::Horario (B4.2): janela padrão quando o passo não tem a sua (0 = domingo)
export const JANELA_PADRAO = { dias: [1, 2, 3, 4, 5], inicio: 8, fim: 18 };
// = Ramon::Expediente (seg–sex, 07h–21h): o calendário único dos avisos de SLA ('calendario' => 'expediente').
export const JANELA_EXPEDIENTE = { dias: [1, 2, 3, 4, 5], inicio: 7, fim: 21 };

const copia = obj => JSON.parse(JSON.stringify(obj));

const CONFIG_INICIAL = {
  se: {
    juncao: 'e',
    condicoes: [{ campo: 'etapa', operador: 'igual', valor: '' }],
  },
  escolha: {
    campo: 'tese',
    casos: [
      { chave: 'c1', rotulo: '', valores: [] },
      { chave: 'c2', rotulo: '', valores: [] },
    ],
  },
  esperar: { quantidade: 1, unidade: 'dias' },
  criar_tarefa: { titulo: '', tipo: 'other', prazo_dias: 1 },
  acao_chatwoot: { acoes: [] },
  advbox: { acao: 'tarefa', prazo_dias: 1 },
  trocar_responsavel: { papel: 'closer' },
};
export const configInicial = tipo => copia(CONFIG_INICIAL[tipo] || {});

export const saidasDe = (tipo, config = {}) => {
  if (['parar', 'webhook'].includes(tipo)) return [];
  if (['se', 'perguntar_ia'].includes(tipo)) return ['sim', 'nao'];
  if (tipo === 'escolha')
    return [...(config.casos || []).map(c => c.chave), 'outro'];
  return ['s'];
};

export const idSeta = (de, saida) => `${de}:${saida}`;

const numero = id => Number(String(id).replace(/\D/g, '')) || 0;
export const novaChave = casos =>
  `c${Math.max(0, ...casos.map(c => numero(c.chave))) + 1}`;
export const proximoId = nodes =>
  `n${Math.max(0, ...nodes.map(n => numero(n.id))) + 1}`;

// Medidas do nó (mockup): nó 440, ramo compacto 204, +32 de stub/tique até o ramo.
export const LARGURA_NO = 440;
export const LARGURA_NO_ANTIGA = 212;
export const LARGURA_RAMO = 204;
export const DESVIO_RAMO = LARGURA_NO + 32;
export const ESPACO_Y = 196; // nó mais alto (mensagem 118) + conector 56 + rótulo 22
export const ESPACO_RAMO = 82; // nó compacto 54 + 28
export const ALTURA_RAMO = 54; // nó compacto (min-h)
export const FOLGA_RAMO = 28; // vão entre ramos empilhados
export const CENTRO_RAMO_Y = 38; // do topo do pai ao meio da pilha de ramos
export const ALTURA_NO_PADRAO = 76; // altura de um nó cheio, antes de medido
export const STUB_LADO = 16; // saída lateral: tique antes de descer ao ramo
export const VAO_MINIMO_MAIS = 40; // vão vertical mínimo para caber o "+" do conector

// prompt 6.4: x × 440/212 só no front; o próximo save grava escalado, sem migração
export const paraVueFlow = ({
  nos = [],
  setas = [],
  largura_no: largura,
} = {}) => {
  const k = largura === LARGURA_NO ? 1 : LARGURA_NO / LARGURA_NO_ANTIGA;
  return {
    nodes: nos.map(no => ({
      id: no.id,
      type: 'passo',
      position: {
        x: Math.round((no.posicao?.x ?? 0) * k),
        y: no.posicao?.y ?? 0,
      },
      data: { tipo: no.tipo, config: no.config ?? {} },
      deletable: no.tipo !== 'gatilho',
    })),
    edges: setas.map(seta => ({
      id: idSeta(seta.de, seta.saida),
      source: seta.de,
      sourceHandle: seta.saida,
      target: seta.para,
      targetHandle: 'e',
    })),
  };
};

export const deVueFlow = (nodes, edges) => {
  const saidas = Object.fromEntries(
    nodes.map(n => [n.id, saidasDe(n.data.tipo, n.data.config)])
  );
  return {
    largura_no: LARGURA_NO,
    nos: nodes.map(n => ({
      id: n.id,
      tipo: n.data.tipo,
      config: n.data.config,
      posicao: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
    })),
    // porta que sumiu (caso apagado do escolha) leva a seta junto
    setas: edges
      .filter(e => saidas[e.source]?.includes(e.sourceHandle))
      .map(e => ({ de: e.source, saida: e.sourceHandle, para: e.target })),
  };
};

export const alcancaveis = (setas, inicio) => {
  const vistos = new Set();
  const fila = [inicio];
  while (fila.length) {
    const id = fila.shift();
    if (!vistos.has(id)) {
      vistos.add(id);
      fila.push(...setas.filter(s => s.de === id).map(s => s.para));
    }
  }
  return vistos;
};

// Nova seta: troca a que já saía da mesma porta; recusa o próprio passo e laço (D2: sem laços).
export const ligar = (edges, { source, sourceHandle, target }) => {
  if (source === target) return null;
  const outras = edges.filter(
    e => !(e.source === source && e.sourceHandle === sourceHandle)
  );
  const setas = outras.map(e => ({ de: e.source, para: e.target }));
  if (alcancaveis(setas, target).has(source)) return null;
  return [
    ...outras,
    {
      id: idSeta(source, sourceHandle),
      source,
      sourceHandle,
      target,
      targetHandle: 'e',
    },
  ];
};

// 'eixo' = a 1ª saída (desce pelo eixo); as demais saem para o lado
export const ladoDaSaida = (tipo, config, saida) =>
  saidasDe(tipo, config)[0] === saida ? 'eixo' : 'lado';

const novoNo = (nodes, { tipo, config }, position) => ({
  id: proximoId(nodes),
  type: 'passo',
  position,
  data: { tipo, config: config ? copia(config) : configInicial(tipo) },
  deletable: true,
});

export const adicionarPasso = (nodes, edges, item, selecionadoId) => {
  const pai = nodes.find(n => n.id === selecionadoId);
  const base =
    pai ||
    nodes.reduce((a, n) => (n.position.y > a.position.y ? n : a), nodes[0]);
  const saidas = pai ? saidasDe(pai.data.tipo, pai.data.config) : [];
  const livre = saidas.find(
    s => !edges.some(e => e.source === pai.id && e.sourceHandle === s)
  );
  let position = { x: 0, y: 0 }; // quadro vazio (sem nem o gatilho): entra na origem
  if (base) position = { x: base.position.x, y: base.position.y + ESPACO_Y };
  if (livre && ladoDaSaida(pai.data.tipo, pai.data.config, livre) === 'lado') {
    const laterais = saidas.slice(1);
    const k = laterais.length;
    position = {
      x: pai.position.x + DESVIO_RAMO,
      y:
        pai.position.y +
        CENTRO_RAMO_Y -
        (k * ALTURA_RAMO + (k - 1) * FOLGA_RAMO) / 2 +
        laterais.indexOf(livre) * ESPACO_RAMO,
    };
  }
  const no = novoNo(nodes, item, position);
  return {
    nodes: [...nodes, no],
    edges: livre
      ? [
          ...edges,
          {
            id: idSeta(pai.id, livre),
            source: pai.id,
            sourceHandle: livre,
            target: no.id,
            targetHandle: 'e',
          },
        ]
      : edges,
    id: no.id,
  };
};

// Seta A→B vira A→N (mesma porta) + N→B (1ª saída de N); N entra no lugar de B.
// ponytail: desce tudo que B alcança; ramo que reencontra o eixo desce junto (aceito)
export const inserirNaSeta = (nodes, edges, item, setaId) => {
  const seta = edges.find(e => e.id === setaId);
  if (item.tipo === 'gatilho') return null; // o gatilho é único
  const alvo = seta && nodes.find(n => n.id === seta.target);
  if (!alvo) return null;
  const config = item.config ?? configInicial(item.tipo);
  const saida = saidasDe(item.tipo, config)[0];
  if (!saida) return null;
  const no = novoNo(nodes, item, { ...alvo.position });
  const descem = alcancaveis(deVueFlow(nodes, edges).setas, alvo.id);
  const aresta = (source, sourceHandle, target) => ({
    id: idSeta(source, sourceHandle),
    source,
    sourceHandle,
    target,
    targetHandle: 'e',
  });
  return {
    nodes: [
      ...nodes.map(n =>
        descem.has(n.id)
          ? { ...n, position: { ...n.position, y: n.position.y + ESPACO_Y } }
          : n
      ),
      no,
    ],
    edges: [
      ...edges.filter(e => e.id !== setaId),
      { ...seta, target: no.id },
      aresta(no.id, saida, alvo.id),
    ],
    id: no.id,
  };
};

export const duplicarPasso = (nodes, id) => {
  const original = nodes.find(n => n.id === id);
  // o gatilho é único no fluxo: não se duplica
  if (!original || original.data.tipo === 'gatilho') return { nodes, id };
  const novoId = proximoId(nodes);
  const novo = {
    id: novoId,
    type: 'passo',
    position: { x: original.position.x + 40, y: original.position.y + 40 },
    data: copia(original.data),
    deletable: true,
  };
  return { nodes: [...nodes, novo], id: novoId };
};

export const trocarConfig = (nodes, id, config) =>
  nodes.map(n => (n.id === id ? { ...n, data: { ...n.data, config } } : n));

// Caso apagado do escolha: a seta da porta que sumiu sai do quadro na hora.
export const podarSetas = (edges, no) => {
  const s = saidasDe(no.data.tipo, no.data.config);
  return edges.filter(e => e.source !== no.id || s.includes(e.sourceHandle));
};

// Mensagens do Grafo#erros que apontam passo: "Passo n3: …", "Passo n3 (Se) …", "Passo n3 não …".
export const idDoErro = msg => /^Passo (\S+?)(?::|\s|$)/.exec(msg)?.[1] ?? null;

export const caminhoAceso = (trilha = [], { setas = [] } = {}) => {
  const ids = new Set();
  trilha.forEach((linha, i) => {
    const prox = trilha[i + 1];
    const seta =
      prox &&
      setas.find(
        s => s.de === linha.no && s.saida === linha.saida && s.para === prox.no
      );
    if (seta) ids.add(idSeta(seta.de, seta.saida));
  });
  return { nos: new Set(trilha.map(l => l.no)), setas: ids };
};

const FORMATO = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});
export const quando = iso =>
  iso ? FORMATO.format(new Date(iso)).replace(',', '') : '';

const FORMATO_HORA = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
export const horaSegundos = iso =>
  iso ? FORMATO_HORA.format(new Date(iso)) : '';

const FORMATO_DIA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
});
// Início e fim da execução; em dias diferentes todos levam a data. Sem data = ''.
export const intervaloExecucao = (inicio, fim) => {
  const dia = iso => (iso ? FORMATO_DIA.format(new Date(iso)) : '');
  const outroDia = dia(inicio) !== dia(fim);
  const com = iso => `${dia(iso)} ${horaSegundos(iso)}`.trim();
  const soHora = outroDia
    ? { inicio: com(inicio), fim: com(fim) }
    : { inicio: horaSegundos(inicio), fim: horaSegundos(fim) };
  return {
    comData: { inicio: com(inicio), fim: outroDia ? com(fim) : soHora.fim },
    soHora,
  };
};

// Uma linha de resumo para a lista de execuções (painel sem passo selecionado).
export const resumoDaExecucao = ex => {
  const trilha = ex.trilha || [];
  if (ex.status === 'falhou') {
    const l = trilha.filter(x => x.erro).pop();
    if (l) return { chave: 'FALHOU_EM', no: l.no, tipo: l.tipo };
  }
  if (ex.status === 'concluida')
    return { chave: 'CONCLUIDA', n: trilha.length };
  if (ex.status === 'esperando' && ex.retomar_em)
    return { chave: 'ESPERANDO', quando: ex.retomar_em };
  return { chave: 'STATUS', status: ex.status };
};

// Chave "Ativa" do cabeçalho (P16): com versão no ar liga/desliga a versão; o erro do rascunho não trava.
// Sem versão fica travada; o rótulo vira "Corrija N passos" quando há erro. `titulo` é chave i18n sob FLUXOS.
export const estadoDaChave = ({ versao, ativo, nErros }) => {
  if (versao)
    return {
      desabilitada: false,
      rotulo: ativo ? 'ATIVA' : 'DESLIGADA',
      titulo: null,
      corrija: false,
    };
  if (nErros)
    return {
      desabilitada: true,
      rotulo: nErros === 1 ? 'CORRIJA_UM' : 'CORRIJA',
      titulo: 'EDITOR.CHAVE_BLOQUEADA',
      corrija: true,
    };
  return {
    desabilitada: true,
    rotulo: 'ATIVA',
    titulo: 'PUBLIQUE_ANTES',
    corrija: false,
  };
};

// ---- leitura do quadro (P16): seções, nó compacto, cor/ícone/título, geometria do conector ----

// nome do caso do escolha (sem nome, a chave)
export const rotuloDoCaso = (config, chave) =>
  (config?.casos || []).find(c => c.chave === chave)?.rotulo || chave;

// Seção de cada passo pela seta que chega; busca em profundidade (pré-ordem), eixo primeiro.
// Passo que nenhuma seta alcança fica fora do mapa.
export const secoesDoQuadro = (nodes, edges) => {
  const { nos, setas } = deVueFlow(nodes, edges);
  const porId = new Map(nos.map(n => [n.id, n]));
  const secoes = new Map();
  const gatilho = nos.find(n => n.tipo === 'gatilho');
  if (!gatilho) return secoes;
  let ordem = 0;
  const pilha = [{ id: gatilho.id }];
  while (pilha.length) {
    const { id, de, saida } = pilha.pop();
    if (!secoes.has(id)) {
      const no = porId.get(id);
      const saidas = saidasDe(no.tipo, no.config);
      const pai = de && porId.get(de);
      const lateral =
        !!pai && ladoDaSaida(pai.tipo, pai.config, saida) === 'lado';
      const info = {};
      if (!de) info.secao = 'QUANDO';
      else if (saida === 'nao') info.secao = 'SENAO';
      else if (saida === 'outro') info.secao = 'OUTRO';
      else if (lateral) {
        info.secao = 'CASO';
        info.rotulo = rotuloDoCaso(pai.config, saida);
      } else if (no.tipo === 'gatilho') info.secao = 'QUANDO';
      else if (['se', 'perguntar_ia'].includes(no.tipo)) info.secao = 'SE';
      else if (no.tipo === 'escolha') info.secao = 'ESCOLHA';
      else {
        info.secao = 'ENTAO';
        ordem += 1;
        info.n = ordem;
      }
      const saiu = setas.some(x => x.de === id);
      info.compacto = lateral && !saiu;
      secoes.set(id, info);
      saidas
        .map(sd => setas.find(x => x.de === id && x.saida === sd))
        .filter(Boolean)
        .reverse()
        .forEach(x => pilha.push({ id: x.para, de: id, saida: x.saida }));
    }
  }
  return secoes;
};

const ICONE_PADRAO = 'i-lucide-circle';
const ATRIBUIR = ['assign_agent', 'assign_team'];
const primeiraAcao = config => config?.acoes?.[0]?.action_name;

export const corDoPasso = (tipo, config) => {
  if (tipo === 'acao_chatwoot' && ATRIBUIR.includes(primeiraAcao(config)))
    return 'atribuir';
  return PASSOS[tipo]?.cor ?? 'esperar';
};

export const COR_PASSO = {
  gatilho: 'text-[rgb(var(--ramon-no-gatilho))]',
  condicao: 'text-[rgb(var(--ramon-no-condicao))]',
  mensagem: 'text-[rgb(var(--ramon-no-mensagem))]',
  etapa: 'text-[rgb(var(--ramon-no-etapa))]',
  atribuir: 'text-[rgb(var(--ramon-no-atribuir))]',
  esperar: 'text-[rgb(var(--ramon-no-esperar))]',
  ia: 'bg-n-ia text-[rgb(var(--ramon-ia-robo))]',
};

// bloco do ícone (nó, painel, paleta): fundo + cor do tipo; a IA traz o seu próprio fundo
export const classeBlocoIcone = cor =>
  cor === 'ia' ? COR_PASSO.ia : `bg-n-sunken ${COR_PASSO[cor]}`;

export const iconeDoPasso = (tipo, config) => {
  if (tipo === 'gatilho')
    return gatilhoInfo(config?.tipo)?.icone ?? PASSOS.gatilho.icone;
  const acao = primeiraAcao(config);
  if (tipo === 'acao_chatwoot') {
    if (ATRIBUIR.includes(acao)) return 'i-lucide-user-plus';
    if (['add_label', 'remove_label'].includes(acao)) return 'i-lucide-tag';
  }
  return PASSOS[tipo]?.icone ?? ICONE_PADRAO;
};

// caminho i18n sob CAPTAIN_RAMON.FLUXOS
export const chaveDoTipo = (tipo, config) => {
  if (tipo === 'gatilho')
    return gatilhoInfo(config?.tipo)
      ? `GATILHOS.${config.tipo}`
      : 'PASSOS.gatilho';
  if (tipo === 'acao_chatwoot' && config?.acoes?.length === 1)
    return `ACOES_CHATWOOT.${primeiraAcao(config)}`;
  return `PASSOS.${tipo}`;
};

// título do passo: nome dado > campo da condição única > nome do tipo.
// `t` = traduzir (vue-i18n); a regra mora aqui e Editor, Quadro e NoPasso só a chamam.
export const tituloDoPasso = (tipo, config, t) => {
  if (config?.rotulo) return config.rotulo;
  const unica = tipo === 'se' && config?.condicoes?.length === 1;
  const campo = unica && config.condicoes[0].campo;
  if (campo) return t(`${K}.CAMPOS.${campo}`);
  return t(`${K}.${chaveDoTipo(tipo, config)}`);
};

// rótulo da saída: sim/não/outro traduzidos; caso do escolha pelo nome
export const rotuloDaSaida = (config, saida, t) =>
  ['sim', 'nao', 'outro'].includes(saida)
    ? t(`${K}.SAIDAS.${saida}`)
    : rotuloDoCaso(config, saida);

// saída única e laterais do escolha: o "CASO · …"/"OUTRO" do nó já diz
export const mostraRotuloDaSaida = (tipo, config, saida) =>
  saidasDe(tipo, config).length > 1 &&
  !(tipo === 'escolha' && ladoDaSaida(tipo, config, saida) === 'lado');

// caixa = { x, y, largura, altura }
export const geometriaSeta = ({ origem, destino, lado }) => {
  const r = Math.round;
  if (lado === 'lado') {
    const x1 = origem.x + origem.largura;
    const y1 = origem.y + origem.altura / 2;
    const x2 = destino.x;
    const y2 = destino.y + destino.altura / 2;
    const d =
      y1 === y2
        ? `M ${r(x1)} ${r(y1)} L ${r(x2)} ${r(y2)}`
        : `M ${r(x1)} ${r(y1)} L ${r(x1 + STUB_LADO)} ${r(y1)} L ${r(x1 + STUB_LADO)} ${r(y2)} L ${r(x2)} ${r(y2)}`;
    return {
      d,
      meio: { x: r(x1 + STUB_LADO), y: r(y1) },
      rotulo: { x: r(x1 + 6), y: r(y1 - 18) },
      mais: false,
      pe: null,
    };
  }
  const x1 = origem.x + origem.largura / 2;
  const y1 = origem.y + origem.altura;
  const x2 = destino.x + destino.largura / 2;
  const y2 = destino.y;
  const ym = (y1 + y2) / 2;
  const d =
    x1 === x2
      ? `M ${r(x1)} ${r(y1)} L ${r(x2)} ${r(y2)}`
      : `M ${r(x1)} ${r(y1)} L ${r(x1)} ${r(ym)} L ${r(x2)} ${r(ym)} L ${r(x2)} ${r(y2)}`;
  return {
    d,
    meio: { x: r(x1), y: r(ym) },
    rotulo: { x: r(x1 + 20), y: r(ym) },
    mais: y2 - y1 >= VAO_MINIMO_MAIS,
    pe: { x: r(x2), y: r(y2) },
  };
};

// Limite por dia digitado: '' = sem limite (null); inteiro >= 1 = o número; resto = inválido (undefined).
export const valorDoLimite = texto => {
  const v = String(texto).trim();
  if (v === '') return null;
  return /^\d+$/.test(v) && Number(v) >= 1 ? Number(v) : undefined;
};

// Status da linha da lista. Nunca publicado = desligada: a lista não conhece o erro de configuração do rascunho.
export const statusDoFluxo = f => {
  if (f.falharam_24h) return 'erro';
  if (!f.ativo) return 'desligada';
  return f.modo === 'sombra' ? 'sombra' : 'ligada';
};

// "Última execução" da lista: relativo até 24 h, "ontem hh:mm", senão "dd/mm hh:mm" (fuso local).
export const formatoUltima = (iso, agora = new Date()) => {
  if (!iso) return { tipo: 'nunca' };
  const d = new Date(iso);
  const dois = n => String(n).padStart(2, '0');
  const hora = `${dois(d.getHours())}:${dois(d.getMinutes())}`;
  if (agora - d < 24 * 3600 * 1000) {
    // curto como o mockup: "há 4 min" / "há 16 h" (nunca "há cerca de 16 horas")
    const min = Math.max(1, Math.floor((agora - d) / 60000));
    return min < 60
      ? { tipo: 'relativo', hora, n: min, unidade: 'min' }
      : { tipo: 'relativo', hora, n: Math.floor(min / 60), unidade: 'h' };
  }
  const ontem = new Date(agora);
  ontem.setDate(ontem.getDate() - 1);
  if (d.toDateString() === ontem.toDateString()) return { tipo: 'ontem', hora };
  return {
    tipo: 'data',
    data: `${dois(d.getDate())}/${dois(d.getMonth() + 1)}`,
    hora,
  };
};
