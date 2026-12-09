import { parseAPIErrorResponse } from 'dashboard/store/utils/api';

// Mensagem do servidor (422 com `error`/`message`) ou o texto padrão.
export const mensagemErro = (e, padrao) => {
  const msg = parseAPIErrorResponse(e);
  return typeof msg === 'string' && msg ? msg : padrao;
};

// Gravar um lead que a pessoa vê e levar 401 = a LeadPolicy barrou: o lead é de
// outro vendedor (FU-06). "Tente de novo" não resolveria.
export const erroAoSalvarLead = (e, t) =>
  e?.response?.status === 401
    ? t('RAMON.FUNIL.OUTRO_VENDEDOR')
    : t('RAMON.FUNIL.SAVE_ERROR');
