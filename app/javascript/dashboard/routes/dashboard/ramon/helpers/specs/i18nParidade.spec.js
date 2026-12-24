import { withFullI18n } from 'test-i18n';
import enRamon from 'dashboard/i18n/locale/en/ramon.json';
import ptRamon from 'dashboard/i18n/locale/pt_BR/ramon.json';
import mensagens from 'dashboard/i18n';
import enNossos from 'dashboard/i18n/ramon/en.json';
import enChatlist from 'dashboard/i18n/locale/en/chatlist.json';
import enFiltros from 'dashboard/i18n/locale/en/advancedFilters.json';

withFullI18n();

// GL-05 / RS-34 / CV-18: chave sem pt_BR cai no en e a tela da equipe sai em
// inglês (decisão de 07/12). Trava o ramon.json inteiro, os nossos textos por cima
// do Chatwoot (i18n/ramon) e os dois arquivos dele da lista de conversas, já com os
// nossos textos. ponytail: os outros arquivos do Chatwoot têm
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
    ['i18n/ramon/en.json', enNossos, mensagens.pt_BR],
    ['chatlist.json', enChatlist, mensagens.pt_BR],
    ['advancedFilters.json', enFiltros, mensagens.pt_BR],
  ])('%s', (_, en, pt) => {
    const doPt = new Set(chaves(pt));
    expect(chaves(en).filter(k => !doPt.has(k))).toEqual([]);
  });
});

describe('textos do escritório por cima dos do Chatwoot', () => {
  it('troca só a chave nossa e mantém as vizinhas do oficial', () => {
    const { CONTACT, ...vizinhas } = mensagens.pt_BR.CONVERSATION.SIDEBAR;
    expect(CONTACT).toBe('Painel do lead');
    expect(vizinhas).toEqual(expect.objectContaining({ COPILOT: 'Copiloto' }));
    expect(mensagens.es.CHAT_LIST.TAB_HEADING).toBe('Conversaciones');
  });
});
