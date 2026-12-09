import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import { nextTick } from 'vue';
import IaDaConversa from '../IaDaConversa.vue';

const translations = {
  'RAMON.IA_CONVERSA.ORIGEM.tese': () => 'da tese',
  'RAMON.IA_CONVERSA.PERFIL': ({ perfil, origem }) =>
    `Perfil: ${perfil} (${origem})`,
  'RAMON.IA_CONVERSA.CHIP.IA': () => 'IA atendendo',
  'RAMON.IA_CONVERSA.CHIP.IA_ANDAMENTO': () => 'IA de andamento',
  'RAMON.IA_CONVERSA.CHIP.IA_ANDAMENTO_TITULO': () =>
    'IA de andamento atendendo',
  'RAMON.IA_CONVERSA.CHIP.RASCUNHO': () => 'Só rascunho',
  'RAMON.IA_CONVERSA.CHIP.PAUSADA': () => 'Pausada',
  'RAMON.IA_CONVERSA.CHIP.EQUIPE': () => 'Aguardando a equipe',
  'RAMON.IA_CONVERSA.CHIP.PESSOA_TITULO': ({ nome }) => `${nome} atendendo`,
  'RAMON.IA_CONVERSA.CHIP.ARIA': ({ titulo }) => `${titulo}. Mudar quem atende`,
  'RAMON.IA_CONVERSA.MENU.NOME_COMERCIAL': () => 'IA do Comercial',
  'RAMON.IA_CONVERSA.MENU.NOME_ANDAMENTO': () => 'IA de andamento',
  'RAMON.IA_CONVERSA.MENU.IA': () => 'IA atendendo',
  'RAMON.IA_CONVERSA.MENU.IA_SUB': () => 'Responde sozinha',
  'RAMON.IA_CONVERSA.MENU.RASCUNHO': () => 'Só rascunho',
  'RAMON.IA_CONVERSA.MENU.RASCUNHO_SUB': () => 'A IA escreve',
  'RAMON.IA_CONVERSA.MENU.PAUSAR': () => 'Pausar IA nesta conversa',
  'RAMON.IA_CONVERSA.MENU.PAUSAR_SUB': () => 'Ela para de responder',
  'RAMON.IA_CONVERSA.MENU.ASSUMIR': () => 'Assumir a conversa',
  'RAMON.IA_CONVERSA.MENU.ASSUMIR_SUB': () => 'Você vira o atendente',
  'RAMON.IA_CONVERSA.MENU.DEVOLVER': () => 'Devolver à IA',
  'RAMON.IA_CONVERSA.MENU.PERFIL': () => 'Perfil da IA',
};
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key, params) => {
      const fn = translations[key];
      return fn ? fn(params || {}) : key;
    },
  }),
}));

const push = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));

const get = vi.fn();
vi.mock('dashboard/api/ramonIaConversas', () => ({
  default: { get: (...args) => get(...args) },
}));

const INFO = {
  perfil: 'Equilibrada',
  origem: 'tese',
  etapa: 'Qualificação',
  pausa: null,
  alvo: 'tese:3',
};

// Simula a action real: comita no store só no sucesso.
const comita = ({ state }, { customAttributes }) => {
  state.chat = { ...state.chat, custom_attributes: customAttributes };
};

const montar = ({
  props = {},
  chat = { id: 42, status: 'open', custom_attributes: { foo: 'bar' } },
  updateCustomAttributes = vi.fn(comita),
  role = 'administrator',
} = {}) => {
  const toggleStatus = vi.fn();
  const assignAgent = vi.fn();
  const store = createStore({
    state: () => ({ chat }),
    getters: {
      getSelectedChat: state => state.chat,
      getCurrentUser: () => ({ id: 7 }),
      getCurrentRole: () => role,
    },
    actions: { updateCustomAttributes, toggleStatus, assignAgent },
  });
  const wrapper = mount(IaDaConversa, { props, global: { plugins: [store] } });
  return { wrapper, store, updateCustomAttributes, toggleStatus, assignAgent };
};

