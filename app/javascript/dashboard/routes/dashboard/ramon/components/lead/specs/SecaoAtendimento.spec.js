import { mount, flushPromises } from '@vue/test-utils';
import { nextTick, ref } from 'vue';
import { createStore } from 'vuex';
import SecaoAtendimento from '../SecaoAtendimento.vue';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import { useAlert } from 'dashboard/composables';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('shared/helpers/clipboard', () => ({ copyTextToClipboard: vi.fn() }));
vi.mock('dashboard/composables/useAgentsList', () => ({
  useAgentsList: () => ({
    agentsList: ref([{ id: 2, name: 'Larissa Prado' }]),
  }),
}));

const chat = {
  id: 212,
  inbox_id: 1,
  status: 'pending',
  meta: {},
  custom_attributes: {},
};
const inbox = { id: 1, name: 'Comercial', channel_type: 'Channel::Whatsapp' };
const lead = {
  id: 7,
  sdr_id: 2,
  sdr_name: 'Larissa Prado',
  closer_id: null,
  closer_name: null,
};

// chat reativo: os testes de flash trocam o valor como o actionCable faria
const chatAtual = ref(chat);
const assignAgent = vi.fn();
const assignTeam = vi.fn();
const setCurrentChatAssignee = vi.fn();
const setCurrentChatTeam = vi.fn();
const update = vi.fn();

const montar = ({
  inConversation = true,
  chat: c = chat,
  inbox: i = inbox,
  lead: l = lead,
  role = 'agent',
} = {}) => {
  chatAtual.value = c;
  return mount(SecaoAtendimento, {
    props: { lead: l, inConversation },
    attachTo: document.body,
    global: {
      plugins: [
        createStore({
          getters: {
            getSelectedChat: () => chatAtual.value,
            getCurrentUser: () => ({ id: 9 }),
            getCurrentRole: () => role,
            'teams/getTeams': () => [{ id: 3, name: 'Comercial' }],
            'agents/getAgents': () => [
              { id: 2, name: 'Larissa Prado' },
              { id: 5, name: 'Camila' },
            ],
            'inboxes/getInboxById': () => () => i,
          },
          modules: {
            leads: { namespaced: true, actions: { update } },
          },
          actions: {
            assignAgent: assignAgent.mockResolvedValue(),
            assignTeam: assignTeam.mockResolvedValue(),
            setCurrentChatAssignee,
            setCurrentChatTeam,
            updateCustomAttributes: vi.fn(),
            toggleStatus: vi.fn(),
          },
        }),
      ],
      mocks: { $t: k => k },
      stubs: { transition: true },
    },
  });
};

const ids = w =>
  w.findAll('[data-testid^="lead-row-"]').map(r => r.attributes('data-testid'));

