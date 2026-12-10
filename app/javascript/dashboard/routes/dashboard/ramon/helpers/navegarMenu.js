// Setas nos role="menu" do cabeçalho (etapa, IA, macros, resolver, ⋯): no
// @keydown da raiz que tem o gatilho e o menu. ↓/↑ andam (com volta), Home/End
// vão às pontas; do gatilho ou da busca, ↓ vai ao 1º item e ↑ ao último.
// O menu é o do foco (submenu "Adiar até" incluso) ou o primeiro aberto na raiz.
const TECLAS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

export const navegarMenu = evento => {
  // raízes aninhadas (⋯ e Resolver) disparam o handler duas vezes
  if (evento.defaultPrevented) return;
  // raízes aninhadas (⋯ e Resolver) disparam o handler duas vezes
  if (!TECLAS.includes(evento.key)) return;
  const raiz = evento.currentTarget;
  const ativo = document.activeElement;
  const doFoco = ativo?.closest?.('[role="menu"]');
  const menu =
    doFoco && raiz.contains(doFoco)
      ? doFoco
      : raiz.querySelector('[role="menu"]');
  if (!menu) return;
  // Home/End dentro da busca movem o cursor do texto
  if (ativo?.tagName === 'INPUT' && ['Home', 'End'].includes(evento.key))
    return;
  const itens = [...menu.querySelectorAll('[role^="menuitem"]')].filter(
    i => i.closest('[role="menu"]') === menu && !i.disabled
  );
  if (!itens.length) return;
  evento.preventDefault();
  const n = itens.length;
  const i = itens.indexOf(ativo);
  const destino = {
    Home: 0,
    End: n - 1,
    ArrowDown: i < 0 ? 0 : (i + 1) % n,
    ArrowUp: i < 0 ? n - 1 : (i - 1 + n) % n,
  }[evento.key];
  itens[destino].focus();
};

// Abas (CV-19, Padrões Astryx "abas se anunciam como abas"): no @keydown do
// role="tablist". ←/→ andam (com volta), Home/End vão às pontas; o foco anda e
// quem ativa é o Enter/Espaço do próprio botão (ativação manual). A aba fora
// da fase (aria-disabled, D23) entra na volta: ela é lida e tem dica.
const PASSO_ABA = { ArrowRight: 1, ArrowLeft: -1 };

export const navegarAbas = evento => {
  const { key } = evento;
  if (!(key in PASSO_ABA) && key !== 'Home' && key !== 'End') return;
  const abas = [...evento.currentTarget.querySelectorAll('[role="tab"]')];
  const i = abas.indexOf(document.activeElement);
  if (i < 0) return;
  evento.preventDefault();
  const n = abas.length;
  let destino = (i + (PASSO_ABA[key] ?? 0) + n) % n;
  if (key === 'Home') destino = 0;
  if (key === 'End') destino = n - 1;
  abas[destino].focus();
};
