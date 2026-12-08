import ReplyBox from '../ReplyBox.vue';
import { SOMBRA_COMPOSER } from 'dashboard/routes/dashboard/ramon/helpers/ui';

vi.mock('vuex', async original => ({
  ...(await original()),
  useStore: () => ({ getters: {} }),
}));
vi.mock('vue-router', async original => ({
  ...(await original()),
  useRoute: () => ({ params: {}, name: 'inbox_conversation' }),
}));
vi.mock('vue-i18n', async original => ({
  ...(await original()),
  useI18n: () => ({ t: k => k }),
}));

const { messagePlaceHolder, replyBoxClass, degraus, carregandoConversa } =
  ReplyBox.computed;
const t = (k, p) => (p ? `${k}:${p.nome}` : k);
const ctx = extra => ({
  isEditorDisabled: false,
  equipe: false,
  isPrivate: false,
  currentContact: { name: 'Valdir Rosa' },
  $t: t,
  ...extra,
});

describe('ReplyBox: placeholder, moldura e degraus', () => {
  it('Responder: "Escreva para Valdir…" com o primeiro nome do contato', () => {
    expect(messagePlaceHolder.call(ctx())).toBe(
      'RAMON.CAIXA.PLACEHOLDER:Valdir'
    );
  });

  it('contato sem nome ou só telefone: placeholder sem nome', () => {
    expect(
      messagePlaceHolder.call(
        ctx({ currentContact: { name: '+55 47 99999-0000' } })
      )
    ).toBe('RAMON.CAIXA.PLACEHOLDER_SEM_NOME');
    expect(messagePlaceHolder.call(ctx({ currentContact: undefined }))).toBe(
      'RAMON.CAIXA.PLACEHOLDER_SEM_NOME'
    );
  });

  it('Nota: "Nota só para a equipe — use @ para mencionar"', () => {
    expect(messagePlaceHolder.call(ctx({ isPrivate: true }))).toBe(
      'RAMON.CAIXA.PLACEHOLDER_NOTA'
    );
  });

  it('Equipe e janela fechada seguem como hoje', () => {
    expect(messagePlaceHolder.call(ctx({ equipe: true }))).toBe(
      'RAMON.EQUIPE.MENSAGEM'
    );
    expect(
      messagePlaceHolder.call(
        ctx({ isEditorDisabled: true, isAWhatsAppChannel: true })
      )
    ).toBe('CONVERSATION.FOOTER.MESSAGING_RESTRICTED_WHATSAPP');
  });

  it('sombra da moldura só fora da Equipe', () => {
    const base = { isPrivate: false, isFocused: false, hasAttachments: 0 };
    expect(
      replyBoxClass.call({ ...base, equipe: false })[SOMBRA_COMPOSER]
    ).toBe(true);
    expect(
      replyBoxClass.call({ ...base, equipe: true })[SOMBRA_COMPOSER]
    ).toBeFalsy();
  });

  it('degraus vêm da largura medida da moldura', () => {
    expect(degraus.call({ larguraCaixa: 470 })).toMatchObject({
      rotuloManterIa: false,
      rotuloAcao: false,
    });
    expect(degraus.call({ larguraCaixa: 728 }).rotuloManterIa).toBe(true);
  });

  it('primeira carga fora da Equipe: carregando; com as mensagens ou na Equipe, não', () => {
    expect(
      carregandoConversa.call({ equipe: false, currentChat: { id: 212 } })
    ).toBe(true);
    expect(
      carregandoConversa.call({
        equipe: false,
        currentChat: { id: 212, dataFetched: true },
      })
    ).toBe(false);
    expect(
      carregandoConversa.call({ equipe: true, currentChat: { id: 400 } })
    ).toBe(false);
  });

  it('carregando: "Carregando a conversa…" antes de qualquer outro ramo', () => {
    expect(messagePlaceHolder.call(ctx({ carregandoConversa: true }))).toBe(
      'RAMON.CAIXA.CARREGANDO'
    );
    expect(
      messagePlaceHolder.call(
        ctx({ carregandoConversa: true, isPrivate: true })
      )
    ).toBe('RAMON.CAIXA.CARREGANDO');
  });
});
