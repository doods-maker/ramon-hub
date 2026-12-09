import enRamon from 'dashboard/i18n/locale/en/ramon.json';
import ptRamon from 'dashboard/i18n/locale/pt_BR/ramon.json';
import enChatlist from 'dashboard/i18n/locale/en/chatlist.json';
import ptChatlist from 'dashboard/i18n/locale/pt_BR/chatlist.json';
import enFiltros from 'dashboard/i18n/locale/en/advancedFilters.json';
import ptFiltros from 'dashboard/i18n/locale/pt_BR/advancedFilters.json';

// GL-05 / RS-34 / CV-18: chave sem pt_BR cai no en e a tela da equipe sai em
// inglês (decisão de 07/12). Trava o ramon.json inteiro e os dois arquivos do
// Chatwoot da lista de conversas. ponytail: os outros arquivos do Chatwoot têm
// buracos que vêm do upstream; entram aqui quando forem corrigidos.
const chaves = (obj, prefixo = '') =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object'
      ? chaves(v, `${prefixo}${k}.`)
      : [`${prefixo}${k}`]
  );

describe('i18n: toda chave do en tem par no pt_BR', () => {
  it.each([
    ['ramon.json', enRamon, ptRamon],
    ['chatlist.json', enChatlist, ptChatlist],
    ['advancedFilters.json', enFiltros, ptFiltros],
  ])('%s', (_, en, pt) => {
    const doPt = new Set(chaves(pt));
    expect(chaves(en).filter(k => !doPt.has(k))).toEqual([]);
  });
});
