import { parseAPIErrorResponse } from 'dashboard/store/utils/api';

// Mensagem do servidor (422 com `error`/`message`) ou o texto padrão.
export const mensagemErro = (e, padrao) => {
  const msg = parseAPIErrorResponse(e);
  return typeof msg === 'string' && msg ? msg : padrao;
};

// Gravar um lead que a pessoa vê e levar 401 com `{ error }` = a LeadPolicy barrou
// (Pundit, RequestExceptionHandler): o lead é de outro vendedor (FU-06). A sessão
// expirada também é 401, mas com `{ errors: [...] }` (devise): fica genérica.
export const erroAoSalvarLead = (e, t) =>
  e?.response?.status === 401 && e.response.data?.error
    ? t('RAMON.FUNIL.OUTRO_VENDEDOR')
    : t('RAMON.FUNIL.SAVE_ERROR');
