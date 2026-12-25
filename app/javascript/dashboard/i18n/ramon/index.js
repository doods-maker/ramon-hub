// Textos do escritório por cima dos do Chatwoot. Os arquivos de `locale/` (menos os ramon*.json) ficam iguais aos do
// oficial; texto dele que queremos diferente entra em en.json e pt_BR.json daqui, no mesmo caminho de chaves
// (só no pt_BR.json quando o inglês do oficial serve).
import en from './en.json';
import ptBR from './pt_BR.json';

const ehGrupo = valor => valor?.constructor === Object;

const mesclar = (base, nossos) =>
  Object.entries(nossos).reduce(
    (textos, [chave, valor]) => ({
      ...textos,
      [chave]: ehGrupo(valor) ? mesclar(textos[chave] ?? {}, valor) : valor,
    }),
    base
  );

// Nome do produto do Chatwoot nos textos dele: aqui é "IA" e "Copiloto". Título de menu ("Inteligência") vai no JSON.
const TROCAS = [
  [/Captain AI/g, 'Captain'],
  [/\bAo Captain/g, 'À IA'],
  [/\bao Captain/g, 'à IA'],
  [/\bO Captain/g, 'A IA'],
  [/\b(o|do|no|pelo) Captain/g, (_, artigo) => `${artigo.slice(0, -1)}a IA`],
  [/\bseu Captain/g, 'sua IA'],
  [/Captain/g, 'IA'],
  [/Copilot(?!o)/g, 'Copiloto'],
];
const comNossosNomes = valor => {
  if (ehGrupo(valor)) {
    return Object.fromEntries(
      Object.entries(valor).map(([k, v]) => [k, comNossosNomes(v)])
    );
  }
  return typeof valor === 'string' && /Captain|Copilot/.test(valor)
    ? TROCAS.reduce((texto, [de, para]) => texto.replace(de, para), valor)
    : valor;
};

export const comTextosDoEscritorio = mensagens => ({
  ...mensagens,
  en: mesclar(mensagens.en, en),
  pt_BR: mesclar(comNossosNomes(mensagens.pt_BR), ptBR),
});
