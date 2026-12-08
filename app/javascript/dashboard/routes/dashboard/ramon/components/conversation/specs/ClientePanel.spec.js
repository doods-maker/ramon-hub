import { h } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import API from 'dashboard/api/ramonAndamento';
import { useAlert } from 'dashboard/composables';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import ClientePanel from '../ClientePanel.vue';
import {
  AGORA,
  CHAT_ESCRITORIO,
  CLIENTE_OK,
  INBOX_ESCRITORIO,
} from './fixtures/clienteAdvbox';

vi.mock('dashboard/api/ramonAndamento', () => ({
  default: { cliente: vi.fn(), clientes: vi.fn() },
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
const montar = (props = {}, opcoes = {}) =>
  mount(ClientePanel, {
    props: { conversationId: 318, ...props },
    ...opcoes,
    global: {
      plugins: [
        createStore({
          getters: {
            getSelectedChat: () => chat,
            'inboxes/getInbox': () => id =>
              id === INBOX_ESCRITORIO.id ? INBOX_ESCRITORIO : undefined,
            'teams/getTeams': () => [],
            'teamMembers/getTeamMembers': () => () => [],
          },
          actions: { assignAgent: () => {}, assignTeam: () => {} },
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

describe('ClientePanel', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(AGORA);
    chat = structuredClone(CHAT_ESCRITORIO);
    API.cliente.mockReset();
    API.clientes.mockReset();
    useAlert.mockReset();
    copyTextToClipboard.mockReset();
    responde(CLIENTE_OK);
  });
  afterEach(() => vi.useRealTimers());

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

  it('abas: Processos só com os cartões; Conversas com o contato; Arquivos com os recebidos', async () => {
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
    expect(existe(w, 'cliente-retry')).toBe(true);
  });
});