const abrir = async wrapper => {
  await flushPromises();
  await wrapper.find('[data-testid="ia-conversa-btn"]').trigger('click');
  await nextTick();
};
const clicar = async (wrapper, id) => {
  await wrapper.find(`[data-testid="ia-conversa-${id}"]`).trigger('click');
  await flushPromises();
};

describe('IaDaConversa.vue', () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue({ data: INFO });
    push.mockClear();
  });

  it('conversa pendente: chip "IA atendendo" e o perfil no menu', async () => {
    const { wrapper } = montar({
      chat: { id: 42, status: 'pending', custom_attributes: {} },
    });
    await abrir(wrapper);

    expect(get).toHaveBeenCalledWith(42);
    const btn = wrapper.find('[data-testid="ia-conversa-btn"]');
    expect(btn.text()).toBe('IA atendendo');
    expect(btn.attributes('data-estado')).toBe('ia');
    expect(wrapper.text()).toContain('Perfil: Equilibrada (da tese)');
    expect(wrapper.find('[data-testid="ia-conversa-devolver"]').exists()).toBe(
      false
    );
  });

  it('com responsável: chip com o primeiro nome e Devolver à IA tira o responsável e volta a pendente', async () => {
    const { wrapper, assignAgent, toggleStatus } = montar({
      chat: {
        id: 42,
        status: 'open',
        meta: { assignee: { id: 7, name: 'Eduardo' } },
        custom_attributes: {},
      },
    });
    await abrir(wrapper);

    const btn = wrapper.find('[data-testid="ia-conversa-btn"]');
    expect(btn.text()).toBe('Eduardo');
    expect(btn.attributes('title')).toBe('Eduardo atendendo');
    expect(btn.attributes('data-estado')).toBe('pessoa');
    await clicar(wrapper, 'devolver');

    expect(assignAgent).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      agentId: 0,
    });
    expect(toggleStatus).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      status: 'pending',
    });
  });

  it('aberta sem responsável: "Aguardando a equipe" com Devolver à IA', async () => {
    const { wrapper } = montar();
    await abrir(wrapper);

    expect(wrapper.find('[data-testid="ia-conversa-btn"]').text()).toBe(
      'Aguardando a equipe'
    );
    expect(wrapper.find('[data-testid="ia-conversa-devolver"]').exists()).toBe(
      true
    );
  });

  it('pausada mostra o estado no lugar do perfil', async () => {
    const { wrapper } = montar({
      chat: { id: 42, custom_attributes: { ia_pausa: 'pausada' } },
    });
    await flushPromises();

    expect(wrapper.find('[data-testid="ia-conversa-btn"]').text()).toBe(
      'Pausada'
    );
  });

  it('Pausar grava ia_pausa pausada (merge completo) e abre a conversa pendente', async () => {
    const { wrapper, updateCustomAttributes, toggleStatus } = montar({
      chat: { id: 42, status: 'pending', custom_attributes: { foo: 'bar' } },
    });
    await abrir(wrapper);
    await clicar(wrapper, 'pausar');

    expect(updateCustomAttributes).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      customAttributes: { foo: 'bar', ia_pausa: 'pausada' },
    });
    expect(toggleStatus).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      status: 'open',
    });
  });

  it('não abre a conversa quando a gravação falhou (store igual)', async () => {
    const { wrapper, toggleStatus } = montar({
      chat: { id: 42, status: 'pending', custom_attributes: {} },
      updateCustomAttributes: vi.fn(),
    });
    await abrir(wrapper);
    await clicar(wrapper, 'pausar');

    expect(toggleStatus).not.toHaveBeenCalled();
  });

  it('Só rascunho grava rascunho e não mexe no status', async () => {
    const { wrapper, updateCustomAttributes, toggleStatus } = montar({
      chat: { id: 42, status: 'pending', custom_attributes: {} },
    });
    await abrir(wrapper);
    await clicar(wrapper, 'rascunho');

    expect(updateCustomAttributes).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      customAttributes: { ia_pausa: 'rascunho' },
    });
    expect(toggleStatus).not.toHaveBeenCalled();
  });

  it('Voltar a seguir o perfil tira a chave', async () => {
    const { wrapper, updateCustomAttributes } = montar({
      chat: {
        id: 42,
        status: 'pending',
        custom_attributes: { foo: 'bar', ia_pausa: 'rascunho' },
      },
    });
    await abrir(wrapper);
    await clicar(wrapper, 'voltar');

    expect(updateCustomAttributes).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      customAttributes: { foo: 'bar' },
    });
  });

  it('Só rascunho numa conversa aberta sem responsável devolve à IA (pendente)', async () => {
    const { wrapper, toggleStatus } = montar({
      chat: {
        id: 42,
        status: 'open',
        custom_attributes: { ia_pausa: 'pausada' },
      },
    });
    await abrir(wrapper);
    await clicar(wrapper, 'rascunho');

    expect(toggleStatus).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      status: 'pending',
    });
  });

  it('Só rascunho numa conversa aberta com o SDR do lead devolve à IA (pendente), sem tirar o SDR', async () => {
    const { wrapper, toggleStatus, assignAgent } = montar({
      chat: {
        id: 42,
        status: 'open',
        meta: { assignee: { id: 9, name: 'Sdr Fictício' } },
        ramon_lead: { sdr_id: 9 },
        custom_attributes: { ia_pausa: 'pausada' },
      },
    });
    await abrir(wrapper);
    await clicar(wrapper, 'rascunho');

    expect(assignAgent).not.toHaveBeenCalled();
    expect(toggleStatus).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      status: 'pending',
    });
  });

  it('Perfil da IA vai para a tela com ?alvo=', async () => {
    const { wrapper } = montar();
    await abrir(wrapper);
    await clicar(wrapper, 'trilha');

    expect(push).toHaveBeenCalledWith({
      name: 'captain_como_ia_atende_index',
      query: { alvo: 'tese:3' },
    });
  });

  it('Perfil da IA só para administrador', async () => {
    const { wrapper } = montar({ role: 'agent' });
    await abrir(wrapper);

    expect(wrapper.find('[data-testid="ia-conversa-trilha"]').exists()).toBe(
      false
    );
  });

  it('lead em Perdido (pausa do servidor) mostra IA pausada', async () => {
    get.mockResolvedValue({ data: { ...INFO, pausa: 'pausada' } });
    const { wrapper } = montar();
    await flushPromises();

    expect(wrapper.find('[data-testid="ia-conversa-btn"]').text()).toBe(
      'Pausada'
    );
  });

  it('abrir o menu relê o perfil', async () => {
    const { wrapper } = montar({
      chat: { id: 42, status: 'pending', custom_attributes: {} },
    });
    await flushPromises();
    get.mockResolvedValue({ data: { ...INFO, perfil: 'Direta' } });
    await abrir(wrapper);
    await flushPromises();

    expect(get).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('Perfil: Direta (da tese)');
  });

  it('na mesma conversa o botão fica durante a releitura; trocar de conversa apaga', async () => {
    const { wrapper, store } = montar();
    await flushPromises();
    get.mockReturnValue(new Promise(() => {})); // releitura pendente
    store.state.chat = { id: 42, custom_attributes: { ia_pausa: 'rascunho' } };
    await nextTick();
    expect(wrapper.find('[data-testid="ia-conversa-btn"]').exists()).toBe(true);

    store.state.chat = { id: 43, custom_attributes: {} };
    await nextTick();
    expect(wrapper.find('[data-testid="ia-conversa-btn"]').exists()).toBe(
      false
    );
  });

  it('Assumir atribui a mim e pausa a IA', async () => {
    const { wrapper, assignAgent, updateCustomAttributes } = montar();
    await abrir(wrapper);
    await clicar(wrapper, 'assumir');

    expect(assignAgent).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      agentId: 7,
    });
    expect(updateCustomAttributes).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      customAttributes: { foo: 'bar', ia_pausa: 'pausada' },
    });
  });

  it('refaz a leitura quando a pausa muda', async () => {
    const { wrapper, store } = montar({
      chat: { id: 42, status: 'pending', custom_attributes: {} },
    });
    await flushPromises();
    store.state.chat = {
      id: 42,
      status: 'pending',
      custom_attributes: { ia_pausa: 'rascunho' },
    };
    await flushPromises();

    expect(get).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[data-testid="ia-conversa-btn"]').text()).toBe(
      'Só rascunho'
    );
  });

  const chipDe = w => w.find('[data-testid="ia-conversa-btn"]');

  it('aria-label "<título>. Mudar quem atende" e title "<título>"', async () => {
    const { wrapper } = montar({
      chat: { id: 42, status: 'pending', custom_attributes: {} },
    });
    await flushPromises();

    expect(chipDe(wrapper).attributes('aria-label')).toBe(
      'IA atendendo. Mudar quem atende'
    );
    expect(chipDe(wrapper).attributes('title')).toBe('IA atendendo');
  });

  it('pessoa: ícone user-round, rótulo = primeiro nome, bolinha bg-n-brand', async () => {
    const { wrapper } = montar({
      chat: {
        id: 42,
        status: 'open',
        meta: { assignee: { id: 7, name: 'Larissa Souza' } },
        custom_attributes: {},
      },
    });
    await flushPromises();

    expect(chipDe(wrapper).text()).toBe('Larissa');
    expect(chipDe(wrapper).find('.i-lucide-user-round').exists()).toBe(true);
    expect(chipDe(wrapper).find('[data-ponto]').classes()).toContain(
      'bg-n-brand'
    );
  });

  it.each([
    ['ia', { status: 'pending' }, 'i-lucide-bot', 'bg-n-ia'],
    [
      'rascunho',
      { status: 'pending', custom_attributes: { ia_pausa: 'rascunho' } },
      'i-lucide-file-pen-line',
      'bg-[rgb(var(--ramon-atencao-texto))]',
    ],
    [
      'pausada',
      { status: 'open', custom_attributes: { ia_pausa: 'pausada' } },
      'i-lucide-circle-pause',
      'bg-n-slate-10',
    ],
    [
      'equipe',
      { status: 'open' },
      'i-lucide-users',
      'bg-[rgb(var(--ramon-perigo-texto))]',
    ],
  ])('estado %s: ícone e bolinha de cada um', async (_, chat, icone, ponto) => {
    const { wrapper } = montar({
      chat: { id: 42, custom_attributes: {}, ...chat },
    });
    await flushPromises();
    expect(chipDe(wrapper).find(`.${icone}`).exists()).toBe(true);
    expect(chipDe(wrapper).find('[data-ponto]').classes()).toContain(ponto);
  });

  it('soIcone: só ícone + bolinha, sem rótulo nem chevron', async () => {
    const { wrapper } = montar({
      props: { soIcone: true },
      chat: { id: 42, status: 'pending', custom_attributes: {} },
    });
    await flushPromises();

    expect(chipDe(wrapper).text()).toBe('');
    expect(chipDe(wrapper).find('.i-lucide-chevron-down').exists()).toBe(false);
    expect(chipDe(wrapper).find('[data-ponto]').exists()).toBe(true);
    expect(chipDe(wrapper).attributes('aria-label')).toContain(
      'Mudar quem atende'
    );
  });

  it('escritorio: rótulo "IA de andamento" e menu com "IA de andamento"; comercial: "IA do Comercial"', async () => {
    const chat = { id: 42, status: 'pending', custom_attributes: {} };
    const esc = montar({ props: { escritorio: true }, chat });
    await abrir(esc.wrapper);
    expect(chipDe(esc.wrapper).text()).toBe('IA de andamento');
    expect(chipDe(esc.wrapper).attributes('title')).toBe(
      'IA de andamento atendendo'
    );
    expect(esc.wrapper.find('[role="menu"]').text()).toContain(
      'IA de andamento'
    );

    const com = montar({ chat });
    await abrir(com.wrapper);
    expect(com.wrapper.find('[role="menu"]').text()).toContain(
      'IA do Comercial'
    );
  });

  it('menu: avatar da IA, nome, linha do perfil; 3 estados com explicação; o atual marcado', async () => {
    const { wrapper } = montar({
      chat: { id: 42, status: 'pending', custom_attributes: {} },
    });
    await abrir(wrapper);

    const menu = wrapper.find('[role="menu"]');
    expect(menu.classes()).toContain('w-[296px]');
    expect(menu.find('.i-lucide-bot').exists()).toBe(true);
    expect(menu.text()).toContain('IA do Comercial');
    expect(menu.text()).toContain('Perfil: Equilibrada (da tese)');
    const radios = menu.findAll('[role="menuitemradio"]');
    expect(radios).toHaveLength(3);
    expect(radios[0].text()).toContain('Responde sozinha');
    expect(radios[1].text()).toContain('A IA escreve');
    expect(radios[2].text()).toContain('Ela para de responder');
    expect(radios.map(r => r.attributes('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
    ]);
    expect(radios[0].find('.i-lucide-check').exists()).toBe(true);
  });

  it('"IA atendendo" com podeDevolver chama devolver (testid ia-conversa-devolver); com rascunho chama Voltar (ia-conversa-voltar)', async () => {
    const a = montar({
      chat: {
        id: 42,
        status: 'open',
        custom_attributes: { ia_pausa: 'pausada' },
      },
    });
    await abrir(a.wrapper);
    await clicar(a.wrapper, 'devolver');
    expect(a.toggleStatus).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      status: 'pending',
    });

    const b = montar({
      chat: {
        id: 42,
        status: 'pending',
        custom_attributes: { ia_pausa: 'rascunho' },
      },
    });
    await abrir(b.wrapper);
    const voltar = b.wrapper.find('[data-testid="ia-conversa-voltar"]');
    expect(voltar.text()).toContain('IA atendendo');
    await clicar(b.wrapper, 'voltar');
    expect(b.updateCustomAttributes).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      customAttributes: {},
    });
  });

  it('pendente atribuída ao SDR do lead: chip "IA atendendo", sem Devolver', async () => {
    const { wrapper } = montar({
      chat: {
        id: 42,
        status: 'pending',
        meta: { assignee: { id: 9, name: 'Sdr Fictício' } },
        ramon_lead: { sdr_id: 9 },
        custom_attributes: {},
      },
    });
    await abrir(wrapper);

    const btn = wrapper.find('[data-testid="ia-conversa-btn"]');
    expect(btn.attributes('data-estado')).toBe('ia');
    expect(btn.text()).toBe('IA atendendo');
    expect(wrapper.find('[data-testid="ia-conversa-devolver"]').exists()).toBe(
      false
    );
  });

  it('SDR do lead atendendo (aberta): Devolver à IA volta a pendente sem tirar o SDR', async () => {
    const { wrapper, assignAgent, toggleStatus } = montar({
      chat: {
        id: 42,
        status: 'open',
        meta: { assignee: { id: 9, name: 'Sdr Fictício' } },
        ramon_lead: { sdr_id: 9 },
        custom_attributes: {},
      },
    });
    await abrir(wrapper);
    await clicar(wrapper, 'devolver');

    expect(assignAgent).not.toHaveBeenCalled();
    expect(toggleStatus).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
      status: 'pending',
    });
  });

  it('pessoa atendendo: "Assumir" vira "Devolver à IA"', async () => {
    const { wrapper } = montar({
      chat: {
        id: 42,
        status: 'open',
        meta: { assignee: { id: 7, name: 'Eduardo' } },
        custom_attributes: {},
      },
    });
    await abrir(wrapper);

    expect(wrapper.find('[data-testid="ia-conversa-assumir"]').exists()).toBe(
      false
    );
    const devolver = wrapper.findAll('[data-testid="ia-conversa-devolver"]');
    expect(devolver).toHaveLength(1);
    expect(devolver[0].text()).toContain('Devolver à IA');
  });

  it('"Perfil da IA" só para admin e leva à tela Como a IA atende com ?alvo= (testid ia-conversa-trilha)', async () => {
    const { wrapper } = montar();
    await abrir(wrapper);
    const item = wrapper.find('[data-testid="ia-conversa-trilha"]');
    expect(item.text()).toContain('Perfil da IA');
    await item.trigger('click');
    expect(push).toHaveBeenCalledWith({
      name: 'captain_como_ia_atende_index',
      query: { alvo: 'tese:3' },
    });
  });

  it('não mostra "Ver o que a IA anotou" (sem Memória do contato ainda)', async () => {
    const { wrapper } = montar();
    await abrir(wrapper);

    expect(wrapper.text()).not.toContain('anotou');
  });

  it('pessoa atendendo ou "Aguardando a equipe": nenhuma linha do menu marcada', async () => {
    const chats = [
      {
        id: 42,
        status: 'open',
        custom_attributes: {},
        meta: { assignee: { name: 'Eduardo Schlata' } },
      },
      { id: 42, status: 'open', custom_attributes: {} },
    ];
    const confere = async chat => {
      const { wrapper } = montar({ chat });
      await abrir(wrapper);
      const radios = wrapper.findAll('[role="menuitemradio"]');
      expect(radios.map(r => r.attributes('aria-checked'))).toEqual([
        'false',
        'false',
        'false',
      ]);
      expect(wrapper.find('[role="menu"] .i-lucide-check').exists()).toBe(
        false
      );
    };
    await confere(chats[0]);
    await confere(chats[1]);
  });

  it('a linha atual só fecha o menu (não grava nem muda o status)', async () => {
    const { wrapper, updateCustomAttributes, toggleStatus } = montar({
      chat: { id: 42, status: 'pending', custom_attributes: {} },
    });
    await abrir(wrapper);
    await clicar(wrapper, 'ia');
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    const rascunho = montar({
      chat: {
        id: 42,
        status: 'pending',
        custom_attributes: { ia_pausa: 'rascunho' },
      },
    });
    await abrir(rascunho.wrapper);
    await clicar(rascunho.wrapper, 'rascunho');
    expect(rascunho.wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(updateCustomAttributes).not.toHaveBeenCalled();
    expect(rascunho.updateCustomAttributes).not.toHaveBeenCalled();
    expect(toggleStatus).not.toHaveBeenCalled();
  });

  it('clique fora fecha o menu', async () => {
    const { wrapper } = montar();
    wrapper.unmount();
    const fora = mount(IaDaConversa, {
      global: { plugins: [montar().store] },
      attachTo: document.body,
    });
    await abrir(fora);
    expect(fora.find('[role="menu"]').exists()).toBe(true);
    // o onClickOutside ignora cliques no mesmo tick do anterior (o do botão)
    await new Promise(r => {
      setTimeout(r, 5);
    });
    document.body.dispatchEvent(
      new MouseEvent('pointerdown', { bubbles: true })
    );
    document.body.click();
    await nextTick();
    expect(fora.find('[role="menu"]').exists()).toBe(false);
    fora.unmount();
  });

  it('setas: do chip ↓ vai à 1ª linha, ↑ à última; ↓ anda entre as linhas', async () => {
    const fora = mount(IaDaConversa, {
      global: {
        plugins: [
          montar({ chat: { id: 42, status: 'pending', custom_attributes: {} } })
            .store,
        ],
      },
      attachTo: document.body,
    });
    await abrir(fora);
    const itens = fora.findAll('[role^="menuitem"]');
    chipDe(fora).element.focus();
    await chipDe(fora).trigger('keydown', { key: 'ArrowDown' });
    expect(document.activeElement).toBe(itens[0].element);
    await itens[0].trigger('keydown', { key: 'ArrowDown' });
    expect(document.activeElement).toBe(itens[1].element);
    chipDe(fora).element.focus();
    await chipDe(fora).trigger('keydown', { key: 'ArrowUp' });
    expect(document.activeElement).toBe(itens.at(-1).element);
    fora.unmount();
  });

  it('chip compacto sem !important: px-2 com rótulo, px-[7px] só ícone (44)', async () => {
    const com = montar().wrapper;
    await flushPromises();
    expect(chipDe(com).classes()).toContain('px-2');
    const so = montar({ props: { soIcone: true } }).wrapper;
    await flushPromises();
    expect(chipDe(so).classes()).toContain('px-[7px]');
    expect(
      chipDe(so)
        .classes()
        .some(c => c.startsWith('!px'))
    ).toBe(false);
  });

  it('Esc fecha o menu e aria-expanded acompanha', async () => {
    const { wrapper } = montar();
    await abrir(wrapper);
    expect(chipDe(wrapper).attributes('aria-expanded')).toBe('true');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(chipDe(wrapper).attributes('aria-expanded')).toBe('false');
  });
});
