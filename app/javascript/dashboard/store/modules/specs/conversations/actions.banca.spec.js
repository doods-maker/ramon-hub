import axios from 'axios';
import { createPinia, setActivePinia } from 'pinia';
import types from '../../../mutation-types';
import actions from '../../conversations/actions';

// O que o escritório mudou nas ações de conversa; o resto é do actions.spec do Chatwoot.
const commit = vi.fn();
global.axios = axios;
vi.mock('axios');

describe('#actions (FORK ramon)', () => {
  beforeEach(() => {
    commit.mockReset();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  describe('#markMessagesRead', () => {
    it('Equipe: ler zera o selo @', async () => {
      setActivePinia(createPinia());
      axios.post.mockResolvedValue({
        data: { id: 1, agent_last_seen_at: 5, inbox_id: 7 },
      });
      await actions.markMessagesRead(
        {
          commit,
          rootGetters: { 'inboxes/getInbox': () => ({ equipe: true }) },
        },
        { id: 1 }
      );
      vi.runAllTimers();
      expect(commit.mock.calls).toEqual([
        [
          types.UPDATE_MESSAGE_UNREAD_COUNT,
          { id: 1, lastSeen: 5, equipeMarcado: false },
        ],
      ]);
    });
    describe('aba escondida', () => {
      const marcar = equipe =>
        actions.markMessagesRead(
          {
            commit,
            rootGetters: {
              getConversationById: id => ({ id, inbox_id: 7 }),
              'inboxes/getInbox': () => ({ equipe }),
            },
          },
          { id: 1 }
        );

      beforeEach(() => {
        setActivePinia(createPinia());
        axios.post.mockClear();
        axios.post.mockResolvedValue({
          data: { id: 1, agent_last_seen_at: 5, inbox_id: 7 },
        });
      });
      afterEach(() => {
        vi.runAllTimers();
        commit.mockClear();
        vi.restoreAllMocks();
      });

      it('Equipe: não marca lida sem a aba à vista', async () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        await marcar(true);
        expect(axios.post).not.toHaveBeenCalled();
      });

      it('Equipe: marca com a aba à vista', async () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
        await marcar(true);
        expect(axios.post).toHaveBeenCalledTimes(1);
      });

      it('fora da Equipe: marca igual, com a aba escondida', async () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        await marcar(false);
        expect(axios.post).toHaveBeenCalledTimes(1);
      });
    });
    it('fora da Equipe não mexe no selo', async () => {
      axios.post.mockResolvedValue({
        data: { id: 1, agent_last_seen_at: 5, inbox_id: 7 },
      });
      await actions.markMessagesRead(
        {
          commit,
          rootGetters: { 'inboxes/getInbox': () => ({ equipe: false }) },
        },
        { id: 1 }
      );
      vi.runAllTimers();
      expect(commit.mock.calls).toEqual([
        [types.UPDATE_MESSAGE_UNREAD_COUNT, { id: 1, lastSeen: 5 }],
      ]);
    });
  });

  describe('selo @ da Equipe', () => {
    const MIM = '[@Eu](mention://user/1/Eu) oi';
    const TODOS = '[@todos](mention://todos/0/todos) oi';
    const contexto = (chat, equipe = true) => ({
      commit,
      dispatch: vi.fn(),
      state: {
        allConversations: [
          {
            id: 1,
            inbox_id: 7,
            unread_count: 0,
            messages: [],
            equipe_tipo: 'grupo',
            ...chat,
          },
        ],
      },
      rootGetters: {
        'inboxes/getInbox': () => ({ equipe }),
        getCurrentUserID: 1,
      },
    });
    const mensagem = (content, senderId = 2) => ({
      id: 10,
      message_type: 1,
      conversation_id: 1,
      content,
      sender: { id: senderId, type: 'user' },
    });
    const adicionar = (content, chat, senderId) => {
      const msg = mensagem(content, senderId);
      actions.addMessage(contexto(chat), msg);
      return msg.conversation.equipe_marcado;
    };

    it('mensagem de colega que me marca acende', () => {
      expect(adicionar(MIM)).toBe(true);
    });
    it('marcação de outra pessoa não acende', () => {
      expect(adicionar('[@Ana](mention://user/12/Ana) oi')).toBe(false);
    });
    it('mensagem sem marcação não apaga o selo aceso', () => {
      expect(adicionar('oi', { equipe_marcado: true })).toBe(true);
    });
    it('minha própria mensagem não acende', () => {
      expect(adicionar(MIM, {}, 1)).toBe(false);
    });
    it('@todos acende no grupo', () => {
      expect(adicionar(TODOS)).toBe(true);
    });
    it('@todos não acende na 1:1, mas o @ direto sim', () => {
      const direta = { equipe_tipo: '1a1' };
      expect(adicionar(TODOS, direta)).toBe(false);
      expect(adicionar(MIM, direta)).toBe(true);
    });
    it('mensagem repetida não acende', () => {
      expect(adicionar(MIM, { messages: [{ id: 10 }] })).toBe(false);
    });
    it('edição (updateMessage) não acende e mantém o valor', () => {
      const msg = mensagem(MIM);
      actions.updateMessage(contexto(), msg);
      expect(msg.conversation.equipe_marcado).toBe(false);
      const outra = mensagem('oi');
      actions.updateMessage(contexto({ equipe_marcado: true }), outra);
      expect(outra.conversation.equipe_marcado).toBe(true);
    });
    it('fora da Equipe a mensagem não ganha o campo', () => {
      const msg = mensagem(MIM);
      actions.addMessage(contexto({}, false), msg);
      expect(msg.conversation).toBeUndefined();
    });
  });

  describe('updateMessage na Equipe', () => {
    const atualizar = (messages, equipe = true, extra = {}) => {
      const local = vi.fn();
      const msg = {
        id: 10,
        message_type: 1,
        conversation_id: 1,
        created_at: 123,
        ...extra,
      };
      actions.updateMessage(
        {
          commit: local,
          dispatch: vi.fn(),
          state: {
            allConversations: [{ id: 1, inbox_id: 7, messages, timestamp: 9 }],
          },
          rootGetters: {
            'inboxes/getInbox': () => ({ equipe }),
            getCurrentUserID: 1,
          },
        },
        msg
      );
      return { local, msg };
    };

    it('ignora mensagem que não está carregada', () => {
      const { local } = atualizar([{ id: 11 }]);
      expect(local).not.toHaveBeenCalled();
    });

    it('mensagem apagada não carregada segue a mesma regra', () => {
      const { local } = atualizar([{ id: 11 }], true, {
        content_attributes: { deleted: true },
      });
      expect(local).not.toHaveBeenCalled();
    });

    it('atualiza a mensagem carregada', () => {
      const { local, msg } = atualizar([{ id: 10 }]);
      expect(local).toHaveBeenCalledWith(types.ADD_MESSAGE, msg);
    });

    it('mensagem pendente (echo_id) conta como carregada', () => {
      const { local, msg } = atualizar([{ id: 'tmp' }], true, {
        echo_id: 'tmp',
      });
      expect(local).toHaveBeenCalledWith(types.ADD_MESSAGE, msg);
    });

    it('fora da Equipe segue igual, carregada ou não', () => {
      const { local, msg } = atualizar([{ id: 11 }], false);
      expect(local).toHaveBeenCalledWith(types.ADD_MESSAGE, msg);
    });
  });

  describe('#fetchAllConversations', () => {
    it('com falha de rede marca a falha', async () => {
      axios.get.mockRejectedValue(new Error('rede'));
      await actions.fetchAllConversations({
        commit,
        dispatch: vi.fn(),
        state: { conversationFilters: {} },
      });
      expect(commit.mock.calls).toEqual([
        ['SET_LIST_LOADING_STATUS'],
        ['SET_LIST_LOAD_ERROR'],
      ]);
    });
  });

  describe('#setActiveChat', () => {
    it('primeira busca falhou: libera a tela sem dar a conversa por carregada', async () => {
      await actions.setActiveChat(
        { commit, dispatch: vi.fn().mockRejectedValue(new Error('rede')) },
        { data: { id: 42, messages: [{ id: 100 }] } }
      );
      expect(commit).toHaveBeenCalledWith(types.SET_CHAT_DATA_FAILED, 42);
      expect(commit).not.toHaveBeenCalledWith(types.SET_CHAT_DATA_FETCHED, 42);
    });

    it('conversa sem mensagens carregadas também é liberada', async () => {
      await actions.setActiveChat(
        { commit, dispatch: vi.fn() },
        { data: { id: 43, messages: [] } }
      );
      expect(commit).toHaveBeenCalledWith(types.SET_CHAT_DATA_FETCHED, 43);
    });
  });
});
