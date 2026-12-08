// Menu "Conversas" enxuto para quem atende (decisão Eduardo 06/10). Admin vê
// tudo. SDR, Closer e atendentes ficam sem "Participando" (repete o Minhas)
// e sem Times; Pastas só se existir alguma; Etiquetas sem as automáticas
// fase-*/tese-* (seguem no filtro e no card), e a seção some se ficar vazia.
const AUTOMATICA = /^(fase|tese)-/;
const FORA = ['Participating', 'Teams'];

const enxugar = itens =>
  itens
    .filter(item => !FORA.includes(item.name))
    .map(item =>
      item.name === 'Labels'
        ? {
            ...item,
            children: item.children.filter(c => !AUTOMATICA.test(c.label)),
          }
        : item
    )
    .filter(
      item => !['Folders', 'Labels'].includes(item.name) || item.children.length
    );

export const enxugarMenuConversas = (menu, { isAdmin }) =>
  isAdmin
    ? menu
    : menu.map(item =>
        item.name === 'Conversation'
          ? { ...item, children: enxugar(item.children) }
          : item
      );

// Ícone do canal no menu: Equipe = pessoas, Instagram = logo, o resto = balão.
export const iconeDoCanal = inbox => {
  if (inbox.equipe) return 'i-lucide-users';
  if (inbox.channel_type === 'Channel::Instagram') return 'i-lucide-instagram';
  return 'i-lucide-message-circle';
};

// Monograma dos times: 1 letra; quem divide a inicial ganha uma 2ª letra
// diferente. Maior nome primeiro (empate: alfabética) para não depender da
// ordem de entrada: Controladoria = "Co", Comercial = "Cm".
export const monogramasDosTimes = nomes => {
  const inicial = nome => nome.charAt(0).toUpperCase();
  const colide = nome =>
    nomes.some(outro => outro !== nome && inicial(outro) === inicial(nome));
  const usados = new Set();
  const ordem = [...nomes].sort(
    (a, b) => b.length - a.length || a.localeCompare(b)
  );
  return Object.fromEntries(
    ordem.map(nome => {
      if (!colide(nome)) return [nome, inicial(nome)];
      const letra = [...nome.slice(1)].find(
        l => /\p{L}/u.test(l) && !usados.has(inicial(nome) + l.toLowerCase())
      );
      const mono = inicial(nome) + (letra || '').toLowerCase();
      usados.add(mono);
      return [nome, mono];
    })
  );
};
