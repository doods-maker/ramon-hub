import ConversationBox from '../ConversationBox.vue';

// Esqueleto do cabeçalho (#carregando): a mesma condição do ReplyBox (P07).
const carregando = ctx =>
  ConversationBox.computed.carregandoCabecalho.call({
    cabecalhoEquipe: false,
    chatListLoading: false,
    $route: { params: {} },
    ...ctx,
  });

describe('ConversationBox: carregandoCabecalho', () => {
  it('conversa sem dataFetched: esqueleto; com dataFetched: cabeçalho', () => {
    expect(carregando({ currentChat: { id: 5 } })).toBe(true);
    expect(carregando({ currentChat: { id: 5, dataFetched: true } })).toBe(
      false
    );
  });

  it('Equipe: nunca o esqueleto (mantém o cabeçalho de hoje)', () => {
    expect(carregando({ currentChat: { id: 5 }, cabecalhoEquipe: true })).toBe(
      false
    );
  });

  it('aberta por link (sem conversa no store): esqueleto só enquanto a lista carrega', () => {
    const porLink = {
      currentChat: {},
      $route: { params: { conversation_id: '9' } },
    };
    expect(carregando({ ...porLink, chatListLoading: true })).toBe(true);
    expect(carregando({ ...porLink, chatListLoading: false })).toBe(false);
    expect(carregando({ currentChat: {}, chatListLoading: true })).toBe(false);
  });
});
