// Regras puras das telas do roteiro da IA (F2). O servidor confere de novo no salvar (Conferencia).

import { semAcento } from './texto';

export const TIPOS = ['sim_nao', 'escolha', 'numero', 'data', 'texto'];
export const ACOES = [
  'seguir',
  'ir_para',
  'desqualificar',
  'humano',
  'concluir',
];

// "Recebeu auxílio-doença?" → "recebeu_auxilio_doenca" (mesma regra do model: a-z, 0-9 e _).
export const slugChave = texto =>
  semAcento(texto)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);

export const textoParaLista = texto =>
  (texto || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);

export const listaParaTexto = lista => (lista || []).join(', ');

const porPosicao = (a, b) => a.position - b.position || a.id - b.id;

// thesisId null = passos comuns da conta.
export const passosDe = (todos, thesisId) =>
  (todos || []).filter(p => p.thesis_id === thesisId).sort(porPosicao);

// Para onde um passo pode apontar ("vai para", campos da calculadora): comum só alcança os comuns (roda em toda
// tese); passo da tese alcança os comuns e os da tese.
export const destinosDe = (todos, thesisId) =>
  thesisId === null
    ? passosDe(todos, null)
    : [...passosDe(todos, null), ...passosDe(todos, thesisId)];

// Sugestões do "quando" (datalist): com calculadora casa o resultado dela; senão os valores do tipo.
export const sugestoesQuando = (passo, calculadoras) => {
  const calc = calculadoras?.[passo.calculadora];
  if (calc) return [...calc.resultados, '*'];
  if (passo.tipo_resposta === 'sim_nao') return ['sim', 'nao', '*'];
  if (passo.tipo_resposta === 'escolha') return [...(passo.opcoes || []), '*'];
  return ['*'];
};

// Próximo id livre (s1, s2…): a IA cita o id nas respostas de texto livre; ids do seed (sim, nao) ficam.
export const novaSaida = saidas => {
  const usados = new Set((saidas || []).map(s => s.id));
  let n = (saidas || []).length + 1;
  while (usados.has(`s${n}`)) n += 1;
  return { id: `s${n}`, quando: '', acao: 'seguir' };
};

// Só os campos que a ação usa; motivo vazio em desqualificar/humano vai vazio para o model recusar com a mensagem.
export const limparSaida = saida => {
  const efeitos = Object.fromEntries(
    Object.entries(saida.efeitos || {}).filter(([, valor]) => valor)
  );
  return {
    id: saida.id,
    quando: (saida.quando || '').trim(),
    acao: saida.acao,
    ...(saida.acao === 'ir_para' ? { alvo: saida.alvo } : {}),
    ...(['desqualificar', 'humano'].includes(saida.acao)
      ? { motivo: (saida.motivo || '').trim() }
      : {}),
    ...(saida.acao === 'desqualificar' && saida.motivo_perda
      ? { motivo_perda: saida.motivo_perda }
      : {}),
    ...(saida.mensagem?.trim() ? { mensagem: saida.mensagem.trim() } : {}),
    ...(Object.keys(efeitos).length ? { efeitos } : {}),
  };
};

// campos = os da calculadora escolhida agora; sobras de uma calculadora anterior ficam de fora
export const payloadDoPasso = (rascunho, campos) => ({
  titulo: rascunho.titulo.trim(),
  chave: rascunho.chave,
  orientacao: rascunho.orientacao,
  sem_perguntar: !!rascunho.sem_perguntar,
  tipo_resposta: rascunho.tipo_resposta,
  opcoes:
    rascunho.tipo_resposta === 'escolha'
      ? textoParaLista(rascunho.opcoesTexto)
      : [],
  calculadora: rascunho.calculadora || '',
  calculadora_campos: rascunho.calculadora
    ? Object.fromEntries(
        Object.entries(rascunho.calculadora_campos || {}).filter(
          ([k, v]) => v && (campos || []).includes(k)
        )
      )
    : {},
  saidas: rascunho.saidas.map(limparSaida),
});

// ===== Tela Teses: o roteiro em fases e a prévia da conversa =====

// Passo comum que descobre a tese; com a tese definida o motor não pergunta (Ramon::Roteiro::ASSUNTO).
export const ASSUNTO = 'assunto';

