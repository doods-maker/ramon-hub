// Link só de leitura da TV (RS-22): o token vai no fragmento "#t=<token>", que o navegador não manda ao
// servidor (nem ao log). A rota pública lê daqui; o Sentry tira o fragmento antes de mandar o evento.
export const tokenDoHash = hash =>
  new URLSearchParams(String(hash ?? '').replace(/^#/, '')).get('t') || '';

// tira o "#t=…" de uma URL (eventos e breadcrumbs do Sentry)
export const semTokenTv = url => String(url ?? '').replace(/#t=[^&\s]*/g, '');
