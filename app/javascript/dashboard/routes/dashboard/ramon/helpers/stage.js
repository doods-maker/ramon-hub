// Fallback neutro (cinza puro, visual branco e preto 03/10/2026) para etapa sem cor.
export const DEFAULT_STAGE_COLOR = '#737373';

// SLA de 1º contato só alerta na etapa de entrada (menor position) e nunca em
// ganho/perda. Sem etapas carregadas, não há como saber: vale o alerta.
export const slaApplies = (stageId, stages) => {
  if (!stages?.length) return true;
  const entry = [...stages].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0)
  )[0];
  return entry.id === stageId && !entry.is_won && !entry.is_lost;
};

// Entrar no ganho pede valor e dispara a cascata; andar entre etapas de ganho
// (Fechado → Documentos → Jurídico) não é um ganho novo (ADR 0015).
export const entraNoGanho = (destino, origem) =>
  Boolean(destino?.is_won) && !origem?.is_won;

// Ganho que pula Documentos (decisão 07/11): entrar no ganho por outra etapa
// que não Documentos quando o ganho cairia em Documentos — o mesmo critério do
// Ramon::EtapaDeGanho.entrada: chave ligada (ligada = etapa_documentos do
// lead_config), a etapa existe, tese marcada "passa pela etapa Documentos" e o
// lead tem checklist de documentos. A coluna escolhida vale, mas pede o motivo
// (vai para as notas do lead). Chave desligada: nada muda.
export const DOCUMENTOS = 'fase-documentos';
// label da etapa Assinatura, igual a `Ramon::EtapaAssinatura::LABEL`
export const ASSINATURA = 'fase-assinatura';
// label da etapa Jurídico, igual a `Ramon::EtapaDeGanho::JURIDICO`
export const JURIDICO = 'fase-juridico';
// Ganho/perdido que some do Funil depois de 90 dias, como no
// `Ramon::LeadRadar#closed_window`: Documentos e Jurídico são trabalho em
// andamento e ficam.
export const someNaJanela = etapa =>
  Boolean(etapa?.is_won || etapa?.is_lost) &&
  ![DOCUMENTOS, JURIDICO].includes(etapa.label);
export const pulaDocumentos = (destino, origem, lead, etapas, ligada) =>
  Boolean(ligada) &&
  entraNoGanho(destino, origem) &&
  destino.label !== DOCUMENTOS &&
  Boolean(lead?.thesis_passa_documentos) &&
  Number(lead?.docs_total) > 0 &&
  (etapas || []).some(e => e.label === DOCUMENTOS && e.is_won);

// Troca de etapa: o que ela dispara. Perda pede motivo, ganho pede valor, o
// resto grava direto. Reordenar dentro do Perdido não é perda nova.
export const tipoDaTroca = (destino, origem) => {
  if (destino?.is_lost && origem?.id !== destino.id) return 'perda';
  if (entraNoGanho(destino, origem)) return 'ganho';
  return 'direto';
};

// Ordem do cartão na coluna (FU-02, decisão 6a): sem ordem manual; vale no
// quadro, nas Raias e no desempate da Lista. Etapa aberta (e Documentos/
// Jurídico, trabalho em andamento): há mais tempo na etapa primeiro. Ganho
// final e perda (as que somem pela janela, someNaJanela): quem acabou de
// fechar primeiro. Sem data de entrada, no fim; empate pelo id.
const entrouEm = lead =>
  lead.stage_entered_at ? Date.parse(lead.stage_entered_at) : null;
export const ordemNaColuna = etapa => {
  const fechada = someNaJanela(etapa);
  return (a, b) => {
    const ta = entrouEm(a);
    const tb = entrouEm(b);
    if (ta !== tb) {
      if (ta == null) return 1;
      if (tb == null) return -1;
      return fechada ? tb - ta : ta - tb;
    }
    return a.id - b.id;
  };
};

// Cartão solto noutra coluna: entra já onde o servidor vai pô-lo (ele grava
// stage_entered_at = agora), sem pular quando a resposta chega. Cópia, sem
// tocar no lead do store.
export const entrarNaColuna = (leads, lead, etapa, agora) =>
  [
    ...leads.filter(l => l.id !== lead.id),
    { ...lead, stage_entered_at: new Date(agora).toISOString() },
  ].sort(ordemNaColuna(etapa));

export const ULTIMA_CHANCE = 'fase-ultima-chance';
const FECHADO = 'fase-fechado';

// Etapas na ordem do funil (posição, depois id), numa cópia.
export const porPosicao = etapas =>
  [...(etapas || [])].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0) || a.id - b.id
  );

// Barra do cartão do funil (D6): um segmento por etapa aberta + 1 para o ganho
// (Fechado/Documentos/Jurídico contam como um só). Atual de ganho = cheia;
// de perda ou desconhecida = vazia. Cor = a da etapa atual.
export const segmentosDaEsteira = (etapas, atualId) => {
  const ordenadas = porPosicao(etapas);
  const abertas = ordenadas.filter(e => !e.is_won && !e.is_lost);
  const total = abertas.length + (ordenadas.some(e => e.is_won) ? 1 : 0);
  const atual = ordenadas.find(e => e.id === atualId);
  let feitos = 0;
  if (atual?.is_won) feitos = total;
  else if (atual && !atual.is_lost) feitos = abertas.indexOf(atual) + 1;
  return { total, feitos, cor: atual?.color || DEFAULT_STAGE_COLOR };
};

// Espelho de Ramon::EtapaDeGanho.entrada: onde o ganho cai. Acha por label.
export const entradaNoGanho = (lead, etapas, ligada) => {
  const ordenadas = porPosicao(etapas);
  const ganhos = ordenadas.filter(e => e.is_won);
  const doc = ganhos.find(e => e.label === DOCUMENTOS);
  if (
    ligada &&
    lead?.thesis_passa_documentos &&
    Number(lead?.docs_total) > 0 &&
    doc
  )
    return doc;
  return ganhos.find(e => e.label === FECHADO) || ganhos[0] || null;
};

// Destino do "›" do cabeçalho. null = não há próxima.
export const proximaEtapa = (atual, etapas, lead, ligada) => {
  if (!atual || atual.is_lost) return null;
  const ordenadas = porPosicao(etapas);
  const depois = ordenadas.filter(
    e =>
      (e.position ?? 0) > (atual.position ?? 0) ||
      (e.position === atual.position && e.id > atual.id)
  );
  if (atual.is_won) return depois.find(e => e.is_won) || null;
  const aberta = depois.find(
    e => !e.is_won && !e.is_lost && e.label !== ULTIMA_CHANCE
  );
  if (aberta && atual.label !== ULTIMA_CHANCE) return aberta;
  return entradaNoGanho(lead, etapas, ligada);
};