const DO_INSS =
  /inss|beneficio|aposentad|invalidez|auxilio_doenca|contribuicao|vinculo|carteira_antes|regime|mais_de_120|desemprego|ja_recebe$|pediu|pedido|cadunico|cat_afastamento/;

// A ordem da tela é a ordem em que a IA pergunta. Os passos da tese se dividem uma vez só, no ponto que melhor separa
// a história do caso (antes) do que é com o INSS (depois).
export const fasesDo = (todos, thesisId) => {
  const daTese = passosDe(todos, thesisId);
  const peso = corte =>
    daTese.filter((p, i) => DO_INSS.test(p.chave) === i >= corte).length;
  const cortes = [...daTese.keys(), daTese.length];
  const corte = cortes.reduce((a, b) => (peso(b) > peso(a) ? b : a), 0);
  return [
    { nome: 'comeco', passos: passosDe(todos, null) },
    { nome: 'historia', passos: daTese.slice(0, corte) },
    { nome: 'inss', passos: daTese.slice(corte) },
  ].filter(fase => fase.passos.length);
};

const ICONES = [
  [/advogado|processo/, 'i-lucide-scale'],
  [/laudo|cadunico|cat_/, 'i-lucide-file-text'],
  [
    /inss|aposentad|auxilio|beneficio|pediu|pedido|ja_receb|invalidez/,
    'i-lucide-landmark',
  ],
  [
    /data|inicio|quando|nascimento|semanas|duracao|tempo|ultim|anos|diagnostico/,
    'i-lucide-calendar',
  ],
  [/renda|moradores|gastos|pagamento/, 'i-lucide-wallet'],
  [/sequela|doenca|deficiencia|historia|evento|nexo/, 'i-lucide-heart-pulse'],
  [/nome|quem|ajuda|sexo/, 'i-lucide-user'],
  [
    /trabalh|funcao|regime|carteira|desemprego|horario|ordens|saida/,
    'i-lucide-briefcase',
  ],
];
export const iconeDoPasso = passo =>
  ICONES.find(([regra]) => regra.test(passo.chave))?.[1] ||
  'i-lucide-message-circle-question';

// O que uma resposta pode causar neste passo: [{ nome, tom }]. Quem pede um exemplo antes de encerrar (passo.insiste)
// aparece como "insiste", não como "encerra".
export const marcasDo = passo => {
  const saidas = passo.saidas || [];
  const insiste = passo.insiste || [];
  const encerra = saidas.filter(s => s.acao === 'desqualificar');
  const tem = acao => saidas.some(s => s.acao === acao);
  return [
    encerra.some(s => !insiste.includes(s.id)) && {
      nome: 'ENCERRA',
      tom: 'ruby',
    },
    insiste.length && { nome: 'INSISTE', tom: 'amber' },
    tem('humano') && { nome: 'EQUIPE', tom: 'amber' },
    tem('ir_para') && { nome: 'MAIS', tom: 'blue' },
  ].filter(Boolean);
};

