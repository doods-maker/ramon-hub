import { ref } from 'vue';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import Message from '../Message.vue';
import MessageMeta from '../MessageMeta.vue';
import MessageError from '../MessageError.vue';
import AvatarDaMensagem from 'dashboard/routes/dashboard/ramon/components/conversation/AvatarDaMensagem.vue';
import { useEquipeStore } from 'dashboard/stores/equipe';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import { FADE_ENTRADA } from 'dashboard/routes/dashboard/ramon/helpers/ui';

const CAIXA_EQUIPE = 7;
const CAIXA_CLIENTE = 8;
const EU = 1;
const COLEGA = 2;

const conversas = { 43: {} };
const papel = ref('agent');
const canalWhats = ref(false);

vi.mock('dashboard/composables/store', () => ({
  useMapGetter: key =>
    ({
      'inboxes/getInbox': ref(id => ({ id, equipe: id === 7 })),
      getConversationById: ref(id => conversas[id]),
      getCurrentRole: papel,
      getCurrentUser: ref({ id: 1, name: 'Eduardo Schlata', avatar_url: '' }),
      getSelectedChatAttachments: ref([]),
      getAutoTranslate: ref({}),
      getMessageTranslationState: ref(() => ({})),
    })[key] ?? ref(null),
}));
vi.mock('dashboard/composables/useInbox', () => ({
  useInbox: () =>
    new Proxy(
      {},
      {
        get: (_, chave) =>
          chave === 'isAWhatsAppChannel' ? canalWhats : ref(false),
      }
    ),
}));
vi.mock('dashboard/composables/useTranslations', () => ({
  useTranslations: () => ({
    hasTranslations: ref(false),
    translationContent: ref(''),
  }),
}));
vi.mock('dashboard/composables', () => ({ useTrack: vi.fn() }));
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }) }));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: k => k, locale: ref('en') }),
}));
vi.mock('shared/composables/useBranding', () => ({
  useBranding: () => ({ replaceInstallationName: s => s }),
}));
vi.mock('next/avatar/Avatar.vue', () => ({
  default: {
    name: 'AvatarFalso',
    props: ['size', 'roundedFull'],
    render: () => null,
  },
}));
vi.mock(
  'dashboard/routes/dashboard/ramon/components/equipe/EquipeReacoes.vue',
  () => ({
    default: {
      name: 'ReacoesFalsas',
      props: ['reacoes', 'podeReagir'],
      emits: ['responder'],
      render: () => null,
    },
  })
);
vi.mock(
  'dashboard/modules/conversations/components/MessageContextMenu.vue',
  () => ({
    default: {
      name: 'MenuFalso',
      props: ['enabledOptions'],
      render: () => null,
    },
  })
);

const ATIVIDADE = 2;

const montar = (props = {}) =>
  mount(Message, {
    props: {
      id: 10,
      messageType: 1,
      status: 'sent',
      content: 'Oi',
      conversationId: 43,
      createdAt: 1732195656,
      currentUserId: EU,
      inboxId: CAIXA_EQUIPE,
      senderId: COLEGA,
      senderType: 'User',
      sender: { id: COLEGA, name: 'Brenda', thumbnail: '', type: 'user' },
      ...props,
    },
    global: {
      directives: { 'dompurify-html': () => {} },
      stubs: { RamonEventBubble: true },
      mocks: { $t: k => k },
    },
  });

const container = w => w.find('.message-bubble-container').classes();
const bolha = w => w.find('[data-bubble-name="text"]').classes().join(' ');
const minha = {
  senderId: EU,
  sender: { id: EU, name: 'Eduardo', thumbnail: '', type: 'user' },
};
const semAutor = { sender: null, senderId: null, senderType: null };
const menu = w =>
  w.findComponent({ name: 'MenuFalso' }).props('enabledOptions');
const participantes = lista => {
  useEquipeStore().participantes[43] = lista.map(id => ({ id }));
};

