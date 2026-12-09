// Link só de leitura da TV (RS-22): o token vai no fragmento "#t=<token>", que o navegador não manda ao
// servidor (nem ao log). Ao abrir, ele passa para o localStorage e sai da barra (histórico, print); sem o
// fragmento (F5, TV religada) vale o guardado. O Sentry tira o fragmento antes de mandar o evento.
export const CHAVE_TOKEN_TV = 'ramon_tv_token';

export const tokenDoHash = hash =>
  new URLSearchParams(String(hash ?? '').replace(/^#/, '')).get('t') || '';

// tira o "#t=…" de uma URL (eventos e breadcrumbs do Sentry)
export const semTokenTv = url => String(url ?? '').replace(/#t=[^&\s]*/g, '');

const guardado = () => {
  try {
    return localStorage.getItem(CHAVE_TOKEN_TV) || '';
  } catch {
    return '';
  }
};

// Token da TV ao abrir a página: do "#t=" (guarda e limpa a barra) ou o guardado.
export const pegarTokenTv = () => {
  const doHash = tokenDoHash(window.location.hash);
  if (!doHash) return guardado();
  try {
    localStorage.setItem(CHAVE_TOKEN_TV, doHash);
  } catch {
    // sem localStorage: vale só nesta aba (o F5 pede o link de novo)
  }
  const semHash = `${window.location.pathname}${window.location.search}`;
  // o vue-router guarda a URL atual em history.state.current: sai dali também
  const estado = window.history.state
    ? { ...window.history.state, current: semHash }
    : null;
  window.history.replaceState(estado, '', semHash);
  return doHash;
};

// Link revogado (404): o token guardado não serve mais.
export const esquecerTokenTv = () => {
  try {
    localStorage.removeItem(CHAVE_TOKEN_TV);
  } catch {
    // sem localStorage: nada guardado
  }
};