// Como a pergunta chega ao cliente. "frase" = o texto está pronto entre aspas na orientação; "resumo" = só se sabe o
// assunto, a IA escreve na hora; "falta" = costuma sair da conversa, só pergunta se faltar; "deduz" = nunca pergunta.
export const perguntaDo = passo => {
  const texto = passo.orientacao || '';
  if (passo.sem_perguntar) return { tipo: 'deduz', texto };
  const frase = texto.match(/["“]([^"“”]*\?[^"“”]*)["”]/);
  // entre aspas também vêm exemplos: do que a pessoa diz (assunto), de confirmação, com lacuna a preencher
  const exemplo =
    !frase ||
    passo.chave === ASSUNTO ||
    frase[1].includes('[') ||
    /confirm|exemplo/i.test(texto.slice(0, frase.index).slice(-60));
  if (!exemplo) return { tipo: 'frase', texto: frase[1] };
  const resumo = texto.match(
    /Pergunte(?:,? (?:numa mensagem só|sem julgar)[^:]*:)?\s+([^.?!"“]+)[.?!]/
  )?.[1];
  if (resumo) return { tipo: 'resumo', texto: resumo };
  return {
    tipo: /registre sem perguntar/i.test(texto) ? 'falta' : 'resumo',
    texto: passo.titulo,
  };
};

const normal = texto => semAcento(String(texto ?? '')).trim();
// Espelho do Resposta.casa? do motor para as opções que a tela mostra.
const casa = (quando, valor) => {
  const faixa = String(quando).match(
    /^\s*(<=|>=|<|>)\s*(-?\d+(?:[.,]\d+)?)\s*$/
  );
  if (!faixa) return quando === '*' || normal(quando) === normal(valor);
  const [n, limite] = [valor, faixa[2]].map(x => Number(x.replace(',', '.')));
  return {
    '<': n < limite,
    '<=': n <= limite,
    '>': n > limite,
    '>=': n >= limite,
  }[faixa[1]];
};
const SEGUIR = { id: 'seguir', acao: 'seguir' };
// Nada casou: o motor passa para a equipe (Registro#escolher).
const SEM_SAIDA = { id: 'sem_saida', acao: 'humano' };

// Respostas para experimentar na prévia: [{ valor, saida }]. valor "*" = qualquer outra; "tese"/"sem_tese" = o passo
// que descobre a tese. Sim/não e escolha mostram o que o cliente vê; o resto, as próprias saídas.
export const respostasDo = passo => {
  if (passo.chave === ASSUNTO) {
    return [
      { valor: 'tese', saida: SEGUIR },
      { valor: 'sem_tese', saida: SEM_SAIDA },
    ];
  }
  const saidas = passo.saidas || [];
  if (!saidas.length && passo.tipo_resposta !== 'sim_nao') {
    return (passo.opcoes?.length ? passo.opcoes : ['*']).map(valor => ({
      valor,
      saida: SEGUIR,
    }));
  }
  const opcoes = { sim_nao: ['sim', 'nao'], escolha: passo.opcoes || [] }[
    passo.tipo_resposta
  ];
  if (!passo.calculadora && opcoes) {
    return opcoes.map(valor => ({
      valor,
      saida: saidas.length
        ? saidas.find(s => casa(s.quando, valor)) || SEM_SAIDA
        : SEGUIR,
    }));
  }
  const lista = saidas.map(saida => ({ valor: saida.quando, saida }));
  // em texto livre a IA escolhe uma das saídas; em número, data e conta, o que não casa vai para a equipe
  const completa =
    saidas.some(s => s.quando === '*') ||
    (passo.tipo_resposta === 'texto' && !passo.calculadora);
  return completa ? lista : [...lista, { valor: '*', saida: SEM_SAIDA }];
};

const semPergunta = passo => passo.sem_perguntar || !!passo.calculadora;

// O que o motor faz com a resposta: { efeito, seguinte }. Só anda para a frente (Ramon::Roteiro.depois_da_resposta), e
// destino que sumiu vai para a equipe. Tese sem perguntas próprias termina nas comuns e volta para a triagem.
export const resultadoDa = (saida, passo, todos, thesisId) => {
  const daTese = passosDe(todos, thesisId);
  const lista = [...passosDe(todos, null), ...daTese].filter(
    p => p.chave !== ASSUNTO || p.id === passo.id
  );
  if (saida.acao === 'desqualificar') {
    return {
      efeito: passo.insiste?.includes(saida.id) ? 'INSISTE' : 'ENCERRA',
      seguinte: null,
    };
  }
  const alvo =
    saida.acao === 'ir_para'
      ? lista.findIndex(p => p.chave === saida.alvo && p.chave !== ASSUNTO)
      : 0;
  if (saida.acao === 'humano' || alvo < 0) {
    const repete =
      saida.acao === 'humano' &&
      saida.id !== SEM_SAIDA.id &&
      passo.tipo_resposta === 'texto' &&
      !semPergunta(passo);
    return { efeito: repete ? 'REPETE' : 'EQUIPE', seguinte: null };
  }
  const depois = lista.findIndex(p => p.id === passo.id) + 1;
  const seguinte =
    saida.acao === 'concluir' ? null : lista[Math.max(depois, alvo)] || null;
  if (seguinte)
    return { efeito: alvo > depois ? 'VAI_PARA' : 'SEGUE', seguinte };
  return { efeito: daTese.length ? 'QUALIFICA' : 'TRIAGEM', seguinte: null };
};
