/* mock.js — aplica tema e decisões no <html>, desenha ícones Lucide e avatares de iniciais.
   Incluir no <head>, DEPOIS do Lucide (cópia local 0.460.0 nesta pasta, funciona offline):
     <script src="lucide.min.js"></script>
     <script src="mock.js"></script>
   Se a página ainda aponta o Lucide do unpkg e está sem rede, o mock.js carrega a cópia local.
   Prioridade (maior vence): query string > postMessage {tipo:'mock-config'} > localStorage 'mock-config' > recomendada.
     conversas.html?tema=dark&bolha=azul    (tema aceita light|dark|claro|escuro)
   Grava no <html>: data-theme="light|dark", data-tema="claro|escuro", data-d-<chave>="<valor>",
   e data-sub="<hash da página>" (ex.: conversas.html#escritorio → data-sub="escritorio").
   DECISOES[i].telas = abas onde a decisão muda algo (o index.html esmaece as outras).
   DECISOES[i].decidida = opção que o Eduardo escolheu (a gaveta mostra "✓ Decidido pelo Eduardo"; rec = decidida).
   A D2 (fundo) saiu daqui em 06/12: as cores de fundo são as do hub hoje (tokens.css), sem opção.
   D24: [data-acao="menu"] recolhe/reabre o menu de Conversas (classe menu-recolhido no <html>, guardada em
   localStorage 'mock-menu-recolhido'; ?recolhido=1 força recolhido, ?recolhido=0 força aberto, para print).
   Sino: [data-acao="notificacoes"] abre/fecha o .notif da página (classe notif-aberto no <html>); #notificacoes abre já.
   API: mock.DECISOES, mock.config(), mock.avatares(raiz), mock.icones(), mock.iniciais(nome), mock.cor(nome)
*/
{
  const DECISOES = [
    { id: 'D1', chave: 'bolha', rotulo: 'Bolha enviada', rec: 'verde', telas: ['conversas', 'ligacao', 'ia'], opcoes: [['verde', 'Verde'], ['azul', 'Azul']],
      porque: 'A equipe lê WhatsApp o dia todo: verde diz "fomos nós"; azul competiria com o azul de ação.' },
    { id: 'D3', chave: 'fonte', rotulo: 'Fonte', rec: 'geist', telas: ['conversas', 'funil', 'automacoes', 'ligacao', 'ia'], opcoes: [['geist', 'Geist'], ['inter', 'Inter']],
      porque: 'Já carregada, aprovada e com par mono; valem as medidas da LiderHub, não a família.' },
    { id: 'D4', chave: 'painel', rotulo: 'Painel do lead', rec: 'hibrido', telas: ['conversas', 'ia'], opcoes: [['grande', 'Grande'], ['linhas', 'Linhas'], ['hibrido', 'Híbrido']],
      porque: 'ETAPA e VALOR grandes, o resto em linhas de 32: de ~5 para ~14 campos na 1ª dobra.' },
    { id: 'D5', chave: 'etapa', rotulo: 'Ícone da etapa', rec: 'bolinha', telas: ['conversas', 'funil', 'automacoes', 'ligacao', 'ia'], opcoes: [['bolinha', 'Bolinha'], ['emoji', 'Emoji'], ['tinta', 'Tinta']],
      porque: 'Emoji muda no Windows; a bolinha usa a cor que já está no banco.' },
    { id: 'D6', chave: 'progresso', rotulo: 'Barra de progresso', rec: 'etapa', telas: ['funil', 'ia'], opcoes: [['etapa', 'Cor da etapa'], ['azul', 'Azul'], ['neutra', 'Neutra']],
      porque: 'Mostra quão longe o lead está sem gastar o azul em decoração.' },
    { id: 'D7', chave: 'avatar', rotulo: 'Avatar', rec: 'redondo', telas: ['conversas', 'funil', 'automacoes', 'ligacao', 'ia'], opcoes: [['redondo', 'Redondo'], ['quadrado', 'Quadrado'], ['lider', 'LiderHub']],
      porque: 'Pessoa = círculo; IA e integrações = quadrado. Uma regra de significado em todo lugar.' },
    { id: 'D8', chave: 'ia', rotulo: 'Cor única da IA', rec: 'petroleo', telas: ['conversas', 'funil', 'ligacao', 'ia'], opcoes: [['petroleo', 'Petróleo'], ['violeta', 'Violeta'], ['azul', 'Azul']],
      porque: 'Uma cor só, só no avatar da IA; azul é ação e teal é ganho.' },
    { id: 'D9', chave: 'recebida', rotulo: 'Bolha recebida', rec: 'branca', telas: ['conversas', 'ligacao', 'ia'], opcoes: [['branca', 'Branca'], ['cinza', 'Cinza']],
      porque: 'Branca com borda dá a leveza da conversa da LiderHub e continua visível sobre o chão branco.' },
    { id: 'D10', chave: 'forma', rotulo: 'Forma da bolha', rec: 'lider', telas: ['conversas', 'automacoes', 'ligacao', 'ia'], opcoes: [['lider', 'LiderHub'], ['whatsapp', 'WhatsApp']],
      porque: 'Raio 20, sem ponta e hora fora: o texto respira e a bolha curta vira pílula. Na forma WhatsApp, a nota privada leva "🔒 hora · autor" dentro da bolha.' },
    { id: 'D11', chave: 'numeros', rotulo: 'Números', rec: 'mono', telas: ['conversas', 'funil', 'automacoes', 'ligacao', 'ia'], opcoes: [['mono', 'Mono'], ['tabular', 'Tabular']],
      porque: 'Decisão vigente (regras-de-design e _ramon-brand): Geist Mono em números, horários e valores.' },
    { id: 'D12', chave: 'naolida', rotulo: 'Selo de não lidas', rec: 'verde', telas: ['conversas', 'ligacao', 'ia'], opcoes: [['verde', 'Verde'], ['azul', 'Azul']],
      porque: 'Verde translúcido é a decisão vigente; o número passa a #006B57 para ter contraste.' },
    { id: 'D13', chave: 'selecionada', rotulo: 'Conversa selecionada', rec: 'fundo', telas: ['conversas', 'ligacao', 'ia'], opcoes: [['fundo', 'Fundo'], ['filete', 'Filete'], ['nenhum', 'Nenhum']],
      porque: 'Sem destaque a pessoa se perde ao voltar; o filete azul gasta o acento.' },
    { id: 'D14', chave: 'status', rotulo: 'Status no topo da lista', rec: 'chips', decidida: 'chips', telas: ['conversas', 'ligacao', 'ia'], opcoes: [['chips', 'Chips'], ['chips-sem-numero', 'Chips sem número'], ['dropdown', 'Dropdown']],
      porque: 'Eduardo, 06/12: chips com número; o endpoint de contagem por status entra já (backend). As outras opções ficam para comparar.' },
    { id: 'D15', chave: 'contador', rotulo: 'Contador do menu', rec: 'numero', telas: ['conversas', 'automacoes', 'ligacao', 'ia'], opcoes: [['numero', 'Número'], ['pilula', 'Pílula']],
      porque: 'Menos tinta, números alinhados; o item ativo se destaca pelo peso.' },
    { id: 'D16', chave: 'largura', rotulo: 'Largura do painel', rec: '340', telas: ['conversas', 'automacoes', 'ia'], opcoes: [['340', '340 px'], ['420', '420 px']],
      porque: 'Em tela de 1366 px a conversa ganha 80 px e o layout para de pular.' },
    { id: 'D17', chave: 'quematende', rotulo: '"Quem atende"', rec: 'linha', telas: ['conversas', 'ia'], opcoes: [['linha', 'Linha'], ['faixa', 'Faixa']],
      porque: 'Vira a linha Atendente; o cabeçalho já mostra o chip da IA.' },
    { id: 'D18', chave: 'avancar', rotulo: 'Etapa no cabeçalho', rec: 'com', telas: ['conversas', 'ligacao', 'ia'], opcoes: [['com', 'Com'], ['sem', 'Sem']],
      porque: 'Atalho mais usado do comercial; o "›" passa pelos mesmos gates do funil.' },
    { id: 'D19', chave: 'arrasto', rotulo: 'Arrastar no funil', rec: 'levantar', telas: ['funil', 'ia'], opcoes: [['levantar', 'Levantar'], ['tracejado', 'Tracejado']],
      porque: 'O cartão levanta 2° com sombra; o tracejado iris fere "azul só para ação".' },
    { id: 'D20', chave: 'pct', rotulo: '% da coluna do funil', rec: 'conversao', telas: ['funil', 'ia'], opcoes: [['conversao', 'Conversão'], ['fatia', 'Fatia']],
      porque: 'A taxa de passagem da etapa decide algo; "25% dos contatos" não.' },
    { id: 'D21', chave: 'iniciais', rotulo: 'Avatar de iniciais', rec: 'pastel', telas: ['conversas', 'funil', 'automacoes', 'ligacao', 'ia'], opcoes: [['pastel', 'Pastel'], ['neutro', 'Neutro']],
      porque: 'Sem foto do WhatsApp, as iniciais são o rosto; cor estável ajuda a reconhecer.' },
    { id: 'D22', chave: 'identidade', rotulo: 'Identidade do painel', rec: 'compacta', decidida: 'compacta', telas: ['conversas', 'ia'], opcoes: [['centralizada', 'Centralizada'], ['compacta', 'Compacta']],
      porque: 'Eduardo, 06/12: "à esquerda com foto menor acho que fica melhor, como na lider". Avatar 40 à esquerda; ganha ~60 px na 1ª dobra. Centralizada (foto 72) é a de hoje.' },
    { id: 'D23', chave: 'abas', rotulo: 'Abas fora da fase', rec: 'desabilitadas', decidida: 'desabilitadas', telas: ['conversas', 'ia'], opcoes: [['somem', 'Somem'], ['desabilitadas', 'Desabilitadas']],
      porque: 'Eduardo, 06/12: a aba que não vale fica apagada no lugar (desabilitada, com tooltip). Só muda algo para lead perdido (Contrato); em etapa aberta as 7 abas aparecem.' },
    { id: 'D24', chave: 'menu', rotulo: 'Menu com o painel aberto', rec: 'botao', decidida: 'botao', telas: ['conversas', 'ia'], opcoes: [['fixo', 'Fixo'], ['botao', 'Botão'], ['auto', 'Automático']],
      porque: 'Eduardo, 06/12: por botão. Abre igual a hoje e o ghost panel-left ao lado de "Conversas" recolhe o menu e devolve ~200 px à conversa (fica lembrado). As outras opções ficam para comparar.' },
  ];

  // Ícones sem rede: a página pediu o Lucide (unpkg) e ele não veio → carrega a cópia local antes do DOMContentLoaded
  if (!window.lucide && document.querySelector('script[src*="lucide"]') && document.readyState === 'loading') {
    document.write('<script src="lucide.min.js"><\/script>');
  }

  const DEF = { tema: 'light' };
  DECISOES.forEach((d) => { DEF[d.chave] = d.rec; });
  const TEMA = { light: 'light', dark: 'dark', claro: 'light', escuro: 'dark' };
  const root = document.documentElement;

  const doQuery = {};
  try {
    new URLSearchParams(location.search).forEach((v, k) => { if (k in DEF) doQuery[k] = v; });
  } catch (e) { /* sem query */ }

  let doStorage = {};
  try { doStorage = JSON.parse(localStorage.getItem('mock-config') || '{}') || {}; } catch (e) { doStorage = {}; }

  let daMensagem = {};
  let atual = {};

  const aplicar = () => {
    atual = Object.assign({}, DEF, doStorage, daMensagem, doQuery);
    const tema = TEMA[atual.tema] || 'light';
    atual.tema = tema;
    root.setAttribute('data-theme', tema);
    root.setAttribute('data-tema', tema === 'dark' ? 'escuro' : 'claro');
    DECISOES.forEach((d) => {
      const v = String(atual[d.chave]);
      root.setAttribute('data-d-' + d.chave, d.opcoes.some((o) => o[0] === v) ? v : d.rec);
    });
  };

  const aplicarSub = () => { root.setAttribute('data-sub', decodeURIComponent(location.hash.slice(1))); };

  window.addEventListener('message', (e) => {
    const m = e && e.data;
    if (!m || m.tipo !== 'mock-config' || typeof m.config !== 'object') return;
    daMensagem = Object.assign({}, daMensagem, m.config);
    aplicar();
  });
  window.addEventListener('hashchange', aplicarSub);

  // Avatares de iniciais: <span class="av av-40" data-nome="Rosângela Becker"></span>
  const PULA = /^(de|da|do|das|dos|e|dr|dra|sr|sra)\.?$/i;
  const iniciais = (nome) => {
    const p = String(nome || '').trim().split(/\s+/).filter((w) => !PULA.test(w));
    if (!p.length) return '?';
    const a = p[0][0] || '';
    const b = p.length > 1 ? p[p.length - 1][0] : (p[0][1] || '');
    return (a + b).toUpperCase();
  };
  let matizes = null;
  const cor = (nome) => {
    if (!matizes) {
      const lista = getComputedStyle(root).getPropertyValue('--rh-avatar-hues').trim().split(/\s+/).filter(Boolean);
      matizes = lista.length ? lista : ['#737373'];
    }
    let h = 0;
    const s = String(nome || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return matizes[h % matizes.length];
  };
  const avatares = (raiz) => {
    (raiz || document).querySelectorAll('.av[data-nome]:not([data-pronto])').forEach((el) => {
      const nome = el.getAttribute('data-nome');
      el.style.setProperty('--c', cor(nome));
      el.insertBefore(document.createTextNode(iniciais(nome)), el.firstChild);
      if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-hidden')) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', nome); }
      el.setAttribute('data-pronto', '');
    });
  };

  const icones = () => {
    try { if (window.lucide) window.lucide.createIcons({ attrs: { 'stroke-width': 1.75 } }); } catch (e) { /* sem ícones */ }
  };

  // Painel de notificações: #notificacoes abre (para print); o sino alterna
  const notif = (abrir) => {
    if (!document.querySelector('.notif:not(.is-estatico)')) abrir = false;
    root.classList.toggle('notif-aberto', !!abrir);
    document.querySelectorAll('[data-acao="notificacoes"]').forEach((b) => b.setAttribute('aria-expanded', String(!!abrir)));
  };

  // Recolher/abrir: .secao e .mg alternam aria-expanded (o CSS esconde o irmão seguinte)
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.secao[aria-expanded], .mg[aria-expanded]');
    if (b) b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
    // D24 = botao: recolhe/reabre o menu de Conversas e guarda a escolha
    if (e.target.closest && e.target.closest('[data-acao="menu"]')) {
      root.classList.toggle('menu-recolhido');
      try { localStorage.setItem('mock-menu-recolhido', root.classList.contains('menu-recolhido') ? '1' : '0'); } catch (x) { /* sem storage */ }
    }
    // Sino do trilho: abre/fecha o painel .notif (só onde a página desenha o painel); clique fora fecha
    if (e.target.closest && e.target.closest('[data-acao="notificacoes"]')) notif(!root.classList.contains('notif-aberto'));
    else if (e.target.closest && !e.target.closest('.notif')) notif(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') notif(false); });
  {
    let r = null;
    try { r = new URLSearchParams(location.search).get('recolhido'); } catch (e) { /* sem query */ }
    if (r === null) { try { r = localStorage.getItem('mock-menu-recolhido'); } catch (e) { /* sem storage */ } }
    root.classList.toggle('menu-recolhido', r === '1');
  }

  aplicar();
  aplicarSub();

  const pronto = () => {
    try { avatares(document); } catch (e) { /* segue */ }
    icones();
    notif(root.getAttribute('data-sub') === 'notificacoes');
  };
  window.addEventListener('hashchange', () => notif(root.getAttribute('data-sub') === 'notificacoes'));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pronto);
  else pronto();

  window.mock = { DECISOES, DEF, config: () => Object.assign({}, atual), aplicar, avatares, icones, iniciais, cor };
}
