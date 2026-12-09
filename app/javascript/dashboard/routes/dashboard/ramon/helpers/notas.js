// Notas da aba Notas (CV-10): do lead ou da conversa. Sem origem conta como do lead (nota recém-criada).
export const RASCUNHO_PREFIXO = 'RASCUNHO (revisar antes de enviar)';

export const daConversa = nota => nota?.origem === 'conversa';

export const chaveDaOrigem = nota =>
  daConversa(nota)
    ? 'RAMON.LEAD_PANEL.NOTES.ORIGEM.CONVERSA'
    : 'RAMON.LEAD_PANEL.NOTES.ORIGEM.LEAD';

// "Usar no editor" só na nota-rascunho do lead (retomada, AdvBox, copiloto noturno); o rascunho da conversa
// já tem os botões dele na própria conversa (CV-02).
export const rascunhoDoLead = nota =>
  !daConversa(nota) && !!nota?.body?.startsWith(RASCUNHO_PREFIXO);