describe('SecaoAtendimento', () => {
  let w;
  beforeEach(() => {
    vi.clearAllMocks();
    w = montar();
  });
  afterEach(() => {
    vi.useRealTimers();
    w.unmount();
    document.body.innerHTML = '';
  });

  it('na conversa: Protocolo, Atendente, Time, Canal, SDR e Closer, nessa ordem', () => {
    expect(ids(w)).toEqual([
      'lead-row-protocolo',
      'lead-row-atendente',
      'lead-row-time',
      'lead-row-canal',
      'lead-row-sdr',
      'lead-row-closer',
    ]);
  });

  it('na gaveta do Funil: só SDR e Closer', () => {
    const g = montar({ inConversation: false });
    expect(ids(g)).toEqual(['lead-row-sdr', 'lead-row-closer']);
    g.unmount();
  });

  it('Protocolo "#212" em mono; clicar copia', async () => {
    const p = w.find('[data-testid="lead-row-protocolo"]');
    expect(p.find('[data-testid="linha-dado-valor"]').text()).toBe('#212');
    expect(p.find('.font-mono').exists()).toBe(true);
    await p.trigger('click');
    expect(copyTextToClipboard).toHaveBeenCalledWith('212');
  });

  it('Canal "WhatsApp · Comercial"; caixa não-WhatsApp mostra só o nome', () => {
    expect(w.find('[data-testid="lead-row-canal"]').text()).toContain(
      'RAMON.LEAD_PANEL.CANAL_WHATSAPP · Comercial'
    );
    const api = montar({
      inbox: { id: 1, name: 'Site', channel_type: 'Channel::Api' },
    });
    expect(
      api
        .find('[data-testid="lead-row-canal"] [data-testid="linha-dado-valor"]')
        .text()
    ).toBe('Site');
    api.unmount();
  });

  it('Atendente IA: quadrado da IA + "IA atendendo" · Assumir', () => {
    const a = w.find('[data-testid="lead-row-atendente"]');
    expect(a.findComponent({ name: 'AvatarIniciais' }).props('tipo')).toBe(
      'ia'
    );
    expect(a.text()).toContain('RAMON.LEAD_PANEL.ATENDENTE.ia');
    expect(a.find('[data-testid="faixa-assumir"]').exists()).toBe(true);
  });

  it('vazios: "Sem time", "Sem SDR", "Sem Closer" em slate-10', () => {
    const v = montar({ lead: { ...lead, sdr_id: null, sdr_name: null } });
    ['time', 'sdr', 'closer'].forEach(c => {
      const valor = v.find(
        `[data-testid="lead-row-${c}"] [data-testid="linha-dado-valor"]`
      );
      expect(valor.text()).toBe(`RAMON.LEAD_PANEL.VAZIO.${c.toUpperCase()}`);
      expect(valor.classes()).toContain('text-n-slate-10');
    });
    v.unmount();
  });

  it('Time por popover: escolher dispara assignTeam e setCurrentChatTeam', async () => {
    await w
      .find('[data-testid="lead-row-time"]')
      .trigger('keydown', { key: 'Enter' });
    await w.find('[data-testid="lead-opcao-time-3"]').trigger('click');
    expect(setCurrentChatTeam).toHaveBeenCalledWith(expect.anything(), {
      team: { id: 3, name: 'Comercial' },
      conversationId: 212,
    });
    expect(assignTeam).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 212,
      teamId: 3,
    });
  });

  it('Atendente por popover: escolher pessoa dispara assignAgent', async () => {
    await w
      .find('[data-testid="lead-row-atendente"]')
      .trigger('keydown', { key: 'Enter' });
    await w.find('[data-testid="lead-opcao-atendente-2"]').trigger('click');
    expect(assignAgent).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 212,
      agentId: 2,
    });
  });

  it('não-admin: SDR e Closer só leem (sem select, sem chevron)', () => {
    expect(w.find('[data-testid="field-sdr"]').exists()).toBe(false);
    expect(
      w
        .find('[data-testid="lead-row-sdr"] [data-testid="linha-dado-seta"]')
        .exists()
    ).toBe(false);
    expect(w.find('[data-testid="panel-sdr"]').text()).toContain(
      'Larissa Prado'
    );
  });

  it('admin: troca o Closer pelo select e salva closer_id', async () => {
    const adm = montar({ role: 'administrator' });
    await adm.find('[data-testid="field-closer"]').setValue('5');
    expect(update).toHaveBeenCalledWith(expect.anything(), {
      id: 7,
      closer_id: 5,
    });
    await adm.find('[data-testid="field-closer"]').setValue('');
    expect(update).toHaveBeenLastCalledWith(expect.anything(), {
      id: 7,
      closer_id: null,
    });
    adm.unmount();
  });

  it('admin: erro ao salvar só avisa', async () => {
    update.mockRejectedValueOnce(new Error('x'));
    const adm = montar({ role: 'administrator' });
    await adm.find('[data-testid="field-sdr"]').setValue('5');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith('RAMON.FUNIL.SAVE_ERROR');
    adm.unmount();
  });

  it('IA reatribui com o popover do Time aberto: o popover continua aberto, Atendente pisca e Time não', async () => {
    vi.useFakeTimers();
    await w
      .find('[data-testid="lead-row-time"]')
      .trigger('keydown', { key: 'Enter' });
    vi.advanceTimersByTime(2100);
    chatAtual.value = {
      ...chat,
      meta: { assignee: { id: 9, name: 'Bruno' } },
    };
    await nextTick();
    expect(w.find('[data-testid="lead-row-atendente"]').classes()).toContain(
      'ramon-flash'
    );
    expect(w.find('[data-testid="lead-row-time"]').classes()).not.toContain(
      'ramon-flash'
    );
    expect(
      w.find('[data-testid="lead-row-time"]').attributes('aria-expanded')
    ).toBe('true');
  });

  it('escolher o Time pelo teclado (Enter no item vira click do botão) não pisca a linha', async () => {
    vi.useFakeTimers();
    vi.advanceTimersByTime(2100);
    await w
      .find('[data-testid="lead-row-time"]')
      .trigger('keydown', { key: 'Enter' });
    await w.find('[data-testid="lead-opcao-time-3"]').trigger('click');
    chatAtual.value = { ...chat, meta: { team: { id: 3, name: 'Comercial' } } };
    await nextTick();
    expect(w.find('[data-testid="lead-row-time"]').classes()).not.toContain(
      'ramon-flash'
    );
  });
});
