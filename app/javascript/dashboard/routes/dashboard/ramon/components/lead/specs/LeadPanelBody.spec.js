import { h } from 'vue';
import { shallowMount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import LeadPanelBody from '../LeadPanelBody.vue';
import LostReasonModal from '../../kanban/LostReasonModal.vue';
import LeadReuniao from '../LeadReuniao.vue';
import ConfirmModal from '../../ConfirmModal.vue';
import RodarFluxo from 'dashboard/routes/dashboard/captain/automacoes/RodarFluxo.vue';
import { formatBrl } from '../../../helpers/currency';
import { useAlert } from 'dashboard/composables';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import LeadsAPI from 'dashboard/api/leads';
import MotivoPulaDocumentos from '../../MotivoPulaDocumentos.vue';
import { CONTROLE_40 } from '../../../helpers/ui';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k, p) => (p?.date ? `${k} ${p.date}` : k) }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
const routerPush = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerPush }) }));
vi.mock('shared/helpers/clipboard', () => ({ copyTextToClipboard: vi.fn() }));
vi.mock('dashboard/api/leads', () => ({
  default: { getNotes: vi.fn(), createNote: vi.fn(() => Promise.resolve({})) },
}));

const notesPayload = notes => ({ data: { payload: notes } });
const nota = (id, body) => ({
  id,
  body,
  author_name: 'Eduardo',
  created_at: '2026-10-04T12:00:00Z',
});

const lead = {
  id: 7,
  name: 'Maria de Lourdes',
  lead_stage_id: 1,
  conversation_id: 42,
  value: 48000,
  thesis_name: 'Restabelecimento B31',
  sdr_name: 'Eduardo',
  closer_name: 'Camila',
  contact_phone: '+55489999',
  contact_cpf: '05231877490',
  lost_reason: null,
};

const build = ({
  update = vi.fn(),
  del = vi.fn(),
  createTask = vi.fn(),
  followUpDraft = vi.fn(),
  agendarReuniao = vi.fn(),
  tasks = [],
  chatMessages = [],
  sender = {},
  role = 'agent',
} = {}) =>
  createStore({
    getters: {
      getSelectedChat: () => ({
        id: 42,
        messages: chatMessages,
        meta: { sender },
      }),
      getCurrentRole: () => role,
      getCurrentUser: () => ({ id: 1 }),
      'teams/getTeams': () => [],
      'inboxes/getInboxById': () => () => null,
      'conversationLabels/getConversationLabels': () => () => [],
      'labels/getLabels': () => [],
      'contacts/getContact': () => () => null,
    },
    modules: {
      agents: {
        namespaced: true,
        getters: {
          getAgents: () => [
            { id: 1, name: 'Eduardo' },
            { id: 2, name: 'Camila' },
          ],
        },
      },
      leads: {
        namespaced: true,
        actions: { update, delete: del, followUpDraft, agendarReuniao },
      },
      leadConfig: {
        namespaced: true,
        getters: {
          getStages: () => [
            { id: 1, name: 'Novo', probability: 10, position: 1 },
            {
              id: 2,
              name: 'Fechado',
              label: 'fase-fechado',
              is_won: true,
              position: 5,
            },
            { id: 3, name: 'Perdido', is_lost: true, position: 6 },
            {
              id: 4,
              name: 'Reunião',
              label: 'fase-reuniao-agendada',
              position: 2,
            },
            {
              id: 5,
              name: 'Reunião realizada',
              label: 'fase-reuniao-realizada',
              position: 3,
            },
            { id: 6, name: 'Proposta', label: 'fase-negociacao', position: 4 },
            {
              id: 7,
              name: 'Documentos',
              label: 'fase-documentos',
              is_won: true,
              position: 5,
            },
          ],
          getLostReasons: () => [],
          getChannels: () => [{ key: 'whatsapp', label: 'WhatsApp' }],
          getEtapaDocumentos: () => true,
        },
      },
      theses: {
        namespaced: true,
        getters: {
          getTheses: () => [
            { id: 5, name: 'Restabelecimento B31', active: true },
            { id: 6, name: 'Antiga', active: false },
          ],
        },
      },
      contacts: { namespaced: true, actions: { show: vi.fn() } },
      leadTasks: {
        namespaced: true,
        getters: { getByLead: () => () => tasks },
        actions: { fetchForLead: vi.fn(), create: createTask },
      },
    },
  });

// router-link custom: entrega o navigate (espião) pro slot
const navigate = vi.fn();
const RouterLink = {
  props: { to: Object, custom: Boolean },
  setup:
    (_, { slots }) =>
    () =>
      h('div', slots.default?.({ navigate })),
};
const stubs = {
  LeadNextAction: true,
  LeadZapsignCard: true,
  LeadCopilot: true,
  LeadFields: true,
  AvatarIniciais: false,
  LeadPlaybook: true,
  SecaoAtendimento: false,
  SecaoCaso: false,
  SecaoRecolhivel: false,
  LinhaDado: false,
  FaixaQuemAtende: true,
  RouterLink,
  teleport: true,
};

const mountBody = ({ props = {}, spies = {} } = {}) =>
  shallowMount(LeadPanelBody, {
    props: { lead, context: 'conversation', conversationId: 42, ...props },
    global: {
      plugins: [build(spies)],
      mocks: { $t: k => k },
      directives: { tooltip: {} },
      stubs,
    },
  });

// O seletor de etapa do painel só existe na gaveta do Funil; na conversa, a etapa é a pílula do cabeçalho (CV-12).
const mountGaveta = ({ props = {}, spies = {} } = {}) =>
  mountBody({ props: { context: 'drawer', ...props }, spies });

