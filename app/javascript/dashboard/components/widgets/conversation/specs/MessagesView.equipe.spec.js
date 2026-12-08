import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import MessagesView from '../MessagesView.vue';
import { FADE_ENTRADA } from 'dashboard/routes/dashboard/ramon/helpers/ui';

const rolar = async equipe => {
  const ordem = [];
  const elemento = document.createElement('div');
  elemento.id = 'message7';
  elemento.scrollIntoView = vi.fn(() => ordem.push('rolou'));
  document.body.appendChild(elemento);
  const ctx = {
    equipe,
    $nextTick: fn => fn(),
    makeMessagesRead: vi.fn(),
    scrollToBottom: vi.fn(),
    fetchPreviousMessages: vi.fn(async () => {
      ordem.push('carregando');
      await Promise.resolve();
      ordem.push('carregou');
    }),
  };
  MessagesView.methods.onScrollToMessage.call(ctx, { messageId: 7 });
  await vi.waitFor(() => expect(ordem).toHaveLength(3));
  return ordem;
};

describe('MessagesView · clicar na citação', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('na Equipe rola só depois de carregar, senão a posição devolvida cancela a rolagem', async () => {
    expect(await rolar(true)).toEqual(['carregando', 'carregou', 'rolou']);
  });

  it('em conversa de cliente segue na ordem de antes', async () => {
    expect(await rolar(false)).toEqual(['rolou', 'carregando', 'carregou']);
  });
});

describe('MessagesView · digitando', () => {
  const digitar = ctx => {
    const c = {
      hasUserScrolled: false,
      isProgrammaticScroll: false,
      $nextTick: fn => fn(),
      scrollToBottom: vi.fn(),
      conversationPanel: { scrollTop: 0, scrollHeight: 900 },
      ...ctx,
    };
    MessagesView.watch.isAnyoneTyping.call(c, true);
    return c;
  };

  it('fora da Equipe rola direto ao fim, sem saltar para a primeira não lida', () => {
    const c = digitar({ equipe: false });
    expect(c.conversationPanel.scrollTop).toBe(900);
    expect(c.scrollToBottom).not.toHaveBeenCalled();
  });

  it('na Equipe não rola sozinha', () => {
    const c = digitar({ equipe: true });
    expect(c.conversationPanel.scrollTop).toBe(0);
  });

  it('quem leu o histórico não é puxado', () => {
    const c = digitar({ equipe: false, hasUserScrolled: true });
    expect(c.conversationPanel.scrollTop).toBe(0);
  });
});

describe('MessagesView · abrir conversa sobre o vazio', () => {
  const { classeAbrir } = MessagesView.computed;
  it('fora da Equipe, a raiz entra com fade de 100 (motion-safe)', () => {
    expect(classeAbrir.call({ equipe: false })).toBe(FADE_ENTRADA);
    expect(FADE_ENTRADA).toBe(
      'motion-safe:animate-[ramon-fade_var(--ramon-dur-xs)_var(--ramon-ease-out)]'
    );
  });
  it('na Equipe, sem fade (fica como hoje)', () => {
    expect(classeAbrir.call({ equipe: true })).toBe('');
  });
});

describe('MessagesView · rolagem à mão', () => {
  const rolarAMao = (ctx, alvo) => {
    const c = {
      equipe: false,
      hasUserScrolled: false,
      isProgrammaticScroll: false,
      fetchPreviousMessages: vi.fn(),
      ...ctx,
    };
    MessagesView.methods.handleScroll.call(c, {
      target: { scrollHeight: 1000, clientHeight: 400, ...alvo },
    });
    return c;
  };

  it('a pílula do digitando some com a pessoa no fim: segue não rolada', () => {
    expect(rolarAMao({}, { scrollTop: 600 }).hasUserScrolled).toBe(false);
  });
  it('quem rolou à mão até o fim volta a ser puxado', () => {
    expect(
      rolarAMao({ hasUserScrolled: true }, { scrollTop: 560 }).hasUserScrolled
    ).toBe(false);
  });
  it('quem subiu para ler o histórico fica rolado', () => {
    expect(rolarAMao({}, { scrollTop: 200 }).hasUserScrolled).toBe(true);
  });
  it('na Equipe, como antes: rolar à mão conta mesmo no fim', () => {
    expect(
      rolarAMao({ equipe: true }, { scrollTop: 600 }).hasUserScrolled
    ).toBe(true);
  });
});

describe('MessagesView · fio carregando', () => {
  const { carregandoFio } = MessagesView.computed;
  it('primeira carga (dataFetched indefinido) fora da Equipe: esqueleto', () => {
    expect(carregandoFio.call({ equipe: false, currentChat: { id: 1 } })).toBe(
      true
    );
  });
  it('já carregada: sem esqueleto', () => {
    expect(
      carregandoFio.call({
        equipe: false,
        currentChat: { id: 1, dataFetched: true },
      })
    ).toBe(false);
  });
  it('na Equipe nunca (fica o spinner de hoje)', () => {
    expect(carregandoFio.call({ equipe: true, currentChat: { id: 1 } })).toBe(
      false
    );
  });
});
