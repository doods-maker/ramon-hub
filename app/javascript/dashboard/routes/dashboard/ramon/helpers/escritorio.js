// "É a caixa do escritório?" num lugar só: a caixa com portaria (Recepção + IA de andamento). O resto é o comercial.
// As telas recebem a decisão pronta (prop `escritorio`) ou perguntam aqui.
export const ehEscritorio = inbox => !!inbox?.portaria_enabled;

// Texto ou valor que muda por mundo: escolhe no mapa { escritorio, comercial }.
export const porMundo = (escritorio, mapa) =>
  escritorio ? mapa.escritorio : mapa.comercial;
