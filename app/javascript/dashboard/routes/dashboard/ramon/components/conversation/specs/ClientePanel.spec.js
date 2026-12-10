import { h, reactive } from 'vue';
import { enableAutoUnmount, mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import API from 'dashboard/api/ramonAndamento';
import { useAlert } from 'dashboard/composables';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import ClientePanel from '../ClientePanel.vue';
import { useAbaDoCliente } from '../../../composables/useAbaDoCliente';
import {
  AGORA,
  CHAT_ESCRITORIO,
  CLIENTE_OK,
  INBOX_ESCRITORIO,
} from './fixtures/clienteAdvbox';

vi.mock('dashboard/api/ramonAndamento', () => ({
  default: { cliente: vi.fn(), clientes: vi.fn(), cpf: vi.fn() },
}));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}(${Object.values(p).join('|')})` : k),
  }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('shared/helpers/clipboard', () => ({ copyTextToClipboard: vi.fn() }));

const stub = name => ({
  name,
  props: ['processo', 'variante', 'contactId', 'conversationId'],
  render: () => h('div'),
});

let chat;
// Outra conversa aberta no meio da atribuição (getSelectedChat muda; a atribuída fica por id).
const troca = reactive({ chat: null });
// Times em minúsculas, como o Chatwoot grava.
const TIMES = [
  { id: 3, name: 'recepção' },
  { id: 4, name: 'controladoria' },
  { id: 5, name: 'advogados' },
];
let membros;
let acoes;
const montar = (props = {}, opcoes = {}) =>
  mount(ClientePanel, {
    props: { conversationId: 318, ...props },
    ...opcoes,
    global: {
      plugins: [
        createStore({
          getters: {
            getSelectedChat: () => troca.chat || chat,
            getConversationById: () => id =>
              [troca.chat, chat].find(c => c?.id === id),
            'inboxes/getInbox': () => id =>
              id === INBOX_ESCRITORIO.id ? INBOX_ESCRITORIO : undefined,
            'teams/getTeams': () => TIMES,
            'teamMembers/getTeamMembers': () => id => membros[id] || [],
          },
          actions: {
            assignAgent: (_, p) => acoes.assignAgent(p),
            assignTeam: (_, p) => acoes.assignTeam(p),
            'teamMembers/get': (_, p) => acoes.membros(p),
          },
        }),
      ],
      stubs: {
        ContactConversations: stub('ContactConversations'),
        ArquivosRecebidos: stub('ArquivosRecebidos'),
        CartaoProcesso: stub('CartaoProcesso'),
      },
    },
  });
const pegar = (w, id) => w.get(`[data-testid="${id}"]`);
const existe = (w, id) => w.find(`[data-testid="${id}"]`).exists();
const responde = data => API.cliente.mockResolvedValue({ data });
const comCidade = cidade => ({
  data: { ...CLIENTE_OK, cliente: { ...CLIENTE_OK.cliente, cidade } },
});

// Painel esquecido montado também ouviria o pedido de aba (em produção há um só).
enableAutoUnmount(afterEach);

describe('ClientePanel', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(AGORA);
    chat = reactive(structuredClone(CHAT_ESCRITORIO));
    troca.chat = null;
    membros = {};
    // As actions do core só gravam no estado quando o servidor aceita.
    acoes = {
      assignAgent: vi.fn(({ agentId }) => {
        chat.meta.assignee = agentId ? { id: agentId, name: 'Fulana' } : null;
      }),
      assignTeam: vi.fn(({ teamId }) => {
        chat.meta.team = TIMES.find(x => x.id === teamId) || null;
      }),
      membros: vi.fn(),
    };
    API.cliente.mockReset();
    API.clientes.mockReset();
    API.cpf.mockReset();
    useAlert.mockReset();
    copyTextToClipboard.mockReset();
    responde(CLIENTE_OK);
  });
  afterEach(() => {
    vi.useRealTimers();
    useAbaDoCliente().pedido.value = null;
  });

  it('busca o cliente uma vez por conversa e de novo quando a conversa muda', async () => {
    const w = montar();
    await flushPromises();
    expect(API.cliente).toHaveBeenCalledTimes(1);
    expect(API.cliente).toHaveBeenCalledWith(318, undefined);
    await w.setProps({ conversationId: 319 });
    await flushPromises();
    expect(API.cliente).toHaveBeenLastCalledWith(319, undefined);
  });

  it('resposta atrasada da conversa anterior é descartada', async () => {
    let resolve318;
    API.cliente
      .mockReturnValueOnce(
        new Promise(r => {
          resolve318 = r;
        })
      )
      .mockResolvedValueOnce(comCidade('TUBARÃO/SC'));
    const w = montar();
    await w.setProps({ conversationId: 319 });
    await flushPromises();
    resolve318(comCidade('LAGUNA/SC'));
    await flushPromises();
    expect(pegar(w, 'cliente-linha-cidade').text()).toContain('Tubarão/SC');
  });

  it('carregando: esqueleto e nenhuma seção', () => {
    API.cliente.mockReturnValue(new Promise(() => {}));
    const w = montar();
    expect(existe(w, 'cliente-esqueleto')).toBe(true);
    expect(existe(w, 'cliente-secao-atendimento')).toBe(false);
  });

  it('telefone sem o padding do botão global (alinha com o nome)', async () => {
    const w = montar();
    await flushPromises();
    expect(pegar(w, 'cliente-telefone').classes()).toContain('p-0');
  });

  it('identidade: nome do contato, telefone e "Cliente desde mar 2024 · ADVBOX"', async () => {
    const w = montar();
    await flushPromises();
    expect(pegar(w, 'cliente-nome').text()).toBe('Rosângela Becker');
    expect(pegar(w, 'cliente-telefone').text()).toBe('+55 48 99631-0742');
    expect(pegar(w, 'cliente-desde').text()).toBe(
      'RAMON.CLIENTE_PANEL.DESDE(mar 2024)'
    );
  });

  it('nome longo trunca sem empurrar a coluna de valores', async () => {
    const advogada = 'Dra. Ana Cristina Albuquerque Wolff';
    chat.meta.sender.name = 'Maria Aparecida de Fátima Rodrigues dos Santos';
    responde({
      ...CLIENTE_OK,
      cliente: { ...CLIENTE_OK.cliente, advogada: { nome: advogada } },
    });
    const w = montar();
    await flushPromises();
    expect(pegar(w, 'cliente-nome').classes()).toEqual(
      expect.arrayContaining(['truncate', 'min-w-0'])
    );
    const nome = pegar(w, 'cliente-linha-advogada')
      .findAll('span')
      .find(s => s.text() === advogada);
    expect(nome.classes()).toContain('truncate');
  });

  it('seções na ordem ATENDIMENTO, CLIENTE, PROCESSOS', async () => {
    const w = montar();
    await flushPromises();
    const ids = w
      .findAll('[data-testid^="cliente-secao-"]')
      .map(s => s.attributes('data-testid'));
    expect(ids).toEqual([
      'cliente-secao-atendimento',
      'cliente-secao-cliente',
      'cliente-secao-processos',
    ]);
  });

  it('ATENDIMENTO: protocolo #318 em mono, Pendente com "Conferir andamento", canal da caixa', async () => {
    const w = montar();
    await flushPromises();
    expect(pegar(w, 'cliente-linha-protocolo').text()).toContain('#318');
    expect(pegar(w, 'cliente-linha-status').text()).toContain(
      'RAMON.CABECALHO.STATUS.PENDENTE'
    );
    expect(pegar(w, 'cliente-linha-status').text()).toContain(
      'RAMON.CABECALHO.STATUS.MOTIVO_ESCRITORIO'
    );
    expect(pegar(w, 'cliente-linha-canal').text()).toContain(
      'RAMON.LEAD_PANEL.CANAL_WHATSAPP · Escritório'
    );
  });

  it('status Aberta não tem a 2ª linha', async () => {
    chat.status = 'open';
    const w = montar();
    await flushPromises();
    expect(pegar(w, 'cliente-linha-status').text()).not.toContain(
      'MOTIVO_ESCRITORIO'
    );
  });

  it('CLIENTE: CPF mascarado como veio, cidade formatada e "12 mar 2024"', async () => {
    const w = montar();
    await flushPromises();
    expect(pegar(w, 'cliente-linha-cpf').text()).toContain('•••.456.789-••');
    expect(pegar(w, 'cliente-linha-cidade').text()).toContain('Tubarão/SC');
    expect(pegar(w, 'cliente-linha-desde').text()).toContain('12 mar 2024');
  });

  describe('CPF inteiro no clique', () => {
    const CPF = '123.456.789-01';
    // O data-testid vai para a linha (role=button) do LinhaDado.
    const linhaCpf = w => pegar(w, 'cliente-linha-cpf');

    it('sem clique: mascarado, linha botão com title "Mostrar CPF"', async () => {
      const w = montar();
      await flushPromises();
      const linha = linhaCpf(w);
      expect(linha.text()).toContain('•••.456.789-••');
      expect(linha.attributes('role')).toBe('button');
      expect(linha.attributes('title')).toBe('RAMON.CLIENTE_PANEL.MOSTRAR_CPF');
      expect(API.cpf).not.toHaveBeenCalled();
    });

    it('clique: pede uma vez à API e mostra o inteiro em mono; outro clique não pede de novo', async () => {
      API.cpf.mockResolvedValue({ data: { cpf: CPF } });
      const w = montar();
      await flushPromises();
      await linhaCpf(w).trigger('click');
      await flushPromises();
      expect(API.cpf).toHaveBeenCalledTimes(1);
      expect(API.cpf).toHaveBeenCalledWith(318, 1);
      expect(pegar(w, 'cliente-linha-cpf').get('.font-mono').text()).toBe(CPF);
      // segue botão (o foco não sai da linha), sem title, e o clique não pede de novo
      expect(linhaCpf(w).attributes('role')).toBe('button');
      expect(linhaCpf(w).attributes('title')).toBeUndefined();
      await linhaCpf(w).trigger('click');
      await flushPromises();
      expect(API.cpf).toHaveBeenCalledTimes(1);
    });

    it('Enter na linha também mostra e o foco fica nela', async () => {
      API.cpf.mockResolvedValue({ data: { cpf: CPF } });
      const w = montar({}, { attachTo: document.body });
      await flushPromises();
      const linha = linhaCpf(w);
      linha.element.focus();
      await linha.trigger('keydown', { key: 'Enter' });
      await flushPromises();
      expect(API.cpf).toHaveBeenCalledTimes(1);
      expect(pegar(w, 'cliente-linha-cpf').text()).toContain(CPF);
      expect(document.activeElement).toBe(linhaCpf(w).element);
      expect(document.activeElement).toBe(linha.element);
    });

    it('trocar de conversa volta ao mascarado (sem guardar o CPF)', async () => {
      API.cpf.mockResolvedValue({ data: { cpf: CPF } });
      const w = montar();
      await flushPromises();
      await linhaCpf(w).trigger('click');
      await flushPromises();
      await w.setProps({ conversationId: 319 });
      await flushPromises();
      expect(pegar(w, 'cliente-linha-cpf').text()).toContain('•••.456.789-••');
      expect(pegar(w, 'cliente-linha-cpf').text()).not.toContain(CPF);
    });

    it('resposta atrasada da conversa anterior não aparece na nova', async () => {
      let resolver;
      API.cpf.mockReturnValue(
        new Promise(r => {
          resolver = r;
        })
      );
      const w = montar();
      await flushPromises();
      await linhaCpf(w).trigger('click');
      await w.setProps({ conversationId: 319 });
      await flushPromises();
      resolver({ data: { cpf: CPF } });
      await flushPromises();
      expect(pegar(w, 'cliente-linha-cpf').text()).not.toContain(CPF);
    });

    it.each([
      [503, 'advbox_fora', 'RAMON.ANDAMENTO.ADVBOX_FORA'],
      [422, 'sem_cpf', 'RAMON.CLIENTE_PANEL.SEM_CPF'],
      [500, undefined, 'RAMON.CLIENTE_PANEL.CPF_ERRO'],
    ])('erro %i: avisa e fica mascarado', async (status, situacao, aviso) => {
      API.cpf.mockRejectedValue({ response: { status, data: { situacao } } });
      const w = montar();
      await flushPromises();
      await linhaCpf(w).trigger('click');
      await flushPromises();
      expect(useAlert).toHaveBeenCalledWith(aviso);
      expect(pegar(w, 'cliente-linha-cpf').text()).toContain('•••.456.789-••');
    });

    it('sem CPF no cadastro: linha não é clicável', async () => {
      responde({
        ...CLIENTE_OK,
        cliente: { ...CLIENTE_OK.cliente, cpf_mascarado: null },
      });
      const w = montar();
      await flushPromises();
      await linhaCpf(w).trigger('click');
      expect(linhaCpf(w).attributes('role')).toBeUndefined();
      expect(API.cpf).not.toHaveBeenCalled();
    });
  });

  it('PROCESSOS: um CartaoProcesso de painel por processo, na ordem', async () => {
    const w = montar();
    await flushPromises();
    const cartoes = w.findAllComponents({ name: 'CartaoProcesso' });
    expect(cartoes.map(c => c.props('variante'))).toEqual(['painel', 'painel']);
    expect(cartoes[1].props('processo').protocolo).toBe('2026/118.204');
  });

  it('recolher ATENDIMENTO esconde as linhas e marca aria-expanded=false', async () => {
    const w = montar({}, { attachTo: document.body });
    await flushPromises();
    const botao = w.get('[data-testid="cliente-secao-atendimento"] button');
    await botao.trigger('click');
    expect(pegar(w, 'cliente-linha-protocolo').isVisible()).toBe(false);
    expect(botao.attributes('aria-expanded')).toBe('false');
    w.unmount();
  });

  it('Protocolo copia o número sem o "#" e avisa', async () => {
    copyTextToClipboard.mockResolvedValue();
    const w = montar();
    await flushPromises();
    await pegar(w, 'cliente-linha-protocolo').trigger('click');
    await flushPromises();
    expect(copyTextToClipboard).toHaveBeenCalledWith('318');
    expect(useAlert).toHaveBeenCalledWith('RAMON.LEAD_PANEL.PROTOCOLO_COPIADO');
  });

  // ponytail: o tooltip real do floating-vue (hide: 0) agenda setTimeout(NaN) no clique da aba;
  // só esse aviso do Node é calado aqui, o resto passa.
  const calandoAvisoNaN = async fn => {
    const emitir = process.emitWarning.bind(process);
    const aviso = vi
      .spyOn(process, 'emitWarning')
      .mockImplementation((w, ...r) =>
        String(w).includes('NaN') ? undefined : emitir(w, ...r)
      );
    try {
      await fn();
    } finally {
      aviso.mockRestore();
    }
  };

  it('abas: Processos só com os cartões; Conversas com o contato; Arquivos com os recebidos', () =>
    calandoAvisoNaN(async () => {
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-aba-processos').trigger('click');
      expect(existe(w, 'cliente-secao-atendimento')).toBe(false);
      expect(w.findAllComponents({ name: 'CartaoProcesso' })).toHaveLength(2);
      await pegar(w, 'cliente-aba-conversas').trigger('click');
      const conversas = w.findComponent({ name: 'ContactConversations' });
      expect(conversas.props('contactId')).toBe(77);
      expect(conversas.props('conversationId')).toBe(318);
      await pegar(w, 'cliente-aba-arquivos').trigger('click');
      expect(
        w.findComponent({ name: 'ArquivosRecebidos' }).props('conversationId')
      ).toBe(318);
      const selecionadas = w
        .findAll('[role="tab"]')
        .filter(a => a.attributes('aria-selected') === 'true')
        .map(a => a.attributes('data-testid'));
      expect(selecionadas).toEqual(['cliente-aba-arquivos']);
      // CV-19: um Tab só entra na aba ativa (as outras pelas setas)
      expect(
        w
          .findAll('[role="tab"]')
          .map(a => [a.attributes('data-testid'), a.attributes('tabindex')])
          .filter(([, ti]) => ti === '0')
      ).toEqual([['cliente-aba-arquivos', '0']]);
    }));

  it('aba Conversas sem contato.id fica vazia: os processos não vazam para ela', () =>
    calandoAvisoNaN(async () => {
      chat.meta.sender = { name: 'Rosângela Becker' };
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-aba-conversas').trigger('click');
      expect(w.findComponent({ name: 'ContactConversations' }).exists()).toBe(
        false
      );
      expect(existe(w, 'cliente-secao-processos')).toBe(false);
      expect(w.findAllComponents({ name: 'CartaoProcesso' })).toHaveLength(0);
    }));

  it.each([
    ['cliente sem processo', { ...CLIENTE_OK, processos: [] }],
    [
      'fora do expediente',
      { situacao: 'fora_do_expediente', cliente: null, processos: [] },
    ],
  ])('aba Processos vazia (%s): mostra o vazio próprio', (_, dados) =>
    calandoAvisoNaN(async () => {
      responde(dados);
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-aba-processos').trigger('click');
      expect(pegar(w, 'cliente-sem-processos').text()).toContain(
        'RAMON.CLIENTE_PANEL.SEM_PROCESSOS'
      );
    })
  );

  it('aba Cliente sem processo não mostra o vazio de Processos', async () => {
    responde({ ...CLIENTE_OK, processos: [] });
    const w = montar();
    await flushPromises();
    expect(existe(w, 'cliente-sem-processos')).toBe(false);
  });

  it('busca que falha avisa com a mesma frase do botão Andamento', async () => {
    vi.useRealTimers(); // reinstala: o beforeEach só falsificou o Date
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(AGORA);
    responde({ situacao: 'escolher', cliente: null, processos: [] });
    API.clientes.mockRejectedValue(new Error('rede'));
    const w = montar();
    await vi.advanceTimersByTimeAsync(0);
    await pegar(w, 'cliente-buscar').trigger('click');
    await w.get('input').setValue('rosangela');
    await vi.advanceTimersByTimeAsync(400);
    expect(useAlert).toHaveBeenCalledWith('RAMON.ANDAMENTO.ERRO');
  });

  it('X: sem slot emite close; o slot fechar entra na barra no lugar dele', async () => {
    const w = montar();
    await pegar(w, 'cliente-panel-close').trigger('click');
    expect(w.emitted('close')).toHaveLength(1);
    const comSlot = montar(
      {},
      {
        slots: {
          fechar: () => h('button', { 'data-testid': 'lead-panel-close' }),
        },
      }
    );
    expect(existe(comSlot, 'lead-panel-close')).toBe(true);
    expect(existe(comSlot, 'cliente-panel-close')).toBe(false);
  });

  it('em cache: aviso "Dados do ADVBOX de 13:59" acima da identidade', async () => {
    responde({ ...CLIENTE_OK, em_cache: true });
    const w = montar();
    await flushPromises();
    const aviso = pegar(w, 'cliente-aviso-cache');
    expect(aviso.text()).toBe('RAMON.CLIENTE_PANEL.CACHE(13:59)');
    const identidade = pegar(w, 'cliente-identidade').element;
    expect(aviso.element.compareDocumentPosition(identidade)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it('fora do expediente sem guardado não diz que não achou', async () => {
    responde({
      situacao: 'fora_do_expediente',
      cliente: null,
      processos: [],
      atualizado_em: null,
      em_cache: false,
    });
    const w = montar();
    await flushPromises();
    expect(existe(w, 'cliente-sem-cache')).toBe(true);
    expect(existe(w, 'cliente-nao-encontrado')).toBe(false);
    expect(existe(w, 'cliente-buscar')).toBe(false);
  });

  it('escolher: busca por CPF/nome e escolher refaz com customer_id', async () => {
    vi.useRealTimers(); // reinstala: o beforeEach só falsificou o Date
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(AGORA);
    responde({
      situacao: 'escolher',
      cliente: null,
      processos: [],
      atualizado_em: null,
      em_cache: false,
    });
    API.clientes.mockResolvedValue({
      data: {
        clientes: [{ id: 1, nome: 'ROSÂNGELA BECKER', cidade: 'TUBARÃO/SC' }],
      },
    });
    const w = montar();
    await vi.advanceTimersByTimeAsync(0);
    expect(existe(w, 'cliente-nao-encontrado')).toBe(true);
    await pegar(w, 'cliente-buscar').trigger('click');
    await w.get('input').setValue('rosangela');
    await vi.advanceTimersByTimeAsync(400);
    const resultado = pegar(w, 'cliente-resultado');
    expect(resultado.text()).toBe('Rosângela Becker · Tubarão/SC');
    await resultado.trigger('click');
    expect(API.cliente).toHaveBeenLastCalledWith(318, 1);
  });

  it('erro: aviso e Tentar de novo chama a API outra vez', async () => {
    API.cliente.mockRejectedValue(new Error('rede'));
    const w = montar();
    await flushPromises();
    expect(existe(w, 'cliente-erro')).toBe(true);
    await pegar(w, 'cliente-retry').trigger('click');
    expect(API.cliente).toHaveBeenCalledTimes(2);
  });

  it('ADVBOX fora: aviso ADVBOX_FORA com Tentar de novo', async () => {
    responde({
      situacao: 'advbox_fora',
      cliente: null,
      processos: [],
      atualizado_em: null,
      em_cache: false,
    });
    const w = montar();
    await flushPromises();
    expect(w.text()).toContain('RAMON.ANDAMENTO.ADVBOX_FORA');
    await pegar(w, 'cliente-retry').trigger('click');
    expect(API.cliente).toHaveBeenCalledTimes(2);
  });

  it('Tentar de novo repete o cadastro escolhido na busca', async () => {
    vi.useRealTimers(); // reinstala: o beforeEach só falsificou o Date
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(AGORA);
    responde({ situacao: 'escolher', cliente: null, processos: [] });
    API.clientes.mockResolvedValue({
      data: { clientes: [{ id: 1, nome: 'ROSÂNGELA BECKER', cidade: null }] },
    });
    const w = montar();
    await vi.advanceTimersByTimeAsync(0);
    await pegar(w, 'cliente-buscar').trigger('click');
    await w.get('input').setValue('rosangela');
    await vi.advanceTimersByTimeAsync(400);
    API.cliente.mockRejectedValue(new Error('rede'));
    await pegar(w, 'cliente-resultado').trigger('click');
    await vi.advanceTimersByTimeAsync(0);
    await pegar(w, 'cliente-retry').trigger('click');
    expect(API.cliente).toHaveBeenLastCalledWith(318, 1);
  });

  it('telefone copia o número e avisa; falha na cópia avisa COPY_FAILED', async () => {
    copyTextToClipboard.mockResolvedValue();
    const w = montar();
    await flushPromises();
    await pegar(w, 'cliente-telefone').trigger('click');
    await flushPromises();
    expect(copyTextToClipboard).toHaveBeenCalledWith('+5548996310742');
    expect(useAlert).toHaveBeenCalledWith('RAMON.KANBAN.CARD.PHONE_COPIED');
    copyTextToClipboard.mockRejectedValue(new Error('negado'));
    await pegar(w, 'cliente-telefone').trigger('click');
    await flushPromises();
    expect(useAlert).toHaveBeenLastCalledWith('RAMON.DOCS.COPY_FAILED');
  });

  it('Time vazio sai cru, sem capitalize ("Sem time")', async () => {
    chat.meta.team = null;
    const w = montar();
    await flushPromises();
    const valor = pegar(w, 'cliente-linha-time').get(
      '[data-testid="linha-dado-valor"] span'
    );
    expect(valor.text()).toBe('RAMON.LEAD_PANEL.VAZIO.TIME');
    expect(valor.classes()).not.toContain('capitalize');
  });
  describe('atribuição e menu', () => {
    const triagem = () => {
      chat.meta.assignee = null;
      chat.meta.team = null;
    };
    const textoDe = el => el.text().replace(/\s+/g, ' ');

    it('aviso: "Atribuída a Helena Duarte (recepção) · menu Meu processo · Devolver"', async () => {
      const w = montar();
      await flushPromises();
      const aviso = pegar(w, 'cliente-aviso-atribuicao');
      expect(aviso.get('b').text()).toBe('Helena Duarte');
      expect(aviso.get('.capitalize').text()).toBe('(recepção)');
      expect(textoDe(aviso)).toBe(
        'RAMON.CLIENTE_PANEL.AVISO_ATRIBUIDA_A Helena Duarte (recepção) · RAMON.CLIENTE_PANEL.AVISO_MENU(RAMON.LISTA.ASSUNTO.meu_processo) · RAMON.CLIENTE_PANEL.DEVOLVER'
      );
    });

    it('aviso sem menu do escritório e sem time mostra só o nome e Devolver', async () => {
      chat.additional_attributes = {};
      chat.meta.team = null;
      const w = montar();
      await flushPromises();
      expect(textoDe(pegar(w, 'cliente-aviso-atribuicao'))).toBe(
        'RAMON.CLIENTE_PANEL.AVISO_ATRIBUIDA_A Helena Duarte · RAMON.CLIENTE_PANEL.DEVOLVER'
      );
    });

    it('triagem: sem aviso, com o ⋯ e Encaminhar ao comercial', async () => {
      triagem();
      const w = montar();
      await flushPromises();
      expect(existe(w, 'cliente-aviso-atribuicao')).toBe(false);
      expect(existe(w, 'cliente-atribuir')).toBe(true);
      await pegar(w, 'cliente-mais').trigger('click');
      await pegar(w, 'lead-panel-encaminhar-comercial').trigger('click');
      expect(w.emitted('encaminhar')).toHaveLength(1);
      expect(existe(w, 'lead-panel-encaminhar-comercial')).toBe(false);
    });

    it.each([
      ['com responsável', { assignee: { id: 9, name: 'Helena Duarte' } }],
      ['com time', { team: { id: 4, name: 'controladoria' } }],
    ])('fora da triagem (%s) o ⋯ some', async (_, meta) => {
      chat.meta = { ...chat.meta, assignee: null, team: null, ...meta };
      const w = montar();
      await flushPromises();
      expect(existe(w, 'cliente-mais')).toBe(false);
    });

    it('Encaminhar fica desabilitado enquanto encaminhando', async () => {
      triagem();
      const w = montar({ encaminhando: true });
      await flushPromises();
      await pegar(w, 'cliente-mais').trigger('click');
      expect(
        pegar(w, 'lead-panel-encaminhar-comercial').attributes('disabled')
      ).toBeDefined();
    });

    it('Devolver herda o tamanho do texto e não tem padding de botão', async () => {
      const w = montar();
      await flushPromises();
      const c = pegar(w, 'cliente-devolver').classes();
      expect(c).toContain('p-0');
      expect(c).toContain('[font-size:inherit]');
    });

    it('Devolver tira o time e depois o responsável, nessa ordem', async () => {
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-devolver').trigger('click');
      await flushPromises();
      expect(acoes.assignTeam).toHaveBeenCalledWith({
        conversationId: 318,
        teamId: 0,
      });
      expect(acoes.assignAgent).toHaveBeenCalledWith({
        conversationId: 318,
        agentId: null,
      });
      expect(acoes.assignTeam.mock.invocationCallOrder[0]).toBeLessThan(
        acoes.assignAgent.mock.invocationCallOrder[0]
      );
      expect(useAlert).toHaveBeenCalledWith('CONVERSATION.CHANGE_AGENT');
    });

    it('Devolver para no 1º passo se o time não saiu', async () => {
      acoes.assignTeam = vi.fn();
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-devolver').trigger('click');
      await flushPromises();
      expect(acoes.assignAgent).not.toHaveBeenCalled();
      expect(useAlert).toHaveBeenCalledWith(
        'RAMON.CLIENTE_PANEL.ERRO_ATRIBUIR'
      );
    });

    it('Devolver: o time sai mas o responsável não, avisa o erro (e o aviso perde o time)', async () => {
      acoes.assignAgent = vi.fn();
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-devolver').trigger('click');
      await flushPromises();
      expect(acoes.assignAgent).toHaveBeenCalledWith({
        conversationId: 318,
        agentId: null,
      });
      expect(useAlert).toHaveBeenCalledWith(
        'RAMON.CLIENTE_PANEL.ERRO_ATRIBUIR'
      );
      expect(useAlert).not.toHaveBeenCalledWith('CONVERSATION.CHANGE_AGENT');
      expect(pegar(w, 'cliente-aviso-atribuicao').text()).not.toContain(
        '(recepção)'
      );
    });

    // promessa presa até soltar(): grava no estado da conversa 318, como o core no sucesso
    const adiada = grava => {
      const controle = {};
      controle.fn = vi.fn(
        p =>
          new Promise(r => {
            controle.soltar = () => {
              grava(p);
              r();
            };
          })
      );
      return controle;
    };
    const OUTRA = {
      id: 319,
      inbox_id: CHAT_ESCRITORIO.inbox_id,
      meta: { assignee: { id: 9, name: 'Helena Duarte' }, team: TIMES[1] },
    };

    it('Atribuir da sugestão herda o tamanho do texto e não tem padding', async () => {
      const w = montar();
      await flushPromises();
      const c = pegar(w, 'cliente-atribuir-sugestao').classes();
      expect(c).toContain('p-0');
      expect(c).toContain('[font-size:inherit]');
    });

    it('atribuição confere a conversa atribuída, não a que está aberta agora', async () => {
      const agente = adiada(({ agentId }) => {
        chat.meta.assignee = { id: agentId, name: 'Fulana' };
      });
      acoes.assignAgent = agente.fn;
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-atribuir-sugestao').trigger('click');
      troca.chat = structuredClone(OUTRA);
      agente.soltar();
      await flushPromises();
      expect(useAlert).toHaveBeenCalledWith('CONVERSATION.CHANGE_AGENT');
      expect(useAlert).not.toHaveBeenCalledWith(
        'RAMON.CLIENTE_PANEL.ERRO_ATRIBUIR'
      );
    });

    it('Devolver segue na conversa original mesmo se outra, com time, abriu no meio', async () => {
      const time = adiada(() => {
        chat.meta.team = null;
      });
      acoes.assignTeam = time.fn;
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-devolver').trigger('click');
      troca.chat = structuredClone(OUTRA);
      time.soltar();
      await flushPromises();
      expect(acoes.assignAgent).toHaveBeenCalledWith({
        conversationId: 318,
        agentId: null,
      });
      expect(useAlert).toHaveBeenCalledWith('CONVERSATION.CHANGE_AGENT');
    });

    it('painel desmontado no meio da atribuição não avisa', async () => {
      const agente = adiada(({ agentId }) => {
        chat.meta.assignee = { id: agentId, name: 'Fulana' };
      });
      acoes.assignAgent = agente.fn;
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-atribuir-sugestao').trigger('click');
      w.unmount();
      agente.soltar();
      await flushPromises();
      expect(useAlert).not.toHaveBeenCalled();
    });

    it('clique duplo não repete a atribuição enquanto a primeira não volta', async () => {
      const time = adiada(() => {
        chat.meta.team = null;
      });
      acoes.assignTeam = time.fn;
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-devolver').trigger('click');
      await pegar(w, 'cliente-devolver').trigger('click');
      await pegar(w, 'cliente-atribuir-sugestao').trigger('click');
      expect(acoes.assignTeam).toHaveBeenCalledTimes(1);
      expect(acoes.assignAgent).not.toHaveBeenCalled();
      time.soltar();
      await flushPromises();
      expect(acoes.assignAgent).toHaveBeenCalledTimes(1);
      expect(acoes.assignAgent).toHaveBeenCalledWith({
        conversationId: 318,
        agentId: null,
      });
    });

    it('sugestão só quando a advogada do processo não é a responsável; Atribuir atribui a ela', async () => {
      const w = montar();
      await flushPromises();
      expect(pegar(w, 'cliente-linha-atribuida').text()).toContain(
        'RAMON.CLIENTE_PANEL.SUGESTAO(Dra. Camila Rocha)'
      );
      await pegar(w, 'cliente-atribuir-sugestao').trigger('click');
      await flushPromises();
      expect(acoes.assignAgent).toHaveBeenCalledWith({
        conversationId: 318,
        agentId: 7,
      });
      expect(useAlert).toHaveBeenCalledWith('CONVERSATION.CHANGE_AGENT');
      // agora a responsável é a advogada do processo (id 7): a sugestão some
      expect(existe(w, 'cliente-atribuir-sugestao')).toBe(false);
    });

    it('Atribuir a… lista a advogada do processo primeiro e a Controladoria no fim', async () => {
      membros = {
        5: [
          { id: 5, name: 'Dr. Paulo Mendes' },
          { id: 7, name: 'Dra. Camila Rocha' },
        ],
      };
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-atribuir').trigger('click');
      const menu = pegar(w, 'cliente-menu-pessoas');
      const pessoas = menu.findAll('[data-testid="cliente-pessoa"]');
      expect(pessoas.map(p => p.get('.truncate').text())).toEqual([
        'Dra. Camila Rocha',
        'Dr. Paulo Mendes',
      ]);
      expect(pessoas[0].text()).toContain('RAMON.CLIENTE_PANEL.DO_PROCESSO');
      expect(pessoas[1].text()).not.toContain('DO_PROCESSO');
      const itens = menu.findAll('button');
      expect(itens.at(-1).attributes('data-testid')).toBe(
        'cliente-controladoria'
      );
      expect(acoes.membros).not.toHaveBeenCalled();
      await pegar(w, 'cliente-controladoria').trigger('click');
      await flushPromises();
      expect(acoes.assignTeam).toHaveBeenCalledWith({
        conversationId: 318,
        teamId: 4,
      });
      expect(useAlert).toHaveBeenCalledWith('CONVERSATION.CHANGE_TEAM');
      expect(existe(w, 'cliente-menu-pessoas')).toBe(false);
    });

    it('membros que faltam carregam ao abrir; erro engolido e Esc fecha', async () => {
      acoes.membros = vi.fn().mockRejectedValue(new Error('rede'));
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-atribuir').trigger('click');
      await flushPromises();
      expect(acoes.membros).toHaveBeenCalledWith({ teamId: 5 });
      expect(existe(w, 'cliente-pessoa')).toBe(false);
      expect(existe(w, 'cliente-controladoria')).toBe(true);
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await flushPromises();
      expect(existe(w, 'cliente-menu-pessoas')).toBe(false);
    });

    it('atribuição que não mudou o estado avisa o erro', async () => {
      acoes.assignAgent = vi.fn();
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-atribuir-sugestao').trigger('click');
      await flushPromises();
      expect(useAlert).toHaveBeenCalledWith(
        'RAMON.CLIENTE_PANEL.ERRO_ATRIBUIR'
      );
      expect(useAlert).not.toHaveBeenCalledWith('CONVERSATION.CHANGE_AGENT');
    });

    it('Time troca pelo assignTeam', async () => {
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-linha-time').trigger('click');
      const opcao = w
        .findAll('[data-testid="cliente-time-opcao"]')
        .find(o => o.text() === 'controladoria');
      expect(opcao.classes()).toContain('capitalize');
      await opcao.trigger('click');
      await flushPromises();
      expect(acoes.assignTeam).toHaveBeenCalledWith({
        conversationId: 318,
        teamId: 4,
      });
      expect(useAlert).toHaveBeenCalledWith('CONVERSATION.CHANGE_TEAM');
      expect(pegar(w, 'cliente-linha-time').attributes('aria-expanded')).toBe(
        'false'
      );
    });

    it('Abrir no ADVBOX aponta para advbox_url em nova aba; sem url, sem botão', async () => {
      const w = montar();
      await flushPromises();
      const link = pegar(w, 'cliente-abrir-advbox');
      expect(link.attributes()).toMatchObject({
        href: 'https://advbox.exemplo/cliente/1',
        target: '_blank',
        rel: 'noopener noreferrer',
      });
      responde({
        ...CLIENTE_OK,
        cliente: { ...CLIENTE_OK.cliente, advbox_url: null },
      });
      const semUrl = montar();
      await flushPromises();
      expect(existe(semUrl, 'cliente-abrir-advbox')).toBe(false);
    });
  });
  describe('pedido de aba (Ver andamentos no rastro)', () => {
    const selecionada = w =>
      w
        .findAll('[role="tab"]')
        .filter(a => a.attributes('aria-selected') === 'true')
        .map(a => a.attributes('data-testid'));

    it('montado com pedido pendente desta conversa: abre em Processos, foca a aba e consome', async () => {
      useAbaDoCliente().pedirAba(318, 'processos');
      const w = montar({}, { attachTo: document.body });
      await flushPromises();
      expect(selecionada(w)).toEqual(['cliente-aba-processos']);
      expect(document.activeElement).toBe(
        pegar(w, 'cliente-aba-processos').element
      );
      expect(useAbaDoCliente().pedido.value).toBeNull();
    });

    it('pedido órfão (feito onde o painel não montou) não abre Processos depois', async () => {
      useAbaDoCliente().pedirAba(318, 'processos');
      vi.setSystemTime(new Date(AGORA.getTime() + 60000));
      const w = montar();
      await flushPromises();
      expect(selecionada(w)).toEqual(['cliente-aba-cliente']);
      expect(useAbaDoCliente().pedido.value).toBeNull();
    });

    it('pedido que chega com o painel montado: troca para Processos e foca a aba', async () => {
      const w = montar({}, { attachTo: document.body });
      await flushPromises();
      expect(selecionada(w)).toEqual(['cliente-aba-cliente']);
      useAbaDoCliente().pedirAba(318, 'processos');
      await flushPromises();
      expect(selecionada(w)).toEqual(['cliente-aba-processos']);
      expect(document.activeElement).toBe(
        pegar(w, 'cliente-aba-processos').element
      );
      expect(useAbaDoCliente().pedido.value).toBeNull();
    });

    it('troca de conversa sem pedido volta para Cliente; pedido de outra conversa é ignorado', async () => {
      const w = montar();
      await flushPromises();
      await pegar(w, 'cliente-aba-processos').trigger('click');
      useAbaDoCliente().pedirAba(999, 'processos');
      await w.setProps({ conversationId: 319 });
      await flushPromises();
      expect(selecionada(w)).toEqual(['cliente-aba-cliente']);
      expect(useAbaDoCliente().pedido.value).not.toBeNull();
    });
  });
});
