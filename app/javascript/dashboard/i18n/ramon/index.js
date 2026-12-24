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

export const comTextosDoEscritorio = mensagens => ({
  ...mensagens,
  en: mesclar(mensagens.en, en),
  pt_BR: mesclar(mensagens.pt_BR, ptBR),
});