describe('Message na caixa Equipe', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    papel.value = 'agent';
    canalWhats.value = false;
    conversas[43] = { id: 43, equipe_tipo: 'grupo', equipe_pessoas: [] };
  });

  describe('mensagem de atividade', () => {
    it('não aparece na Equipe', () => {
      const w = montar({ messageType: ATIVIDADE, content: 'Reaberta' });
      expect(w.find('.message-bubble-container').exists()).toBe(false);
    });

    it('com ramonEvent: invólucro w-full (cartão do rastro chega a 440); atividade nativa não', () => {
      const involucro = w => w.find('.message-bubble-container > div');
      const comRastro = montar({
        messageType: ATIVIDADE,
        content: 'IA leu a mensagem',
        contentAttributes: { ramonEvent: 'tool_lida' },
        inboxId: CAIXA_CLIENTE,
      });
      const nativa = montar({
        messageType: ATIVIDADE,
        content: 'Reaberta',
        inboxId: CAIXA_CLIENTE,
      });
      expect(involucro(comRastro).classes()).toContain('w-full');
      expect(involucro(nativa).classes()).not.toContain('w-full');
    });

    it('fora da Equipe segue aparecendo', () => {
      const w = montar({
        messageType: ATIVIDADE,
        content: 'Reaberta',
        inboxId: CAIXA_CLIENTE,
      });
      expect(w.find('.message-bubble-container').exists()).toBe(true);
    });
  });

  describe('lado e cor', () => {
    it('minha mensagem fica à direita, no verde', () => {
      const w = montar(minha);
      expect(container(w)).toContain('justify-end');
      expect(bolha(w)).toContain('ramon-enviada');
    });

    it('colega fica à esquerda, no cinza', () => {
      const w = montar();
      expect(container(w)).toContain('justify-start');
      expect(bolha(w)).toContain('bg-n-slate-4');
      expect(bolha(w)).not.toContain('ramon-enviada');
    });

    it('admin de fora vê os dois lados à esquerda', () => {
      const w1 = montar({ currentUserId: 99 });
      const w2 = montar({ ...minha, currentUserId: 99 });
      expect(container(w1)).toContain('justify-start');
      expect(container(w2)).toContain('justify-start');
    });

    it('em envio continua à direita, mesmo sem autor', () => {
      const w = montar({
        status: 'progress',
        senderId: null,
        senderType: null,
        sender: { name: 'Eduardo', thumbnail: '' },
      });
      expect(container(w)).toContain('justify-end');
      expect(bolha(w)).toContain('ramon-enviada');
    });

    it('sem autor gravado (usuário apagado) fica à esquerda, no cinza', () => {
      const w = montar(semAutor);
      expect(container(w)).toContain('justify-start');
      expect(bolha(w)).toContain('bg-n-slate-4');
    });

    it('falha local, ainda sem autor, continua à direita', () => {
      const w = montar({ ...semAutor, status: 'failed' });
      expect(container(w)).toContain('justify-end');
    });

    it('fora da Equipe, mensagem sem autor segue à direita', () => {
      const w = montar({ ...semAutor, inboxId: CAIXA_CLIENTE });
      expect(container(w)).toContain('justify-end');
    });

    it('fora da Equipe, agente segue à direita no verde', () => {
      const w = montar({ inboxId: CAIXA_CLIENTE });
      expect(container(w)).toContain('justify-end');
      expect(bolha(w)).toContain('ramon-enviada');
    });
  });

  describe('nome e foto', () => {
    const foto = w => w.findComponent({ name: 'AvatarFalso' }).exists();
    const nome = w => w.find('[data-testid="equipe-autor"]');

    it('grupo: nome na primeira do bloco', () => {
      expect(nome(montar({ primeiroDoAutor: true })).text()).toBe('Brenda');
      expect(nome(montar({ primeiroDoAutor: false })).exists()).toBe(false);
    });

    it('foto redonda de 28 px', () => {
      const avatar = montar({ primeiroDoAutor: true }).findComponent({
        name: 'AvatarFalso',
      });
      expect(avatar.props()).toMatchObject({ size: 28, roundedFull: true });
    });

    it('fora da Equipe a minha foto é de pessoa, 28', () => {
      const avatar = montar({
        inboxId: CAIXA_CLIENTE,
        ...minha,
      }).findComponent(AvatarDaMensagem);
      expect(avatar.props()).toMatchObject({
        tipo: 'pessoa',
        tamanho: 28,
        nome: 'Eduardo',
      });
    });

    it('grupo: foto só na primeira do bloco, junto do nome', () => {
      const primeira = { primeiroDoAutor: true, groupWithNext: true };
      const ultima = { primeiroDoAutor: false, groupWithNext: false };
      expect(foto(montar(primeira))).toBe(true);
      expect(foto(montar(ultima))).toBe(false);
    });

    it('sem autor gravado: sem nome e sem a foto de bot', () => {
      const w = montar({ ...semAutor, primeiroDoAutor: true });
      expect(nome(w).exists()).toBe(false);
      expect(foto(w)).toBe(false);
    });

    it('fora da Equipe o avatar some só quando agrupada', () => {
      const cliente = { ...minha, inboxId: CAIXA_CLIENTE };
      const avatar = w => w.findComponent(AvatarDaMensagem).exists();
      expect(avatar(montar({ ...cliente, groupWithNext: false }))).toBe(true);
      expect(avatar(montar({ ...cliente, groupWithNext: true }))).toBe(false);
    });

    it('minha mensagem não tem nome nem foto', () => {
      const w = montar({ ...minha, primeiroDoAutor: true });
      expect(nome(w).exists()).toBe(false);
      expect(foto(w)).toBe(false);
    });

    it('1:1 de quem participa não tem nome nem foto', () => {
      conversas[43] = {
        id: 43,
        equipe_tipo: '1a1',
        equipe_pessoas: [{ id: EU }, { id: COLEGA }],
      };
      const w = montar({ primeiroDoAutor: true });
      expect(nome(w).exists()).toBe(false);
      expect(foto(w)).toBe(false);
    });

    it('1:1 lida por admin de fora mostra nome e foto', () => {
      conversas[43] = {
        id: 43,
        equipe_tipo: '1a1',
        equipe_pessoas: [{ id: COLEGA }, { id: 3 }],
      };
      const w = montar({ currentUserId: 99, primeiroDoAutor: true });
      expect(nome(w).text()).toBe('Brenda');
      expect(foto(w)).toBe(true);
    });

    it('fora da Equipe não mostra o nome', () => {
      const w = montar({ inboxId: CAIXA_CLIENTE, primeiroDoAutor: true });
      expect(nome(w).exists()).toBe(false);
    });
  });

  describe('marcação', () => {
    const marcado = w => bolha(w).includes('shadow-[inset_3px');

    it('marca quem foi citado, com fileta', () => {
      const content = `[@Eduardo](mention://user/${EU}/Eduardo) chegou?`;
      expect(marcado(montar({ content }))).toBe(true);
      expect(marcado(montar({ content: 'sem marca' }))).toBe(false);
    });

    it('@todos marca o colega, mas não a própria mensagem', () => {
      const content = '[@todos](mention://todos/0/todos) reunião';
      expect(marcado(montar({ content }))).toBe(true);
      expect(marcado(montar({ ...minha, content }))).toBe(false);
    });

    it('@todos não marca admin de fora', () => {
      participantes([COLEGA, 3]);
      const content = '[@todos](mention://todos/0/todos) reunião';
      expect(marcado(montar({ content, currentUserId: 99 }))).toBe(false);
    });

    it('fora da Equipe não marca', () => {
      const content = `[@Eduardo](mention://user/${EU}/Eduardo) chegou?`;
      const w = montar({ content, inboxId: CAIXA_CLIENTE });
      expect(marcado(w)).toBe(false);
    });
  });

  describe('menu', () => {
    it('só copiar, responder e apagar', () => {
      expect(Object.keys(menu(montar(minha))).sort()).toEqual([
        'copy',
        'delete',
        'equipe',
        'replyTo',
      ]);
    });

    it('autor apaga, mesmo com a lista ainda sem carregar', () => {
      expect(menu(montar(minha)).delete).toBe(true);
    });

    it('colega não apaga', () => {
      participantes([EU, COLEGA]);
      expect(menu(montar()).delete).toBe(false);
    });

    it('admin que participa apaga a do colega', () => {
      papel.value = 'administrator';
      participantes([EU, COLEGA]);
      expect(menu(montar()).delete).toBe(true);
    });

    it('admin sem a lista carregada não apaga a do colega', () => {
      papel.value = 'administrator';
      expect(menu(montar()).delete).toBe(false);
    });

    it('admin de fora só copia', () => {
      papel.value = 'administrator';
      participantes([COLEGA, 3]);
      const w = montar({
        currentUserId: 99,
        inboxSupportsReplyTo: { outgoing: true },
      });
      expect(menu(w)).toEqual({
        equipe: true,
        copy: true,
        delete: false,
        replyTo: false,
      });
    });

    it('responder segue a caixa (Task 7)', () => {
      const w = montar({ inboxSupportsReplyTo: { outgoing: true } });
      expect(menu(w).replyTo).toBe(true);
    });

    it('sem nenhuma opção o menu nem monta', () => {
      participantes([COLEGA, 3]);
      const w = montar({
        content: null,
        currentUserId: 99,
        attachments: [{ id: 1, fileType: 'file', dataUrl: 'x.pdf' }],
      });
      expect(w.findComponent({ name: 'MenuFalso' }).exists()).toBe(false);
    });

    it('fora da Equipe o menu mantém as opções de atendimento', () => {
      const w = montar({ inboxId: CAIXA_CLIENTE });
      expect(menu(w).equipe).toBeUndefined();
      expect(menu(w)).toEqual(
        expect.objectContaining({
          copy: true,
          delete: true,
          cannedResponse: true,
          copyLink: true,
          translate: true,
        })
      );
    });
  });

  describe('hora na linha do texto', () => {
    const hora = w => w.findComponent(MessageMeta).classes();
    const anexo = { id: 1, fileType: 'file', dataUrl: 'x.pdf' };

    it('texto puro: hora sobre a última linha, com espaço reservado', () => {
      const w = montar();
      expect(hora(w)).toContain('absolute');
      expect(bolha(w)).toContain('relative');
      expect(bolha(w)).toContain('after:inline-block');
    });

    it('texto com anexo: hora abaixo, sem sobrepor o anexo', () => {
      const w = montar({ attachments: [anexo, { ...anexo, id: 2 }] });
      expect(hora(w)).not.toContain('absolute');
      expect(hora(w)).toContain('justify-end');
      expect(bolha(w)).not.toContain('after:inline-block');
    });

    it('fora da Equipe a hora fica fora da bolha, 4 abaixo e recuada 6', () => {
      const w = montar({ inboxId: CAIXA_CLIENTE });
      const meta = w.findComponent(MessageMeta);
      expect(
        w.find('[data-bubble-name="text"]').findComponent(MessageMeta).exists()
      ).toBe(false);
      expect(meta.classes()).toEqual(
        expect.arrayContaining(['mt-1', 'px-1.5'])
      );
    });

    it('e-mail: uma hora só, dentro do cartão', () => {
      const w = montar({
        inboxId: CAIXA_CLIENTE,
        isEmailInbox: true,
        messageType: 1,
        ...semAutor,
      });
      expect(w.findAllComponents(MessageMeta)).toHaveLength(1);
      expect(
        w.find('[data-bubble-name="email"]').findComponent(MessageMeta).exists()
      ).toBe(true);
    });
  });

  describe('áudio', () => {
    const audio = {
      content: null,
      attachments: [
        { id: 1, fileType: 'audio', dataUrl: 'https://x.invalid/a.wav' },
      ],
    };
    const bolhaAudio = w => w.find('[data-bubble-name="audio"]');

    it('colega: dentro da bolha cinza, com a hora dentro', () => {
      const w = montar(audio);
      const classes = bolhaAudio(w).classes();
      expect(classes).toContain('bg-n-slate-4');
      expect(classes).not.toContain('bg-transparent');
      expect(bolhaAudio(w).find('time').exists()).toBe(true);
    });

    it('minha: dentro da bolha verde', () => {
      const classes = bolhaAudio(montar({ ...audio, ...minha })).classes();
      expect(classes.join(' ')).toContain('ramon-enviada');
      expect(classes).not.toContain('bg-transparent');
    });

    it('o player perde o cartão à parte só na Equipe', () => {
      const cartao = w =>
        bolhaAudio(w).find('.skip-context-menu').classes().join(' ');
      expect(cartao(montar(audio))).toContain('!bg-transparent');
      expect(
        cartao(montar({ ...audio, inboxId: CAIXA_CLIENTE }))
      ).not.toContain('!bg-transparent');
    });

    it('fora da Equipe segue o cartão transparente', () => {
      const w = montar({ ...audio, inboxId: CAIXA_CLIENTE });
      expect(bolhaAudio(w).classes()).toContain('bg-transparent');
    });
  });

  describe('reações', () => {
    const reacoes = w => w.findComponent({ name: 'ReacoesFalsas' });
    const com = {
      contentAttributes: {
        ramonReacoes: [{ userId: 3, userName: 'Bia', emoji: '🙏' }],
      },
    };

    it('quem participa pode reagir e recebe as reações da mensagem', () => {
      participantes([EU, COLEGA]);
      const props = reacoes(montar(com)).props();
      expect(props.podeReagir).toBe(true);
      expect(props.reacoes).toEqual(com.contentAttributes.ramonReacoes);
    });

    it('a grade é a âncora e o gatilho da barra', () => {
      const grade = montar(com).find('.grid');
      expect(grade.classes()).toEqual(
        expect.arrayContaining(['relative', 'group/equipe'])
      );
      expect(grade.attributes('tabindex')).toBe('-1');
    });

    it('admin de fora e lista sem carregar não reagem, mas veem', () => {
      expect(reacoes(montar(com)).props('podeReagir')).toBe(false);
      participantes([COLEGA, 3]);
      const w = montar({ ...com, currentUserId: 99 });
      expect(reacoes(w).props('podeReagir')).toBe(false);
      expect(reacoes(w).props('reacoes')).toHaveLength(1);
    });

    it('apagada, em envio ou com falha: nada aparece', () => {
      const apagada = { contentAttributes: { deleted: true } };
      expect(reacoes(montar(apagada)).exists()).toBe(false);
      expect(reacoes(montar({ status: 'progress' })).exists()).toBe(false);
      expect(reacoes(montar({ status: 'failed' })).exists()).toBe(false);
    });

    it('a barra da reação responde pelo mesmo caminho do menu', () => {
      const w = montar();
      const emite = vi.spyOn(emitter, 'emit');
      reacoes(w).vm.$emit('responder');
      expect(emite).toHaveBeenCalledWith(
        BUS_EVENTS.TOGGLE_REPLY_TO_MESSAGE,
        expect.objectContaining({ id: 10 })
      );
    });

    it('fora da Equipe não monta nem muda a grade', () => {
      const w = montar({ ...com, inboxId: CAIXA_CLIENTE });
      expect(reacoes(w).exists()).toBe(false);
      expect(w.find('.grid').classes()).not.toContain('relative');
      expect(w.find('.grid').attributes('tabindex')).toBeUndefined();
    });
  });

  it('hora em HH:mm, mesmo em ano anterior', () => {
    const w = montar({ createdAt: 1600000000 });
    expect(w.find('time').text()).toMatch(/^\d{2}:\d{2}$/);
  });

  it('fora da Equipe a hora também sai em HH:mm', () => {
    const w = montar({ createdAt: 1600000000, inboxId: CAIXA_CLIENTE });
    expect(w.find('time').text()).toMatch(/^\d{2}:\d{2}$/);
  });

  it('colega não mostra status de envio', () => {
    const status = w => w.findComponent({ name: 'MessageStatus' }).exists();
    expect(status(montar())).toBe(false);
    expect(status(montar(minha))).toBe(true);
  });

  describe('fora da Equipe: fio LiderHub', () => {
    const cliente = { inboxId: CAIXA_CLIENTE };
    const contato = {
      ...cliente,
      messageType: 0,
      senderType: 'Contact',
      sender: { id: 50, name: 'Valdir Rosa', thumbnail: '', type: 'contact' },
    };

    it('contato à esquerda com avatar 28 e selo na caixa WhatsApp', () => {
      canalWhats.value = true;
      const w = montar(contato);
      expect(container(w)).toContain('justify-start');
      expect(w.findComponent(AvatarDaMensagem).props()).toMatchObject({
        tipo: 'contato',
        tamanho: 28,
        selo: true,
      });
    });
    it('Instagram: avatar do contato sem selo', () => {
      canalWhats.value = false;
      expect(
        montar(contato).findComponent(AvatarDaMensagem).props('selo')
      ).toBe(false);
    });
    it('IA: avatar quadrado', () => {
      expect(
        montar({ ...cliente, ...semAutor })
          .findComponent(AvatarDaMensagem)
          .props('tipo')
      ).toBe('ia');
    });
    it('em envio ou com falha local, sem autor: meu avatar, nunca o da IA', () => {
      ['progress', 'failed'].forEach(status => {
        const avatar = montar({
          ...cliente,
          ...semAutor,
          status,
        }).findComponent(AvatarDaMensagem);
        expect(avatar.props()).toMatchObject({
          tipo: 'pessoa',
          nome: 'Eduardo Schlata',
        });
      });
    });
    it('falha do canal (externalError) sem autor: autor real, nunca quem está olhando', () => {
      const falhaDoCanal = {
        ...cliente,
        ...semAutor,
        status: 'failed',
        contentAttributes: { externalError: 'Janela de 24 h fechada' },
      };
      const ia = montar(falhaDoCanal).findComponent(AvatarDaMensagem);
      expect(ia.props('tipo')).toBe('ia');
      expect(ia.props('nome')).not.toBe('Eduardo Schlata');
      const integracao = montar({
        ...falhaDoCanal,
        additionalAttributes: { senderName: 'Slack' },
      }).findComponent(AvatarDaMensagem);
      expect(integracao.props()).toMatchObject({
        tipo: 'pessoa',
        nome: 'Slack',
      });
    });
    it('agrupada: sem avatar e sem hora, 4 px até a próxima; última a 16', () => {
      const agrupada = montar({ ...contato, groupWithNext: true });
      expect(agrupada.findComponent(AvatarDaMensagem).exists()).toBe(false);
      expect(agrupada.findComponent(MessageMeta).exists()).toBe(false);
      expect(container(agrupada)).toContain('mb-1');
      expect(container(montar(contato))).toContain('mb-4');
    });
    it('bolha limitada ao menor de 65 % e 560 px, coluna de 28 reservada', () => {
      expect(montar(contato).find('.grid').classes()).toContain(
        'grid-cols-[28px_fit-content(min(65%,560px))]'
      );
      expect(
        montar({ ...cliente, ...minha })
          .find('.grid')
          .classes()
      ).toContain('grid-cols-[fit-content(min(65%,560px))_28px]');
    });
    it('enviada: hora alinhada à direita', () => {
      expect(
        montar({ ...cliente, ...minha })
          .findComponent(MessageMeta)
          .classes()
      ).toContain('justify-end');
    });
    it('bolha nova entra com fade de 100 ms; a antiga não pisca', () => {
      const agora = Math.floor(Date.now() / 1000);
      expect(container(montar({ ...contato, createdAt: agora }))).toContain(
        FADE_ENTRADA
      );
      expect(container(montar(contato))).not.toContain(FADE_ENTRADA);
    });
    it('atividade: 12 abaixo (o P17 conta com este mb-3)', () => {
      const w = montar({ ...cliente, messageType: 2, content: 'Reaberta' });
      expect(container(w)).toContain('mb-3');
      expect(container(w)).not.toContain('mb-4');
    });
    it('falhou sem motivo do canal: a linha de falha fica no lugar da hora', () => {
      const w = montar({ ...cliente, ...minha, status: 'failed' });
      expect(w.findComponent(MessageError).exists()).toBe(true);
      expect(w.findComponent(MessageMeta).exists()).toBe(false);
    });
    it('falhou com motivo do canal: 4 abaixo, sem o gap-y-2 de hoje', () => {
      const w = montar({
        ...cliente,
        ...minha,
        contentAttributes: { externalError: 'Janela de 24 h fechada' },
      });
      expect(w.findComponent(MessageError).props('error')).toBe(
        'Janela de 24 h fechada'
      );
      expect(w.find('.grid').classes()).not.toContain('gap-y-2');
    });
  });
});