describe('LeadPanelBody', () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    LeadsAPI.getNotes.mockReset();
    LeadsAPI.getNotes.mockResolvedValue(notesPayload([]));
  });

  describe('identidade', () => {
    const identidade = w => w.find('[data-testid="panel-identidade"]');

    it('sem foto: círculo com as iniciais (primeiro + último nome)', () => {
      const wrapper = mountBody();
      expect(wrapper.find('[data-testid="panel-avatar"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="panel-avatar-iniciais"]').text()).toBe(
        'ML'
      );
      expect(
        wrapper.find('[data-testid="panel-avatar-iniciais"]').classes()
      ).toContain('size-10');
    });

    it('na conversa usa a foto do remetente', () => {
      const wrapper = mountBody({
        spies: { sender: { thumbnail: 'https://x/foto.jpg' } },
      });
      expect(
        wrapper.find('[data-testid="panel-avatar"]').attributes('src')
      ).toBe('https://x/foto.jpg');
    });

    it('telefone formatado; clicar copia', async () => {
      copyTextToClipboard.mockClear();
      const wrapper = mountBody({
        props: { lead: { ...lead, contact_phone: '+5548998123456' } },
      });
      const fone = wrapper.find('[data-testid="panel-phone"]');
      expect(fone.attributes('label')).toBe('+55 48 99812-3456');
      await fone.trigger('click');
      expect(copyTextToClipboard).toHaveBeenCalledWith('+5548998123456');
    });

    it('"Lead desde dd/mm/aaaa · via origem"; sem os dados, some', () => {
      const wrapper = mountBody({
        props: {
          lead: {
            ...lead,
            created_at: '2026-09-28T15:00:00Z',
            source: 'Meta Ads',
          },
        },
      });
      expect(wrapper.find('[data-testid="panel-lead-desde"]').text()).toBe(
        'RAMON.LEAD_PANEL.SINCE 28 set 2026 · RAMON.LEAD_PANEL.VIA'
      );
      expect(
        mountBody().find('[data-testid="panel-lead-desde"]').exists()
      ).toBe(false);
    });

    it('"↗" abre a ficha (substitui o botão grande) e emite navigate', async () => {
      navigate.mockClear();
      const wrapper = mountBody();
      const ficha = identidade(wrapper).find(
        '[data-testid="lead-abrir-ficha"]'
      );
      expect(ficha.attributes('icon')).toBe('i-lucide-id-card');
      await ficha.trigger('click');
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(wrapper.emitted('navigate')).toHaveLength(1);
    });

    it('identidade compacta: avatar 40 à esquerda e nome 14/600 truncado antes de ficha e ⋯', () => {
      const w = mountBody({
        props: {
          lead: {
            ...lead,
            name: 'Maria Aparecida dos Santos Figueiredo Albuquerque',
          },
        },
        spies: { role: 'administrator' },
      });
      const ident = w.find('[data-testid="panel-identidade"]');
      expect(ident.classes()).toEqual(
        expect.arrayContaining(['flex', 'items-center', 'gap-3'])
      );
      expect(ident.find('h2').classes()).toEqual(
        expect.arrayContaining([
          'truncate',
          'min-w-0',
          'text-sm',
          'font-semibold',
        ])
      );
      expect(ident.find('[data-testid="lead-abrir-ficha"]').exists()).toBe(
        true
      );
      expect(ident.find('[data-testid="lead-more"]').exists()).toBe(true);
    });

    it('"Veio do post": link do post e o tipo; sem instagram_post, some', () => {
      const linha = mountBody({
        props: {
          lead: {
            ...lead,
            custom_attributes: {
              instagram_post: {
                media_id: 'm1',
                url: 'https://www.instagram.com/p/abc/',
                via: 'comentario',
              },
            },
          },
        },
      }).find('[data-testid="panel-post-origem"]');
      const link = linha.find('a');
      expect(link.attributes()).toMatchObject({
        href: 'https://www.instagram.com/p/abc/',
        target: '_blank',
        rel: 'noopener noreferrer',
      });
      expect(link.text()).toBe('RAMON.LEAD_PANEL.VEIO_DO_POST');
      expect(linha.text()).toContain('RAMON.LEAD_PANEL.VIA');
      expect(
        mountBody().find('[data-testid="panel-post-origem"]').exists()
      ).toBe(false);
    });

    it('"Lead desde" sem itálico, com a data curta', () => {
      const d = mountBody({
        props: { lead: { ...lead, created_at: '2026-09-28T15:00:00Z' } },
      }).find('[data-testid="panel-lead-desde"]');
      expect(d.classes()).not.toContain('italic');
      expect(d.text()).toContain('28 set 2026');
    });
  });

  it('Resumo na ordem: identidade, campos, Atendimento, Caso, Próximo passo, Resumo da IA, Documentos, Andamento, última nota, Dados do contato', async () => {
    LeadsAPI.getNotes.mockResolvedValue(notesPayload([nota(1, 'oi')]));
    const wrapper = mountBody({
      props: {
        lead: {
          ...lead,
          lead_stage_id: 5,
          thesis_id: 3,
          docs_total: 2,
          docs_received: 1,
        },
      },
    });
    await flushPromises();
    const blocos = [
      ...wrapper.find('[data-testid="lead-panel-corpo"]').element.children,
    ];
    const pos = el => blocos.indexOf(el);
    const ordem = [
      wrapper.find('[data-testid="panel-identidade"]').element,
      wrapper.find('[data-testid="panel-campos"]').element,
      wrapper.find('[data-testid="secao-atendimento"]').element,
      wrapper.find('[data-testid="secao-caso"]').element,
      wrapper.findComponent({ name: 'LeadNextAction' }).element,
      wrapper.findComponent({ name: 'LeadCopilot' }).element,
      wrapper.find('[data-testid="panel-card-docs"]').element,
      wrapper.find('[data-testid="panel-card-andamento"]').element,
      wrapper.find('[data-testid="panel-ultima-nota"]').element,
      wrapper.find('[data-testid="contact-data-toggle"]').element.parentElement,
    ].map(pos);
    expect(ordem.every(i => i >= 0)).toBe(true);
    expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
  });

  it('Próximo passo fica fora da grade de ETAPA/VALOR', () => {
    const w = mountBody();
    expect(
      w
        .find('[data-testid="panel-campos"]')
        .findComponent({ name: 'LeadNextAction' })
        .exists()
    ).toBe(false);
    expect(w.findComponent({ name: 'LeadNextAction' }).exists()).toBe(true);
  });

  it('Resumo: corpo sem padding próprio (cada bloco traz o seu) e com pb-6; as outras abas mantêm p-3 gap-3', async () => {
    const w = mountBody();
    const corpo = () => w.find('[data-testid="lead-panel-corpo"]');
    expect(corpo().classes()).toContain('pb-6');
    expect(corpo().classes()).not.toContain('p-3');
    expect(corpo().classes()).not.toContain('gap-3');
    await w.find('[data-testid="lead-nav-notas"]').trigger('click');
    expect(corpo().classes()).toEqual(expect.arrayContaining(['p-3', 'gap-3']));
  });

  it('linha de ações tem testid panel-acoes', () => {
    expect(mountBody().find('[data-testid="panel-acoes"]').exists()).toBe(true);
  });

  it('cartão Documentos: barra de 4 azul sobre o rebaixado', () => {
    const docs = mountBody({
      props: {
        lead: { ...lead, thesis_id: 3, docs_total: 5, docs_received: 1 },
      },
    }).find('[data-testid="panel-card-docs"]');
    const trilho = docs.find('.h-1.bg-n-sunken');
    expect(trilho.exists()).toBe(true);
    expect(trilho.find('.bg-n-brand').attributes('style')).toContain(
      'width: 20%'
    );
  });

  describe('campos rotulados', () => {
    const campos = w => w.find('[data-testid="lead-panel-corpo"]');

    it('Etapa, Valor, Atendimento, Caso e Próximo passo, nessa ordem (gaveta)', () => {
      const wrapper = mountGaveta();
      const texto = campos(wrapper).text();
      const ordem = [
        'RAMON.LEAD_PANEL.FIELDS.ETAPA',
        'RAMON.DRAWER.VALUE',
        'RAMON.LEAD_PANEL.SECAO.ATENDIMENTO',
        'RAMON.LEAD_PANEL.SECAO.CASO',
      ].map(k => texto.indexOf(k));
      expect(ordem.every(i => i >= 0)).toBe(true);
      expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
      expect(
        campos(wrapper).findComponent({ name: 'LeadNextAction' }).exists()
      ).toBe(true);
    });

    it('ETAPA e VALOR na grade (gaveta); Tese e DCB na seção CASO; SDR e Closer na ATENDIMENTO', () => {
      const w = mountBody();
      ['panel-stage', 'panel-value-chip'].forEach(id =>
        expect(
          mountGaveta()
            .find(`[data-testid="panel-campos"] [data-testid="${id}"]`)
            .exists()
        ).toBe(true)
      );
      ['field-thesis', 'field-dcb-em', 'field-channel'].forEach(id =>
        expect(
          w.find(`[data-testid="secao-caso"] [data-testid="${id}"]`).exists()
        ).toBe(true)
      );
      expect(
        w
          .find('[data-testid="secao-atendimento"] [data-testid="panel-sdr"]')
          .exists()
      ).toBe(true);
    });

    it('na conversa sai o seletor de etapa (fica a pílula do cabeçalho); VALOR ocupa a grade (CV-12)', () => {
      const w = mountBody();
      expect(w.find('[data-testid="panel-stage"]').exists()).toBe(false);
      expect(w.find('[data-testid="panel-value-chip"]').exists()).toBe(true);
      expect(w.find('[data-testid="panel-campos"]').classes()).toContain(
        'grid-cols-1'
      );
      expect(
        mountGaveta().find('[data-testid="panel-campos"]').classes()
      ).toContain('grid-cols-2');
    });

    it('não há mais pílula de etapa nem chip de valor fora dos campos', () => {
      const wrapper = mountGaveta();
      expect(wrapper.findAll('[data-testid="panel-stage"]')).toHaveLength(1);
      expect(wrapper.find('.ramon-stage-pill').exists()).toBe(false);
    });

    it('Responsáveis: quem não é gestor só lê (iniciais + nome)', () => {
      const wrapper = mountBody();
      expect(wrapper.find('[data-testid="panel-sdr"]').text()).toContain(
        'Eduardo'
      );
      expect(wrapper.find('[data-testid="panel-closer"]').text()).toContain(
        'Camila'
      );
      expect(wrapper.find('[data-testid="field-sdr"]').exists()).toBe(false);
      // iniciais no avatar antes do nome
      expect(wrapper.find('[data-testid="panel-sdr"]').text()).toMatch(
        /^ED\s*Eduardo$/
      );
    });

    it('Responsáveis: o gestor troca pelo select (salva sdr_id/closer_id)', async () => {
      const update = vi.fn();
      const wrapper = mountBody({ spies: { update, role: 'administrator' } });
      await wrapper.find('[data-testid="field-closer"]').setValue('1');
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        closer_id: 1,
      });
    });
  });

  describe('lead perdido', () => {
    const perdido = {
      ...lead,
      lead_stage_id: 3,
      lost_reason: 'sem qualidade de segurado',
      lost_at: '2026-11-30T19:41:00Z',
    };

    it('"Reabrir lead" (gaveta) abre o seletor de etapa; na conversa reabre-se pela pílula do cabeçalho', async () => {
      expect(
        mountBody({ props: { lead: perdido } })
          .find('[data-testid="lead-reabrir"]')
          .exists()
      ).toBe(false);
      const w = mountGaveta({ props: { lead: perdido } });
      const select = w.find('[data-testid="panel-stage"]').element;
      select.focus = vi.fn();
      await w.find('[data-testid="lead-reabrir"]').trigger('click');
      expect(select.focus).toHaveBeenCalled();
    });

    it('cartão Motivo da perda logo abaixo de ETAPA/VALOR, com motivo e data', () => {
      const w = mountBody({ props: { lead: perdido } });
      const card = w.find('[data-testid="lead-row-motivo-perda"]');
      expect(
        w.find('[data-testid="panel-campos"]').element.nextElementSibling
      ).toBe(card.element);
      expect(card.text()).toContain('sem qualidade de segurado');
      expect(card.text()).toMatch(/30\/11, 16:41/); // America/Sao_Paulo
    });

    it('lead aberto não tem Reabrir nem cartão de motivo', () => {
      const w = mountBody();
      expect(w.find('[data-testid="lead-reabrir"]').exists()).toBe(false);
      expect(w.find('[data-testid="lead-row-motivo-perda"]').exists()).toBe(
        false
      );
    });
  });

  describe('Notas', () => {
    const comNotas = async notes => {
      LeadsAPI.getNotes.mockResolvedValue(notesPayload(notes));
      const wrapper = mountBody();
      await flushPromises();
      return wrapper;
    };

    it('item Notas fica entre Scripts e Simular, com o número de notas', async () => {
      const wrapper = await comNotas([nota(1, 'a'), nota(2, 'b')]);
      const ids = wrapper
        .findAll('nav button')
        .map(b => b.attributes('data-testid'));
      expect(ids.indexOf('lead-nav-notas')).toBe(
        ids.indexOf('lead-nav-playbook') + 1
      );
      expect(ids[ids.indexOf('lead-nav-notas') + 1]).toBe('lead-nav-simulador');
      expect(wrapper.find('[data-testid="lead-nav-count-notas"]').text()).toBe(
        '2'
      );
    });

    it('anel do contador = cor do painel: surface-2 na conversa, solid-1 na gaveta', async () => {
      LeadsAPI.getNotes.mockResolvedValue(notesPayload([nota(1, 'a')]));
      const conversa = mountBody();
      const gaveta = mountBody({ props: { context: 'drawer' } });
      await flushPromises();
      const anel = w =>
        w.find('[data-testid="lead-nav-count-notas"]').classes();
      expect(anel(conversa)).toContain('ring-n-surface-2');
      expect(anel(gaveta)).toContain('ring-n-solid-1');
      expect(anel(gaveta)).not.toContain('ring-n-surface-2');
    });

    it('sem notas: sem número no ícone e sem "Última nota" no Resumo', async () => {
      const wrapper = await comNotas([]);
      expect(
        wrapper.find('[data-testid="lead-nav-count-notas"]').exists()
      ).toBe(false);
      expect(wrapper.find('[data-testid="panel-ultima-nota"]').exists()).toBe(
        false
      );
    });

    it('Resumo mostra só a última nota e ela abre o item Notas', async () => {
      const wrapper = await comNotas([nota(1, 'antiga'), nota(2, 'recente')]);
      expect(wrapper.findComponent({ name: 'LeadNotes' }).exists()).toBe(false);
      const linha = wrapper.find('[data-testid="panel-ultima-nota"]');
      expect(linha.text()).toContain('recente');
      expect(linha.text()).not.toContain('antiga');
      await linha.trigger('click');
      const notas = wrapper.findComponent({ name: 'LeadNotes' });
      expect(notas.props('notes')).toHaveLength(2);
      expect(notas.props('inConversation')).toBe(true);
      expect(localStorage.getItem('ramon_lead_panel_tab')).toBe('notas');
    });

    it('"Última nota" considera também a nota privada da conversa (CV-10)', async () => {
      const wrapper = await comNotas([
        { ...nota(1, 'do lead'), origem: 'lead' },
        { ...nota(9, 'da conversa'), origem: 'conversa' },
      ]);
      const linha = wrapper.find('[data-testid="panel-ultima-nota"]');
      expect(linha.text()).toContain('da conversa');
      expect(linha.text()).toContain('RAMON.LEAD_PANEL.NOTES.ORIGEM.CONVERSA');
    });

    it('nota criada no item Notas entra na lista e no contador', async () => {
      localStorage.setItem('ramon_lead_panel_tab', 'notas');
      const wrapper = await comNotas([nota(1, 'a')]);
      wrapper
        .findComponent({ name: 'LeadNotes' })
        .vm.$emit('created', nota(2, 'nova'));
      await flushPromises();
      expect(
        wrapper.findComponent({ name: 'LeadNotes' }).props('notes')
      ).toHaveLength(2);
      expect(wrapper.find('[data-testid="lead-nav-count-notas"]').text()).toBe(
        '2'
      );
    });

    it('7 ícones na fase de contrato (com tese): todos na navegação', async () => {
      LeadsAPI.getNotes.mockResolvedValue(notesPayload([]));
      const wrapper = mountBody({
        props: { lead: { ...lead, thesis_id: 3, lead_stage_id: 5 } },
      });
      expect(wrapper.findAll('nav button')).toHaveLength(7);
    });
  });

  describe('navegação por ícone', () => {
    const ativo = wrapper =>
      wrapper.find('[aria-selected="true"]').attributes('data-testid');
    const temContrato = leadProps =>
      mountBody({ props: { lead: { ...lead, ...leadProps } } })
        .find('[data-testid="lead-nav-contrato"]')
        .attributes('aria-disabled') !== 'true';

    it('é só ícone, no topo do painel, com o nome no title e no aria-label', () => {
      const wrapper = mountBody();
      const nav = wrapper.find('nav');
      expect(wrapper.element.firstElementChild).toBe(nav.element);
      nav.findAll('button').forEach(botao => {
        expect(botao.text()).toBe('');
        expect(botao.attributes('aria-label')).toMatch(
          /^RAMON\.LEAD_PANEL\.(TABS|ABA_FORA)\./
        );
      });
    });

    it('CV-19: as abas se anunciam como abas, com um Tab só e o painel ligado', () => {
      const wrapper = mountBody();
      const lista = wrapper.find('[role="tablist"]');
      expect(lista.attributes('aria-label')).toBe('RAMON.LEAD_PANEL.NAV_LABEL');
      const abas = lista.findAll('[role="tab"]');
      expect(abas.length).toBeGreaterThan(1);
      const corpo = wrapper.find('[data-testid="lead-panel-corpo"]');
      expect(corpo.attributes('role')).toBe('tabpanel');
      abas.forEach(aba => {
        const ativa = aba.attributes('aria-selected') === 'true';
        expect(aba.attributes('tabindex')).toBe(ativa ? '0' : '-1');
        expect(aba.attributes('aria-controls')).toBe(corpo.attributes('id'));
        expect(aba.attributes('aria-current')).toBeUndefined();
      });
      expect(corpo.attributes('aria-labelledby')).toBe(
        wrapper.find('[role="tab"][aria-selected="true"]').attributes('id')
      );
    });

    it('abre no Resumo por padrão com o card de próxima ação', () => {
      const wrapper = mountBody();
      expect(wrapper.findComponent({ name: 'LeadNextAction' }).exists()).toBe(
        true
      );
      expect(ativo(wrapper)).toBe('lead-nav-resumo');
    });

    it('troca o conteúdo ao clicar em Scripts e persiste a escolha', async () => {
      const wrapper = mountBody();
      await wrapper.find('[data-testid="lead-nav-playbook"]').trigger('click');
      expect(wrapper.findComponent({ name: 'LeadPlaybook' }).exists()).toBe(
        true
      );
      // Próxima ação vive no corpo do Resumo: some ao trocar de item.
      expect(wrapper.findComponent({ name: 'LeadNextAction' }).exists()).toBe(
        false
      );
      expect(localStorage.getItem('ramon_lead_panel_tab')).toBe('playbook');
    });

    it('Scripts e Contrato sabem se há editor ao lado (Usar no editor só na conversa)', () => {
      localStorage.setItem('ramon_lead_panel_tab', 'playbook');
      const playbook = w => w.findComponent({ name: 'LeadPlaybook' });
      expect(playbook(mountBody()).props('inConversation')).toBe(true);
      expect(
        playbook(mountBody({ props: { context: 'drawer' } })).props(
          'inConversation'
        )
      ).toBe(false);
      localStorage.setItem('ramon_lead_panel_tab', 'contrato');
      expect(
        mountBody()
          .findComponent({ name: 'LeadZapsignCard' })
          .props('inConversation')
      ).toBe(true);
    });

    it('restaura o item persistido', () => {
      localStorage.setItem('ramon_lead_panel_tab', 'playbook');
      expect(mountBody().findComponent({ name: 'LeadPlaybook' }).exists()).toBe(
        true
      );
    });

    it.each(['historico', 'simulador', 'qualquer'])(
      'valor salvo legado (%s) cai no Resumo',
      valor => {
        localStorage.setItem('ramon_lead_panel_tab', valor);
        const wrapper = mountBody();
        expect(ativo(wrapper)).toBe('lead-nav-resumo');
        expect(wrapper.findComponent({ name: 'LeadNextAction' }).exists()).toBe(
          true
        );
      }
    );

    // Eduardo 07/11: o contrato pode ir antes da reunião — toda etapa aberta mostra a aba.
    it('Contrato aparece em toda etapa aberta e no ganho (perda não conta)', () => {
      expect(temContrato({ lead_stage_id: 1 })).toBe(true);
      expect(temContrato({ lead_stage_id: 4 })).toBe(true);
      expect(temContrato({ lead_stage_id: 5 })).toBe(true);
      expect(temContrato({ lead_stage_id: 6 })).toBe(true);
      expect(temContrato({ lead_stage_id: 2 })).toBe(true);
      expect(temContrato({ lead_stage_id: 3 })).toBe(false);
    });

    it('as 7 abas na ordem, com os ícones novos', () => {
      const abas = mountBody().findAll('nav [data-testid^="lead-nav-"]');
      expect(abas.map(b => b.attributes('data-testid'))).toEqual([
        'lead-nav-resumo',
        'lead-nav-documentos',
        'lead-nav-playbook',
        'lead-nav-notas',
        'lead-nav-simulador',
        'lead-nav-contrato',
        'lead-nav-atividade',
      ]);
      expect(
        abas.map(b => b.find('span').classes().join(' ')).join(' ')
      ).toMatch(
        /user.*file-check.*message-square-text.*sticky-note.*calculator.*file-pen-line.*history/
      );
    });

    it('lead perdido: Contrato fica no lugar, apagado, com aria-disabled e a dica', async () => {
      const w = mountBody({ props: { lead: { ...lead, lead_stage_id: 3 } } });
      const aba = w.find('[data-testid="lead-nav-contrato"]');
      expect(aba.attributes('aria-disabled')).toBe('true');
      expect(aba.attributes('disabled')).toBeUndefined();
      expect(aba.classes()).toContain('opacity-40');
      expect(aba.attributes('aria-label')).toBe(
        'RAMON.LEAD_PANEL.ABA_FORA.CONTRATO'
      );
      await aba.trigger('click');
      expect(w.findComponent({ name: 'LeadZapsignCard' }).exists()).toBe(false);
    });

    it('a barra termina com o espaçador e o slot do X', () => {
      const w = shallowMount(LeadPanelBody, {
        props: { lead, context: 'conversation', conversationId: 42 },
        slots: { fechar: '<button data-testid="x-fechar" />' },
        global: {
          plugins: [build({})],
          mocks: { $t: k => k },
          directives: { tooltip: {} },
          stubs,
        },
      });
      const nav = w.find('nav');
      expect(nav.classes()).toEqual(
        expect.arrayContaining(['h-12', 'px-2', 'gap-1'])
      );
      expect(nav.find('[data-testid="x-fechar"]').exists()).toBe(true);
    });

    it('Contrato aparece até no perdido quando o ZapSign já foi gerado', () => {
      expect(
        temContrato({
          lead_stage_id: 3,
          custom_attributes: { zapsign: { sign_url: 'https://x' } },
        })
      ).toBe(true);
    });

    it('Contrato persistido abre o cartão do ZapSign na fase de contrato', () => {
      localStorage.setItem('ramon_lead_panel_tab', 'contrato');
      const wrapper = mountBody({
        props: { lead: { ...lead, lead_stage_id: 5 } },
      });
      expect(wrapper.findComponent({ name: 'LeadCopilot' }).exists()).toBe(
        false
      );
      expect(wrapper.findComponent({ name: 'LeadZapsignCard' }).exists()).toBe(
        true
      );
    });

    it('Contrato persistido cai no Resumo quando o item sumiu (lead perdido)', () => {
      localStorage.setItem('ramon_lead_panel_tab', 'contrato');
      const wrapper = mountBody({
        props: { lead: { ...lead, lead_stage_id: 3 } },
      });
      expect(wrapper.findComponent({ name: 'LeadZapsignCard' }).exists()).toBe(
        false
      );
      expect(ativo(wrapper)).toBe('lead-nav-resumo');
    });

    it('Docs aparece com tese ou com conversa (arquivos recebidos)', () => {
      const temDocs = opts =>
        mountBody(opts)
          .find('[data-testid="lead-nav-documentos"]')
          .attributes('aria-disabled') !== 'true';
      // sem tese e sem conversa (gaveta, lead sem conversa): não aparece
      expect(
        temDocs({
          props: {
            context: 'drawer',
            conversationId: null,
            lead: { ...lead, conversation_id: null },
          },
        })
      ).toBe(false);
      expect(temDocs()).toBe(true);
      expect(temDocs({ props: { lead: { ...lead, thesis_id: 3 } } })).toBe(
        true
      );
    });

    // Eduardo 07/11: a colheita volta a ter tela (saiu no #189 junto com o Kit).
    it('Docs: colheita da tese aparece com tese e some sem tese', () => {
      localStorage.setItem('ramon_lead_panel_tab', 'documentos');
      expect(
        mountBody().findComponent({ name: 'ColheitaChecklist' }).exists()
      ).toBe(false);
      const comTese = mountBody({
        props: { lead: { ...lead, thesis_id: 3 } },
      });
      expect(
        comTese.findComponent({ name: 'ColheitaChecklist' }).props('lead')
          .thesis_id
      ).toBe(3);
    });

    it('Docs: checklist da tese em cima e arquivos da conversa embaixo', async () => {
      localStorage.setItem('ramon_lead_panel_tab', 'documentos');
      const semTese = mountBody();
      expect(semTese.findComponent({ name: 'DocChecklist' }).exists()).toBe(
        false
      );
      expect(
        semTese
          .findComponent({ name: 'ArquivosRecebidos' })
          .props('conversationId')
      ).toBe(42);
      // gaveta: usa a conversa do lead
      const gaveta = mountBody({
        props: {
          context: 'drawer',
          conversationId: null,
          lead: { ...lead, thesis_id: 3, conversation_id: 99 },
        },
      });
      expect(gaveta.findComponent({ name: 'DocChecklist' }).exists()).toBe(
        true
      );
      expect(
        gaveta
          .findComponent({ name: 'ArquivosRecebidos' })
          .props('conversationId')
      ).toBe(99);
    });

    it('mostra dot verde no Simular quando há última simulação', () => {
      const wrapper = mountBody({
        props: {
          lead: { ...lead, custom_attributes: { ultima_simulacao: { x: 1 } } },
        },
      });
      const dot = wrapper.find('[data-testid="lead-nav-dot-simulador"]');
      expect(dot.exists()).toBe(true);
      expect(dot.classes()).toContain('bg-[rgb(var(--ramon-sucesso-texto))]');
    });
  });

  // Eduardo 08/12: a calculadora saiu do painel (quebrava a página).
  describe('Simular leva à tela de Cálculos', () => {
    it('o ícone abre Cálculos do lead e a aba do painel não muda', async () => {
      routerPush.mockClear();
      localStorage.setItem('ramon_lead_panel_tab', 'playbook');
      const wrapper = mountBody();
      await wrapper.find('[data-testid="lead-nav-simulador"]').trigger('click');
      expect(routerPush).toHaveBeenCalledWith({
        name: 'ramon_calculos_lead',
        params: { leadId: lead.id },
      });
      expect(wrapper.emitted('navigate')).toHaveLength(1);
      expect(wrapper.findComponent({ name: 'LeadSimulador' }).exists()).toBe(
        false
      );
      expect(
        wrapper.find('[aria-selected="true"]').attributes('data-testid')
      ).toBe('lead-nav-playbook');
    });
  });

  describe('Atividade', () => {
    it('é o último ícone da navegação', () => {
      const ids = mountBody({ props: { lead: { ...lead, lead_stage_id: 5 } } })
        .findAll('nav button')
        .map(b => b.attributes('data-testid'));
      expect(ids[ids.length - 1]).toBe('lead-nav-atividade');
    });

    it('mostra a atividade recente e, no fim, o link pra ficha completa', async () => {
      navigate.mockClear();
      const wrapper = mountBody();
      // o link saiu do fim do Resumo
      expect(
        wrapper.find('[data-testid="lead-historico-ficha"]').exists()
      ).toBe(false);
      await wrapper.find('[data-testid="lead-nav-atividade"]').trigger('click');
      expect(
        wrapper.findComponent({ name: 'LeadHistory' }).props('leadId')
      ).toBe(7);
      const link = wrapper.find('[data-testid="lead-historico-ficha"]');
      await link.trigger('click');
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(wrapper.emitted('navigate')).toHaveLength(1);
      expect(wrapper.findComponent(RouterLink).props('to')).toEqual({
        name: 'ramon_lead_dossie',
        params: { leadId: 7 },
      });
    });
  });

  describe('badge de valor estimado automático no chip', () => {
    it('mostra o badge quando origem é auto', () => {
      const wrapper = mountBody({
        props: {
          lead: {
            ...lead,
            custom_attributes: { valor_estimado: { origem: 'auto' } },
          },
        },
      });
      expect(wrapper.find('[data-testid="value-auto-badge"]').exists()).toBe(
        true
      );
    });

    it('esconde o badge quando origem é manual', () => {
      const wrapper = mountBody({
        props: {
          lead: {
            ...lead,
            custom_attributes: { valor_estimado: { origem: 'manual' } },
          },
        },
      });
      expect(wrapper.find('[data-testid="value-auto-badge"]').exists()).toBe(
        false
      );
    });

    it('esconde o badge quando não há flag', () => {
      const wrapper = mountBody();
      expect(wrapper.find('[data-testid="value-auto-badge"]').exists()).toBe(
        false
      );
    });
  });

  describe('chip de etapa com guarda', () => {
    it('abre o LostReasonModal em etapa de perda sem motivo, sem PATCH', async () => {
      const update = vi.fn();
      const wrapper = mountGaveta({ spies: { update } });
      await wrapper.find('[data-testid="panel-stage"]').setValue(3);
      expect(update).not.toHaveBeenCalled();
      expect(wrapper.findComponent(LostReasonModal).exists()).toBe(true);
    });

    it('pede o motivo mesmo se o lead carrega um motivo antigo', async () => {
      const update = vi.fn();
      const wrapper = mountGaveta({
        props: { lead: { ...lead, lost_reason: 'antigo' } },
        spies: { update },
      });
      await wrapper.find('[data-testid="panel-stage"]').setValue(3);
      expect(update).not.toHaveBeenCalled();
      expect(wrapper.findComponent(LostReasonModal).exists()).toBe(true);
    });

    it('faz o PATCH com lost_reason quando o modal confirma', async () => {
      const update = vi.fn();
      const wrapper = mountGaveta({ spies: { update } });
      await wrapper.find('[data-testid="panel-stage"]').setValue(3);
      wrapper
        .findComponent(LostReasonModal)
        .vm.$emit('confirmMove', { lostReason: 'Sem retorno' });
      await flushPromises();
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        lead_stage_id: 3,
        lost_reason: 'Sem retorno',
      });
    });

    it('perda que falha ao gravar: fecha a janela e volta a etapa (A11)', async () => {
      const update = vi.fn(() => Promise.reject(new Error('500')));
      const wrapper = mountGaveta({ spies: { update } });
      const select = wrapper.find('[data-testid="panel-stage"]');
      await select.setValue(3);
      wrapper
        .findComponent(LostReasonModal)
        .vm.$emit('confirmMove', { lostReason: 'Sem retorno' });
      await flushPromises();
      expect(update).toHaveBeenCalled();
      expect(wrapper.findComponent(LostReasonModal).exists()).toBe(false);
      expect(select.element.value).toBe('1');
    });

    it('etapa que não existe no funil: não troca nada e o select volta', async () => {
      const update = vi.fn();
      useAlert.mockClear();
      const wrapper = mountGaveta({ spies: { update } });
      const select = wrapper.find('[data-testid="panel-stage"]');
      select.element.value = '999';
      await select.trigger('change');
      await flushPromises();
      expect(update).not.toHaveBeenCalled();
      expect(useAlert).not.toHaveBeenCalled();
      expect(wrapper.findComponent(LostReasonModal).exists()).toBe(false);
      expect(select.element.value).toBe('1');
    });

    it('pede o valor em etapa de ganho quando o lead não tem valor', async () => {
      const update = vi.fn();
      const wrapper = mountGaveta({
        props: { lead: { ...lead, value: null } },
        spies: { update },
      });
      await wrapper.find('[data-testid="panel-stage"]').setValue(2);
      expect(update).not.toHaveBeenCalled();
      expect(wrapper.find('[data-testid="stage-won-prompt"]').exists()).toBe(
        true
      );
      await wrapper
        .find('[data-testid="stage-won-value"]')
        .setValue('2.500,00');
      await wrapper.find('[data-testid="stage-won-save"]').trigger('click');
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        lead_stage_id: 2,
        value: 2500,
      });
    });

    it('pede confirmação pré-preenchida quando o lead já tem valor (ganho nunca é silencioso)', async () => {
      const update = vi.fn();
      const wrapper = mountGaveta({ spies: { update } }); // lead.value = 48000
      await wrapper.find('[data-testid="panel-stage"]').setValue(2);
      expect(update).not.toHaveBeenCalled();
      expect(wrapper.find('[data-testid="stage-won-prompt"]').exists()).toBe(
        true
      );
      expect(
        wrapper.find('[data-testid="stage-won-value"]').element.value
      ).toBe(formatBrl(48000));

      await wrapper.find('[data-testid="stage-won-save"]').trigger('click');
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        lead_stage_id: 2,
        value: 48000,
      });
    });
  });

  describe('ganho que pula Documentos', () => {
    // Teste ponta a ponta de 07/11: o padrão é ir para Documentos, sem motivo.
    it('por padrão vai para Documentos, sem nota', async () => {
      const update = vi.fn();
      const wrapper = mountGaveta({
        props: {
          lead: { ...lead, thesis_passa_documentos: true, docs_total: 2 },
        },
        spies: { update },
      });
      await wrapper.find('[data-testid="panel-stage"]').setValue(2);
      await wrapper.find('[data-testid="stage-won-save"]').trigger('click');
      await flushPromises();
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        lead_stage_id: 7,
        value: 48000,
      });
      expect(LeadsAPI.createNote).not.toHaveBeenCalled();
    });

    it('ficar no Fechado pede o motivo (obrigatório) e grava como nota do lead', async () => {
      const update = vi.fn();
      const wrapper = mountGaveta({
        props: {
          lead: { ...lead, thesis_passa_documentos: true, docs_total: 2 },
        },
        spies: { update },
      });
      await wrapper.find('[data-testid="panel-stage"]').setValue(2);
      const salvar = () => wrapper.find('[data-testid="stage-won-save"]');
      await wrapper
        .findComponent(MotivoPulaDocumentos)
        .vm.$emit('update:ficar', true);
      expect(salvar().attributes('disabled')).toBeDefined();
      await wrapper
        .findComponent(MotivoPulaDocumentos)
        .vm.$emit('update:modelValue', 'Já trouxe tudo');
      await salvar().trigger('click');
      await flushPromises();
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        lead_stage_id: 2,
        value: 48000,
      });
      expect(LeadsAPI.createNote).toHaveBeenCalledWith(
        7,
        'RAMON.FUNIL.WON.NOTA_PULA_DOCUMENTOS'
      );
    });

    it('nota do motivo que falha: as notas não recarregam (só recarregam quando a nota grava)', async () => {
      const wrapper = mountGaveta({
        props: {
          lead: { ...lead, thesis_passa_documentos: true, docs_total: 2 },
        },
      });
      await flushPromises();
      const leituras = () => LeadsAPI.getNotes.mock.calls.length;
      const antes = leituras();
      LeadsAPI.createNote.mockRejectedValueOnce(new Error('500'));
      await wrapper.find('[data-testid="panel-stage"]').setValue(2);
      await wrapper
        .findComponent(MotivoPulaDocumentos)
        .vm.$emit('update:ficar', true);
      await wrapper
        .findComponent(MotivoPulaDocumentos)
        .vm.$emit('update:modelValue', 'Já trouxe tudo');
      await wrapper.find('[data-testid="stage-won-save"]').trigger('click');
      await flushPromises();
      expect(LeadsAPI.createNote).toHaveBeenCalled();
      expect(leituras()).toBe(antes);
    });

    it('tese sem a chave: sem campo de motivo', async () => {
      const wrapper = mountGaveta();
      await wrapper.find('[data-testid="panel-stage"]').setValue(2);
      expect(wrapper.findComponent(MotivoPulaDocumentos).exists()).toBe(false);
    });
  });

  describe('de uma etapa de ganho para outra', () => {
    it('não pede valor: ganho → ganho não é ganho novo', async () => {
      const update = vi.fn();
      const wrapper = mountGaveta({
        props: { lead: { ...lead, lead_stage_id: 2 } },
        spies: { update },
      });
      await wrapper.find('[data-testid="panel-stage"]').setValue(7);
      await flushPromises();
      expect(wrapper.find('[data-testid="stage-won-prompt"]').exists()).toBe(
        false
      );
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        lead_stage_id: 7,
      });
    });
  });

  describe('ações do cabeçalho', () => {
    it('no drawer, WhatsApp emite openConversation', async () => {
      const wrapper = mountBody({ props: { context: 'drawer' } });
      await wrapper.find('[data-testid="panel-whatsapp"]').trigger('click');
      expect(wrapper.emitted('openConversation')[0]).toEqual([42]);
    });

    it('na conversa não mostra WhatsApp nem Resolver (já estão no cabeçalho da conversa)', () => {
      const wrapper = mountBody();
      expect(wrapper.find('[data-testid="panel-whatsapp"]').exists()).toBe(
        false
      );
      expect(wrapper.findComponent({ name: 'ResolveAction' }).exists()).toBe(
        false
      );
    });

    it('"Sugerir resposta" saiu do painel (mora na caixa de resposta); o Resumo da IA fica no corpo', () => {
      const wrapper = mountBody();
      expect(wrapper.find('[data-testid="copilot-suggest"]').exists()).toBe(
        false
      );
      expect(
        wrapper
          .find('[data-testid="lead-panel-corpo"]')
          .findComponent({ name: 'LeadCopilot' })
          .exists()
      ).toBe(true);
    });

    it('Resumo da IA recebe o último resumo gravado no lead (CV-15)', () => {
      const resumoIa = { texto: 'Resumo.', em: '2026-12-09T10:00:00Z' };
      const wrapper = mountBody({
        props: {
          lead: { ...lead, custom_attributes: { resumo_ia: resumoIa } },
        },
      });
      expect(
        wrapper.findComponent({ name: 'LeadCopilot' }).props('salvo')
      ).toEqual(resumoIa);
    });

    it('sem conversa, WhatsApp vira link wa.me', () => {
      const wrapper = mountBody({
        props: { lead: { ...lead, conversation_id: null } },
      });
      const link = wrapper.find('[data-testid="panel-whatsapp-wa-me"]');
      expect(link.exists()).toBe(true);
      expect(link.attributes('href')).toContain('wa.me');
    });

    it('cria tarefa pelo form inline com guard de duplo-clique', async () => {
      // promise pendurada: o form segue aberto e o 2º clique cai no guard
      const createTask = vi.fn(() => new Promise(() => {}));
      const wrapper = mountBody({ spies: { createTask } });
      await wrapper.find('[data-testid="panel-add-task"]').trigger('click');
      await wrapper.find('[data-testid="panel-task-title"]').setValue('Ligar');
      await wrapper.find('[data-testid="panel-task-save"]').trigger('click');
      await wrapper.find('[data-testid="panel-task-save"]').trigger('click');
      expect(createTask).toHaveBeenCalledTimes(1);
      expect(createTask).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ leadId: 7, title: 'Ligar' })
      );
    });
  });

  describe('valor editável no chip do cabeçalho', () => {
    const editar = async (wrapper, texto) => {
      await wrapper.find('[data-testid="panel-value-chip"]').trigger('click');
      const input = wrapper.find('[data-testid="field-value"]');
      await input.setValue(texto);
      return input;
    };

    it('o input da edição tem a mesma caixa de 40 do chip (CONTROLE_40), em mono e sem a pele global', async () => {
      const wrapper = mountBody();
      await wrapper.find('[data-testid="panel-value-chip"]').trigger('click');
      const classes = wrapper.find('[data-testid="field-value"]').classes();
      expect(classes).toEqual(
        expect.arrayContaining([
          ...CONTROLE_40.split(' '),
          'font-mono',
          'reset-base',
        ])
      );
    });

    it('clicar no chip abre o input já com o valor; Enter salva o número', async () => {
      const update = vi.fn();
      const wrapper = mountBody({ spies: { update } });
      await wrapper.find('[data-testid="panel-value-chip"]').trigger('click');
      const input = wrapper.find('[data-testid="field-value"]');
      expect(input.element.value).toBe(formatBrl(48000));
      await input.setValue('1.234,56');
      await input.trigger('keyup.enter');
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        value: 1234.56,
      });
      expect(wrapper.find('[data-testid="field-value"]').exists()).toBe(false);
    });

    it('texto inválido ou Esc não salvam', async () => {
      const update = vi.fn();
      const wrapper = mountBody({ spies: { update } });
      await (await editar(wrapper, 'abc')).trigger('blur');
      const input = await editar(wrapper, '999');
      await input.trigger('keyup.esc');
      expect(update).not.toHaveBeenCalled();
    });

    it('VALOR mostra sem centavos ("R$ 7.200"), como o cartão do Funil', () => {
      const v = mountBody({
        props: { lead: { ...lead, value: 7200 } },
      }).find('[data-testid="panel-value-chip"]');
      expect(v.text().replace(/\s/g, ' ')).toContain('R$ 7.200');
      expect(v.text()).not.toContain(',00');
    });

    it('VALOR vazio mostra "Sem valor" em slate-11 (sobre campo cinza)', () => {
      const v = mountBody({
        props: { lead: { ...lead, value: null } },
      }).find('[data-testid="panel-value-chip"]');
      expect(v.text()).toContain('RAMON.LEAD_PANEL.VALUE_ADD');
      expect(v.find('.text-n-slate-11').exists()).toBe(true);
    });
  });

  describe('Caso no cabeçalho, editável no lugar', () => {
    it('tese e canal salvam no change', async () => {
      const update = vi.fn();
      const wrapper = mountBody({ spies: { update } });
      await wrapper.find('[data-testid="field-thesis"]').setValue('5');
      await wrapper.find('[data-testid="field-channel"]').setValue('whatsapp');
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        thesis_id: 5,
      });
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        channel: 'whatsapp',
      });
    });

    it('DCB salva no change e vazio limpa', async () => {
      const update = vi.fn();
      const wrapper = mountBody({ spies: { update } });
      const dcb = wrapper.find('[data-testid="field-dcb-em"]');
      await dcb.setValue('2021-12-10');
      await dcb.setValue('');
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        dcb_em: '2021-12-10',
      });
      expect(update).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        dcb_em: null,
      });
    });

    it('sem tese mostra o hint; tese inativa continua aparecendo', () => {
      expect(mountBody().find('[data-testid="no-thesis-hint"]').exists()).toBe(
        true
      );
      const wrapper = mountBody({
        props: { lead: { ...lead, thesis_id: 6, thesis_name: 'Antiga' } },
      });
      expect(wrapper.find('[data-testid="no-thesis-hint"]').exists()).toBe(
        false
      );
      const tese = wrapper.find('[data-testid="field-thesis"]');
      expect(tese.element.value).toBe('6');
      expect(tese.text()).toContain('Antiga');
    });
  });

  describe('+ Tarefa → Reunião', () => {
    const abrirReuniao = async wrapper => {
      await wrapper.find('[data-testid="panel-add-task"]').trigger('click');
      await wrapper
        .find('[data-testid="panel-task-kind-meeting"]')
        .trigger('click');
    };

    it('exige data/hora: sem ela não marca nada', async () => {
      const agendarReuniao = vi.fn();
      const wrapper = mountBody({ spies: { agendarReuniao } });
      await abrirReuniao(wrapper);
      const salvar = wrapper.find('[data-testid="panel-task-save"]');
      expect(salvar.attributes('disabled')).toBeDefined();
      expect(agendarReuniao).not.toHaveBeenCalled();
    });

    it('marca pela action de reunião (não cria follow-up), avisa e recarrega as notas', async () => {
      useAlert.mockClear();
      const agendarReuniao = vi.fn();
      const createTask = vi.fn();
      const wrapper = mountBody({ spies: { agendarReuniao, createTask } });
      await abrirReuniao(wrapper);
      await wrapper
        .find('[data-testid="panel-task-title"]')
        .setValue('Reunião');
      await wrapper
        .find('[data-testid="panel-task-date"]')
        .setValue('2026-10-06T14:00');
      await wrapper.find('[data-testid="panel-task-save"]').trigger('click');
      await flushPromises();
      expect(createTask).not.toHaveBeenCalled();
      expect(agendarReuniao).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        startsAt: new Date('2026-10-06T14:00').toISOString(),
        title: 'Reunião',
        formato: 'video',
        force: false,
        forceOcupado: false,
      });
      expect(useAlert).toHaveBeenCalledWith('RAMON.TASKS.MEETING_SCHEDULED');
      // rascunho de confirmação nasce no backend: notas recarregam
      expect(LeadsAPI.getNotes).toHaveBeenCalledTimes(2);
      expect(wrapper.find('[data-testid="panel-task-form"]').exists()).toBe(
        false
      );
    });
  });

  describe('+ Tarefa → Reunião com outra aberta', () => {
    it('o 409 abre a confirmação e "marcar mesmo assim" reenvia com force', async () => {
      const agendarReuniao = vi
        .fn()
        .mockRejectedValueOnce({
          response: {
            status: 409,
            data: { task: { id: 9, due_at: '2026-10-08T17:00:00Z' } },
          },
        })
        .mockResolvedValueOnce({});
      const wrapper = mountBody({ spies: { agendarReuniao } });
      await wrapper.find('[data-testid="panel-add-task"]').trigger('click');
      await wrapper
        .find('[data-testid="panel-task-kind-meeting"]')
        .trigger('click');
      await wrapper
        .find('[data-testid="panel-task-date"]')
        .setValue('2026-10-09T14:00');
      await wrapper.find('[data-testid="panel-task-save"]').trigger('click');
      await flushPromises();
      const modal = wrapper
        .findAllComponents(ConfirmModal)
        .find(c => c.props('title') === 'RAMON.TASKS.MEETING_CONFLICT_TITLE');
      expect(modal.props('message')).toBe('RAMON.TASKS.MEETING_CONFLICT');
      modal.vm.$emit('confirm');
      await flushPromises();
      expect(agendarReuniao).toHaveBeenCalledTimes(2);
      expect(agendarReuniao.mock.calls[1][1].force).toBe(true);
    });
  });

  describe('Reunião (Closer) no Andamento', () => {
    const reuniaoVisivel = opts =>
      mountBody(opts)
        .find('[data-testid="panel-card-andamento"]')
        .findComponent(LeadReuniao)
        .exists();

    it('não aparece só pela etapa (reunião é compromisso)', () => {
      expect(
        reuniaoVisivel({ props: { lead: { ...lead, lead_stage_id: 4 } } })
      ).toBe(false);
    });

    it.each([
      ['em etapa antiga de reunião (entre o deploy e a remoção)', 4],
      ['em Proposta', 6],
    ])('aparece %s quando a reunião (tarefa) já passou', (_, stageId) => {
      const tasks = [
        { id: 1, kind: 'meeting', due_at: '2020-01-01T10:00:00Z' },
      ];
      expect(
        reuniaoVisivel({
          props: { lead: { ...lead, lead_stage_id: stageId } },
          spies: { tasks },
        })
      ).toBe(true);
    });

    it('aparece quando a reunião (tarefa) já passou', () => {
      const tasks = [
        { id: 1, kind: 'meeting', due_at: '2020-01-01T10:00:00Z' },
      ];
      expect(reuniaoVisivel({ spies: { tasks } })).toBe(true);
    });

    it('aparece quando já há resultado registrado', () => {
      expect(
        reuniaoVisivel({
          props: { lead: { ...lead, reuniao_resultado: 'qualificada' } },
        })
      ).toBe(true);
    });

    it('não aparece sem reunião em jogo (reunião futura não conta)', () => {
      const tasks = [
        { id: 1, kind: 'meeting', due_at: '2999-01-01T10:00:00Z' },
      ];
      expect(reuniaoVisivel({ spies: { tasks } })).toBe(false);
    });
  });

  describe('resumo', () => {
    // posição da Qualificação entre os blocos do corpo do Resumo
    const ordemQualificacao = stageId => {
      const wrapper = mountBody({
        props: {
          lead: {
            ...lead,
            thesis_id: 3,
            docs_total: 4,
            docs_received: 1,
            lead_stage_id: stageId,
          },
        },
      });
      expect(
        wrapper.findAllComponents({ name: 'QualificacaoViva' })
      ).toHaveLength(1);
      const blocos = [
        ...wrapper.find('[data-testid="lead-panel-corpo"]').element.children,
      ];
      const pos = sel => blocos.indexOf(wrapper.find(sel).element);
      return {
        qualificacao: blocos.indexOf(
          wrapper.findComponent({ name: 'QualificacaoViva' }).element
        ),
        andamento: pos('[data-testid="panel-card-andamento"]'),
        docs: pos('[data-testid="panel-card-docs"]'),
      };
    };

    it('Qualificação no topo nas 2 primeiras etapas abertas (Novo/Qualificação)', () => {
      [1, 4].forEach(stageId => {
        const { qualificacao, andamento, docs } = ordemQualificacao(stageId);
        expect(qualificacao).toBeLessThan(andamento);
        expect(qualificacao).toBeLessThan(docs);
      });
    });

    it('depois das 2 primeiras etapas, Qualificação desce para depois de Andamento (sem termômetro/risco)', () => {
      [5, 2].forEach(stageId => {
        const { qualificacao, andamento } = ordemQualificacao(stageId);
        expect(qualificacao).toBe(andamento + 1);
      });
    });

    it('Andamento: só a mini-esteira (etapa fica na pílula), chance rotulada e sem o valor', () => {
      const wrapper = mountBody();
      expect(wrapper.findComponent({ name: 'MiniEsteira' }).exists()).toBe(
        true
      );
      const card = wrapper.find('[data-testid="panel-card-andamento"]').text();
      expect(card).not.toContain('Novo');
      expect(card).toContain('RAMON.LEAD_PANEL.ANDAMENTO.CHANCE 10%');
      expect(card).not.toContain(formatBrl(48000));
    });

    it('cartão Documentos leva pra aba documentos', async () => {
      const wrapper = mountBody({
        props: {
          lead: { ...lead, thesis_id: 3, docs_total: 4, docs_received: 1 },
        },
      });
      await wrapper.find('[data-testid="panel-card-docs"]').trigger('click');
      expect(
        wrapper
          .find('[data-testid="lead-nav-documentos"]')
          .attributes('aria-selected')
      ).toBe('true');
    });

    it('"Dados do contato" abre direto o formulário com o resto dos campos', async () => {
      const wrapper = mountBody();
      expect(wrapper.findComponent({ name: 'LeadFields' }).exists()).toBe(
        false
      );
      await wrapper
        .find('[data-testid="contact-data-toggle"]')
        .trigger('click');
      expect(wrapper.findComponent({ name: 'LeadFields' }).exists()).toBe(true);
      expect(wrapper.text()).not.toContain('052.318.774-90');
    });

    it('completeData do ZapSign (Contrato) volta pro Resumo com o formulário aberto', async () => {
      const wrapper = mountBody({
        props: { lead: { ...lead, lead_stage_id: 5 } },
      });
      await wrapper.find('[data-testid="lead-nav-contrato"]').trigger('click');
      wrapper
        .findComponent({ name: 'LeadZapsignCard' })
        .vm.$emit('completeData');
      await flushPromises();
      expect(wrapper.find('[data-testid="lead-all-fields"]').exists()).toBe(
        true
      );
    });

    it('"Não é lead" mora no menu ⋯ ao lado do nome', async () => {
      const wrapper = mountBody({ spies: { role: 'administrator' } });
      expect(wrapper.find('[data-testid="lead-discard"]').exists()).toBe(false);
      await wrapper.find('[data-testid="lead-more"]').trigger('click');
      expect(
        wrapper
          .find('[data-testid="panel-identidade"]')
          .find('[data-testid="lead-discard"]')
          .exists()
      ).toBe(true);
    });

    it('excluir lead é só do admin: o agente na conversa não vê o ⋯', () => {
      const agente = mountBody();
      expect(agente.find('[data-testid="lead-more"]').exists()).toBe(false);
      expect(agente.find('[data-testid="lead-discard"]').exists()).toBe(false);
    });

    it('descarta o lead só depois da janela de confirmação', async () => {
      const del = vi.fn();
      const wrapper = mountBody({ spies: { del, role: 'administrator' } });
      const janela = () => wrapper.findComponent(ConfirmModal);
      await wrapper.find('[data-testid="lead-more"]').trigger('click');
      await wrapper.find('[data-testid="lead-discard"]').trigger('click');
      // o menu fecha e a janela abre; nada apagado ainda
      expect(wrapper.find('[data-testid="lead-discard"]').exists()).toBe(false);
      expect(janela().props()).toMatchObject({
        title: 'RAMON.LEAD_PANEL.DISCARD_TITLE',
        message: 'RAMON.LEAD_PANEL.DISCARD_CONFIRM',
        confirmLabel: 'RAMON.LEAD_PANEL.DISCARD_ACTION',
      });
      expect(del).not.toHaveBeenCalled();
      janela().vm.$emit('confirm');
      await flushPromises();
      expect(del).toHaveBeenCalledWith(expect.anything(), 7);
      expect(wrapper.emitted('discarded')).toBeTruthy();
      expect(janela().exists()).toBe(false);
    });

    it('Cancelar fecha a janela sem apagar', async () => {
      const del = vi.fn();
      const wrapper = mountBody({ spies: { del, role: 'administrator' } });
      await wrapper.find('[data-testid="lead-more"]').trigger('click');
      await wrapper.find('[data-testid="lead-discard"]').trigger('click');
      wrapper.findComponent(ConfirmModal).vm.$emit('cancel');
      await flushPromises();
      expect(wrapper.findComponent(ConfirmModal).exists()).toBe(false);
      expect(del).not.toHaveBeenCalled();
    });

    it('na conversa o painel do lead NÃO oferece "Rodar fluxo…" (fica no ⋯ do cabeçalho)', async () => {
      const admin = mountBody({ spies: { role: 'administrator' } });
      await admin.find('[data-testid="lead-more"]').trigger('click');
      expect(admin.find('[data-testid="lead-discard"]').exists()).toBe(true);
      expect(admin.find('[data-testid="lead-rodar-fluxo"]').exists()).toBe(
        false
      );
    });

    it('no drawer, admin vê "Rodar fluxo…" com o lead como alvo (sem "Não é lead")', async () => {
      const admin = mountBody({
        props: { context: 'drawer' },
        spies: { role: 'administrator' },
      });
      await admin.find('[data-testid="lead-more"]').trigger('click');
      expect(admin.find('[data-testid="lead-discard"]').exists()).toBe(false);
      await admin.find('[data-testid="lead-rodar-fluxo"]').trigger('click');
      expect(admin.findComponent(RodarFluxo).props('alvo')).toEqual({
        lead_id: 7,
      });
      await admin.setProps({ lead: { ...lead, id: 99 } });
      expect(admin.findComponent(RodarFluxo).props('alvo')).toEqual({
        lead_id: 7,
      });
    });

    it('no drawer, não-admin não vê o ⋯', () => {
      const agente = mountBody({ props: { context: 'drawer' } });
      expect(agente.find('[data-testid="lead-more"]').exists()).toBe(false);
    });

    it('"Mais da conversa" saiu: sem ConversationAction, sem MacrosList, sem o toggle', () => {
      const wrapper = mountBody();
      expect(
        wrapper.find('[data-testid="conversation-extras-toggle"]').exists()
      ).toBe(false);
      expect(
        wrapper.findComponent({ name: 'ConversationAction' }).exists()
      ).toBe(false);
      expect(wrapper.findComponent({ name: 'MacrosList' }).exists()).toBe(
        false
      );
    });

    it('no drawer não há "Não é lead" nem ações nativas da conversa', () => {
      const wrapper = mountBody({ props: { context: 'drawer' } });
      expect(wrapper.find('[data-testid="lead-more"]').exists()).toBe(false);
      expect(
        wrapper.findComponent({ name: 'ConversationAction' }).exists()
      ).toBe(false);
    });
  });

  describe('temperatura e risco de esfriar', () => {
    const hotMessage = {
      message_type: 0,
      created_at: Math.floor(Date.now() / 1000) - 10 * 60,
      content: 'oi tudo bem por aí',
      private: false,
    };
    const card = w => w.find('[data-testid="panel-card-termometro"]');
    const daIa = {
      ...lead,
      temperatura: 'morno',
      custom_attributes: {
        temperatura: { nivel: 'morno', motivo: 'Pediu um tempo para pensar' },
      },
    };

    it('uma temperatura só: a da IA (a mesma do Funil), com o motivo (CV-11)', () => {
      const conversa = mountBody({
        props: { lead: daIa },
        spies: { chatMessages: [hotMessage] },
      });
      expect(card(conversa).text()).toContain(
        'RAMON.FUNIL_AUTO.TEMPERATURA.MORNO'
      );
      expect(card(conversa).text()).toContain('Pediu um tempo para pensar');
      expect(
        card(mountBody({ props: { lead: daIa, context: 'drawer' } })).exists()
      ).toBe(true);
    });

    it('avaliação da IA com mais de 7 dias mostra "avaliada em dd/mm"', () => {
      const antiga = {
        ...daIa,
        custom_attributes: {
          temperatura: { nivel: 'morno', em: '2026-01-05T12:00:00Z' },
        },
      };
      expect(card(mountBody({ props: { lead: antiga } })).text()).toContain(
        'RAMON.TERMOMETRO.AVALIADA_EM'
      );
    });

    it('sem a IA, a conta pelas mensagens fica de reserva (só na conversa)', () => {
      const conversa = mountBody({ spies: { chatMessages: [hotMessage] } });
      expect(card(conversa).text()).toContain(
        'RAMON.FUNIL_AUTO.TEMPERATURA.QUENTE'
      );
      expect(
        card(
          mountBody({
            props: { context: 'drawer' },
            spies: { chatMessages: [hotMessage] },
          })
        ).exists()
      ).toBe(false);
      expect(card(mountBody()).exists()).toBe(false);
    });

    it('mostra o cartão Risco quando o lead está stalled', () => {
      const wrapper = mountBody({
        props: { lead: { ...lead, stalled: true } },
      });
      const risco = wrapper.find('[data-testid="panel-card-risco"]');
      expect(risco.exists()).toBe(true);
      // Risco de esfriar = lead parado: a mesma cor de "parado" da Esteira e do Centro (âmbar)
      expect(risco.classes()).toContain('border-l-n-amber-9');
      expect(risco.html()).not.toMatch(/ruby/);
    });

    // CV-12 (7.5): Temperatura, Risco e Quiz numa seção "Sinais", recolhível.
    it('Risco mora na seção Sinais, que recolhe e abre', async () => {
      const wrapper = mountBody({
        props: { lead: { ...lead, stalled: true } },
      });
      const botao = wrapper.find('[data-testid="sinais-toggle"]');
      expect(botao.attributes('aria-expanded')).toBe('true');
      const secao = botao.element.parentElement;
      expect(
        secao.querySelector('[data-testid="panel-card-risco"]')
      ).not.toBeNull();
      await botao.trigger('click');
      expect(botao.attributes('aria-expanded')).toBe('false');
      // recolhido, o Risco não some: o título avisa com o selo
      expect(wrapper.find('[data-testid="sinais-selo-risco"]').exists()).toBe(
        true
      );
    });

    it('trocar de lead reabre os Sinais', async () => {
      const wrapper = mountBody({
        props: { lead: { ...lead, stalled: true } },
      });
      await wrapper.find('[data-testid="sinais-toggle"]').trigger('click');
      await wrapper.setProps({
        lead: { ...lead, id: lead.id + 1, stalled: true },
      });
      expect(
        wrapper
          .find('[data-testid="sinais-toggle"]')
          .attributes('aria-expanded')
      ).toBe('true');
    });

    it('sem nenhum sinal (sem temperatura, risco ou quiz), a seção Sinais não existe', () => {
      const wrapper = mountBody({
        props: {
          lead: {
            ...lead,
            stalled: false,
            temperatura: null,
            custom_attributes: {},
          },
        },
      });
      expect(
        wrapper.find('[data-testid="panel-card-termometro"]').exists()
      ).toBe(false);
      expect(wrapper.find('[data-testid="sinais-toggle"]').exists()).toBe(
        false
      );
    });

    it('sem stalled, o cartão Risco não aparece', () => {
      const wrapper = mountBody();
      expect(wrapper.find('[data-testid="panel-card-risco"]').exists()).toBe(
        false
      );
    });

    it('clicar em "Preparar retomada" dispara leads/followUpDraft', async () => {
      const followUpDraft = vi.fn();
      const wrapper = mountBody({
        props: { lead: { ...lead, stalled: true } },
        spies: { followUpDraft },
      });
      await wrapper
        .find('[data-testid="risco-preparar-retomada"]')
        .trigger('click');
      await flushPromises();
      expect(followUpDraft).toHaveBeenCalledWith(expect.anything(), 7);
      expect(useAlert).toHaveBeenCalledWith('RAMON.RISCO.PREPARADO');
    });

    it.each([
      ['no_conversation', 'RAMON.RISCO.RECUSA.NO_CONVERSATION'],
      ['open_follow_up', 'RAMON.RISCO.RECUSA.OPEN_FOLLOW_UP'],
      ['recent_follow_up', 'RAMON.RISCO.RECUSA.RECENT_FOLLOW_UP'],
      [undefined, 'RAMON.FUNIL.SAVE_ERROR'],
    ])(
      '422 com reason %s → avisa o motivo, não "em preparo"',
      async (reason, key) => {
        useAlert.mockClear();
        const followUpDraft = vi.fn().mockRejectedValue({
          response: { data: { reason, days_ago: 2, min_gap_days: 5 } },
        });
        const wrapper = mountBody({
          props: { lead: { ...lead, stalled: true } },
          spies: { followUpDraft },
        });
        await wrapper
          .find('[data-testid="risco-preparar-retomada"]')
          .trigger('click');
        await flushPromises();
        expect(useAlert).toHaveBeenCalledWith(key);
        expect(useAlert).not.toHaveBeenCalledWith('RAMON.RISCO.PREPARADO');
      }
    );

    it('lead sem conversa: sem botão, explica o porquê', () => {
      const wrapper = mountBody({
        props: { lead: { ...lead, stalled: true, conversation_id: null } },
      });
      expect(
        wrapper.find('[data-testid="risco-preparar-retomada"]').exists()
      ).toBe(false);
      expect(wrapper.find('[data-testid="risco-sem-conversa"]').text()).toBe(
        'RAMON.RISCO.RECUSA.NO_CONVERSATION'
      );
    });

    it('o rascunho da retomada chega e a aba Notas abre nele, ao lado da conversa (CV-09)', async () => {
      const stalled = { ...lead, stalled: true };
      const wrapper = mountBody({ props: { lead: stalled } });
      await wrapper
        .find('[data-testid="risco-preparar-retomada"]')
        .trigger('click');
      await flushPromises();
      expect(wrapper.findComponent({ name: 'LeadNotes' }).exists()).toBe(false);
      await wrapper.setProps({
        lead: { ...stalled, follow_up_last_at: '2026-12-09T12:00:00Z' },
      });
      await flushPromises();
      expect(wrapper.findComponent({ name: 'LeadNotes' }).exists()).toBe(true);
    });

    it('retomada recusada desliga a espera: o broadcast seguinte não troca a aba (CV-09)', async () => {
      const followUpDraft = vi.fn().mockRejectedValue({
        response: { data: { reason: 'recent_follow_up', days_ago: 1 } },
      });
      const stalled = { ...lead, stalled: true };
      const wrapper = mountBody({
        props: { lead: stalled },
        spies: { followUpDraft },
      });
      await wrapper
        .find('[data-testid="risco-preparar-retomada"]')
        .trigger('click');
      await flushPromises();
      await wrapper.setProps({
        lead: { ...stalled, follow_up_last_at: '2026-12-09T12:00:00Z' },
      });
      await flushPromises();
      expect(wrapper.findComponent({ name: 'LeadNotes' }).exists()).toBe(false);
    });

    it('broadcast de retomada sem ter pedido aqui não troca a aba', async () => {
      const wrapper = mountBody();
      await wrapper.setProps({
        lead: { ...lead, follow_up_last_at: '2026-12-09T12:00:00Z' },
      });
      await flushPromises();
      expect(wrapper.findComponent({ name: 'LeadNotes' }).exists()).toBe(false);
    });

    it('notas recarregam pelo follow_up_last_at do broadcast', async () => {
      const wrapper = mountBody();
      await flushPromises();
      expect(LeadsAPI.getNotes).toHaveBeenCalledTimes(1);
      await wrapper.setProps({
        lead: { ...lead, follow_up_last_at: '2026-10-05T12:00:00Z' },
      });
      await flushPromises();
      expect(LeadsAPI.getNotes).toHaveBeenCalledTimes(2);
      expect(LeadsAPI.getNotes).toHaveBeenLastCalledWith(7);
    });

    it('Andamento mostra a última simulação e leva a Cálculos', async () => {
      const ultima = {
        mensal: 706,
        atrasados: 25416,
        em: '2026-10-02T15:00:00Z',
        parametros: { der: '2021-12-11' },
      };
      const wrapper = mountBody({
        props: {
          lead: { ...lead, custom_attributes: { ultima_simulacao: ultima } },
        },
      });
      const linha = wrapper.find('[data-testid="panel-ultima-simulacao"]');
      expect(linha.text()).toContain('RAMON.LEAD_PANEL.ANDAMENTO.LAST_SIM');
      expect(linha.text()).toContain(`~${formatBrl(25416)}`);
      expect(linha.text()).toContain(`~${formatBrl(706)}`);
      expect(linha.text()).toContain('02/10');
      routerPush.mockClear();
      await linha.trigger('click');
      expect(routerPush).toHaveBeenCalledWith({
        name: 'ramon_calculos_lead',
        params: { leadId: lead.id },
      });
    });

    it('sem simulação, nenhuma linha no Andamento', () => {
      const wrapper = mountBody();
      expect(
        wrapper.find('[data-testid="panel-ultima-simulacao"]').exists()
      ).toBe(false);
    });

    it('risco continua funcional no drawer (a action é independente de contexto)', () => {
      const wrapper = mountBody({
        props: { context: 'drawer', lead: { ...lead, stalled: true } },
      });
      expect(wrapper.find('[data-testid="panel-card-risco"]').exists()).toBe(
        true
      );
    });
  });
});
