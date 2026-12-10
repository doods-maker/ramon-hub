import { ref } from 'vue';
import { mount } from '@vue/test-utils';
import RamonEvent from '../RamonEvent.vue';
import AvatarDaMensagem from 'dashboard/routes/dashboard/ramon/components/conversation/AvatarDaMensagem.vue';
import AvatarIniciais from 'dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue';
import { provideMessageContext } from '../../provider.js';
import { emitter } from 'shared/helpers/mitt';
import { useAlert } from 'dashboard/composables';
import { useAbaDoCliente } from 'dashboard/routes/dashboard/ramon/composables/useAbaDoCliente';

vi.mock('shared/helpers/mitt', () => ({ emitter: { emit: vi.fn() } }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
const updateUISettings = vi.hoisted(() => vi.fn());
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({ updateUISettings }),
}));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));
const mockLead = vi.hoisted(() => ({ atual: undefined }));
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: key => {
    if (key === 'getSelectedChat') return { value: { id: 1 } };
    if (key === 'leads/getLeadByConversationId')
      return { value: () => mockLead.atual };
    return { value: [] };
  },
}));
vi.mock('dashboard/routes/dashboard/ramon/composables/useDocSugestao', () => ({
  useDocSugestao: () => ({ pending: { value: false }, resolver: vi.fn() }),
}));

const mountRamonEvent = (
  contentAttributes,
  { content = 'Um evento do coach', createdAt = 0 } = {}
) =>
  mount(
    {
      components: { RamonEvent },
      setup() {
        provideMessageContext({
          content,
          contentAttributes: { value: contentAttributes },
          createdAt: ref(createdAt),
          conversationId: ref(318),
        });
      },
      template: '<RamonEvent />',
    },
    {
      global: { mocks: { $t: key => key }, stubs: { CartaoProcesso: true } },
    }
  );

describe('RamonEvent', () => {
  it('renderiza as opções do coach com título, texto e botão usar', () => {
    const wrapper = mountRamonEvent({
      ramonEvent: 'coach',
      objecao: 'preco',
      opcoes: [
        { titulo: 'Empatia', texto: 'Entendo a preocupação...' },
        { titulo: 'Prova social', texto: 'Já ajudamos centenas de casos...' },
      ],
    });

    const botoes = wrapper.findAll('[data-testid="coach-usar"]');
    expect(botoes).toHaveLength(2);
    expect(botoes[0].text()).toContain('Empatia');
    expect(botoes[0].text()).toContain('Entendo a preocupação...');
  });

  it('clicar em usar emite insertIntoNormalEditor com o texto e mostra alerta', async () => {
    const wrapper = mountRamonEvent({
      ramonEvent: 'coach',
      objecao: 'preco',
      opcoes: [{ titulo: 'Empatia', texto: 'Entendo a preocupação...' }],
    });

    await wrapper.find('[data-testid="coach-usar"]').trigger('click');

    expect(emitter.emit).toHaveBeenCalledWith(
      'insertIntoNormalEditor',
      'Entendo a preocupação...'
    );
    expect(useAlert).toHaveBeenCalledWith('RAMON.COACH.USADO');
  });

  it('evento não-coach (doc_match) não renderiza opções', () => {
    const wrapper = mountRamonEvent({
      ramonEvent: 'doc_match',
      itemId: 3,
      attachmentId: 99,
    });

    expect(wrapper.find('[data-testid="coach-usar"]').exists()).toBe(false);
  });

  const raiz = w => w.find('[data-bubble-name="ramon-event"]');

  it('pele neutra: texto 12 cinza, sem iris, sem fundo, sem borda e sem margem própria', () => {
    const w = mountRamonEvent({ ramonEvent: 'fluxo' });
    const classes = raiz(w).classes();
    expect(classes).toEqual(
      expect.arrayContaining(['text-xs', 'text-n-slate-11'])
    );
    expect(classes.join(' ')).not.toMatch(/iris|border|bg-|(^|\s)m[bty]-/);
    expect(w.find('[data-testid="evento-linha"]').classes()).toEqual(
      expect.arrayContaining(['min-h-5', 'gap-1.5', 'text-xs'])
    );
  });

  it('ícone da IA de 16 no começo e check no fim', () => {
    const w = mountRamonEvent({ ramonEvent: 'fluxo' });
    expect(w.findComponent(AvatarDaMensagem).props()).toMatchObject({
      tipo: 'ia',
      tamanho: 16,
    });
    expect(w.find('[data-testid="evento-ok"]').classes()).toEqual(
      expect.arrayContaining(['i-lucide-check', 'size-3'])
    );
  });

  it('coach: quadrado em âmbar no lugar do petróleo, sem check enquanto há opções', () => {
    const w = mountRamonEvent({
      ramonEvent: 'coach',
      opcoes: [{ titulo: 'Empatia', texto: 'Entendo' }],
    });
    expect(w.findComponent(AvatarDaMensagem).exists()).toBe(false);
    expect(w.find('[data-testid="evento-coach-icone"]').classes()).toEqual(
      expect.arrayContaining(['size-4', 'rounded-[25%]'])
    );
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(false);
  });

  it('Dispensar em cinza secundário, sem opacidade (contraste ≥ 4,5:1)', () => {
    mockLead.atual = {
      custom_attributes: { doc_sugestao: { attachment_id: 99 } },
    };
    const w = mountRamonEvent({
      ramonEvent: 'doc_match',
      itemId: 3,
      attachmentId: 99,
    });
    mockLead.atual = undefined;
    const dispensar = w.find('[data-testid="ramon-event-dismiss"]');
    expect(dispensar.classes()).toContain('text-n-slate-11');
    expect(dispensar.classes().join(' ')).not.toMatch(
      /(^|\s)opacity-|text-n-blue-11/
    );
    expect(w.find('[data-testid="ramon-event-confirm"]').classes()).toContain(
      'text-n-blue-11'
    );
  });

  it('coach: âmbar só no ícone; opções com borda neutra e largura toda', () => {
    const w = mountRamonEvent({
      ramonEvent: 'coach',
      opcoes: [{ titulo: 'Empatia', texto: 'Entendo' }],
    });
    const opcao = w.find('[data-testid="coach-usar"]');
    expect(opcao.classes()).toEqual(
      expect.arrayContaining(['border-n-weak', 'hover:border-n-strong'])
    );
    expect(opcao.classes().join(' ')).not.toContain('amber');
    expect(w.find('[data-testid="coach-opcoes"]').classes()).toContain(
      'w-full'
    );
  });

  it('"Usar" do coach no azul do hub, sem iris, com anel de foco', () => {
    const w = mountRamonEvent({
      ramonEvent: 'coach',
      opcoes: [{ titulo: 'Empatia', texto: 'Entendo' }],
    });
    const html = w.find('[data-testid="coach-usar"]').html();
    expect(html).toContain('bg-n-brand');
    expect(html).not.toContain('iris');
    expect(html).toContain('focus-visible:outline-2');
  });
});

describe('rastro da IA', () => {
  const AGORA = 1796663100; // 2026-12-07T17:05:00Z
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-07T17:05:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('tool_lida: ícone da IA de 16, texto do content e check, sem iris', () => {
    const w = mountRamonEvent(
      { ramonEvent: 'tool_lida', estado: 'ok' },
      { content: 'IA leu a mensagem', createdAt: AGORA }
    );
    const linha = w.find('[data-testid="rastro-ia"]');
    expect(linha.text()).toContain('IA leu a mensagem');
    expect(linha.classes()).toEqual(
      expect.arrayContaining([
        'text-xs',
        'leading-4',
        'text-n-slate-11',
        'min-h-5',
        'gap-1.5',
        'mt-3',
        'mb-0',
      ])
    );
    expect(w.findComponent(AvatarDaMensagem).props()).toMatchObject({
      tipo: 'ia',
      tamanho: 16,
    });
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(true);
    expect(w.html()).not.toContain('iris');
  });

  it('tool_advbox em andamento: spinner no lugar do ícone, sem check, role status', () => {
    const w = mountRamonEvent(
      { ramonEvent: 'tool_advbox', estado: 'andamento' },
      { content: 'Consultando o ADVBOX…', createdAt: AGORA - 5 }
    );
    expect(w.find('[data-testid="rastro-spinner"]').exists()).toBe(true);
    expect(w.findComponent(AvatarIniciais).exists()).toBe(false);
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(false);
    expect(w.find('[data-testid="rastro-ia"]').attributes('role')).toBe(
      'status'
    );
  });

  it('andamento há mais de 120 s: sem spinner (worker caiu), ícone do ADVBOX, sem check', () => {
    const w = mountRamonEvent(
      { ramonEvent: 'tool_advbox', estado: 'andamento' },
      { createdAt: AGORA - 121 }
    );
    expect(w.find('[data-testid="rastro-spinner"]').exists()).toBe(false);
    expect(w.findComponent(AvatarIniciais).props()).toMatchObject({
      tipo: 'integracao-evento',
      tamanho: 16,
      nome: 'RAMON.RASTRO.ADVBOX',
    });
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(false);
  });

  it('tool_advbox ok com processo: check e CartaoProcesso do fio com o processo', () => {
    const processo = {
      numero: '5004321-18.2025.4.04.7207',
      protocolo: null,
      compromisso: {
        tipo: 'pericia',
        quando: '2027-01-12 09:00:00',
        formato: 'presencial',
      },
    };
    const w = mountRamonEvent(
      { ramonEvent: 'tool_advbox', estado: 'ok', processo },
      { createdAt: AGORA }
    );
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(true);
    const cartao = w.findComponent({ name: 'CartaoProcesso' });
    expect(cartao.props('processo')).toEqual(processo);
    expect(cartao.props('variante')).toBe('fio');
    expect(cartao.classes()).toEqual(expect.arrayContaining(['mt-4', 'mb-1']));
  });

  it('tool_advbox falhou: sem check e sem cartão, mesmo com processo', () => {
    const w = mountRamonEvent(
      {
        ramonEvent: 'tool_advbox',
        estado: 'falhou',
        processo: { numero: '1' },
      },
      { createdAt: AGORA }
    );
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(false);
    expect(w.findComponent({ name: 'CartaoProcesso' }).exists()).toBe(false);
  });

  it('tool_advbox falhou: ícone do ADVBOX (variante da linha de evento), não o da IA', () => {
    const w = mountRamonEvent(
      { ramonEvent: 'tool_advbox', estado: 'falhou' },
      { content: 'O ADVBOX não respondeu', createdAt: AGORA }
    );
    expect(w.findComponent(AvatarIniciais).props()).toMatchObject({
      tipo: 'integracao-evento',
      tamanho: 16,
    });
    expect(w.findComponent(AvatarIniciais).classes()).toContain('bg-n-card');
    expect(w.findComponent(AvatarDaMensagem).exists()).toBe(false);
    expect(w.find('[data-testid="rastro-spinner"]').exists()).toBe(false);
  });

  it('tool_advbox ok sem processo: check e sem cartão', () => {
    const w = mountRamonEvent(
      { ramonEvent: 'tool_advbox', estado: 'ok' },
      { createdAt: AGORA }
    );
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(true);
    expect(w.findComponent({ name: 'CartaoProcesso' }).exists()).toBe(false);
  });

  it('dado_guardado sem estado: IA, valor em mono depois do texto e check', () => {
    const w = mountRamonEvent(
      { ramonEvent: 'dado_guardado', valor: '12/01, 9h' },
      { content: 'Guardou Próxima perícia:', createdAt: AGORA }
    );
    const valor = w.find('[data-testid="rastro-valor"]');
    expect(valor.text()).toBe('12/01, 9h');
    expect(valor.classes()).toEqual(
      expect.arrayContaining(['font-mono', 'tabular-nums'])
    );
    expect(w.findComponent(AvatarDaMensagem).props('tipo')).toBe('ia');
    expect(w.find('[data-testid="evento-ok"]').exists()).toBe(true);
  });

  describe('Ver andamentos', () => {
    const consulta = (extra = {}) =>
      mountRamonEvent(
        {
          ramonEvent: 'tool_advbox',
          estado: 'ok',
          verAndamentos: true,
          ...extra,
        },
        { content: 'Consultou o ADVBOX', createdAt: AGORA }
      );

    it('ok com a flag: botão nativo com anel de foco depois do texto', () => {
      const botao = consulta().find('[data-testid="rastro-ver-andamentos"]');
      expect(botao.exists()).toBe(true);
      expect(botao.element.tagName).toBe('BUTTON');
      expect(botao.attributes('type')).toBe('button');
      expect(botao.text()).toBe('RAMON.RASTRO.VER_ANDAMENTOS');
      expect(botao.classes().join(' ')).toContain('focus-visible:outline-2');
    });

    it('sem a flag, falhou, andamento e outros tipos: sem botão', () => {
      const sem = attrs =>
        mountRamonEvent(attrs, { createdAt: AGORA - 5 })
          .find('[data-testid="rastro-ver-andamentos"]')
          .exists();
      expect(sem({ ramonEvent: 'tool_advbox', estado: 'ok' })).toBe(false);
      expect(
        sem({
          ramonEvent: 'tool_advbox',
          estado: 'falhou',
          verAndamentos: true,
        })
      ).toBe(false);
      expect(
        sem({
          ramonEvent: 'tool_advbox',
          estado: 'andamento',
          verAndamentos: true,
        })
      ).toBe(false);
      expect(
        sem({ ramonEvent: 'tool_lida', estado: 'ok', verAndamentos: true })
      ).toBe(false);
    });

    it('clicar abre o painel lateral e pede a aba Processos desta conversa', async () => {
      const { pedido } = useAbaDoCliente();
      pedido.value = null;
      await consulta()
        .find('[data-testid="rastro-ver-andamentos"]')
        .trigger('click');
      expect(updateUISettings).toHaveBeenCalledWith({
        is_contact_sidebar_open: true,
        is_copilot_panel_open: false,
      });
      expect(pedido.value).toMatchObject({
        conversationId: 318,
        aba: 'processos',
      });
    });
  });

  it('coach e doc_match não viram rastro', () => {
    expect(
      mountRamonEvent({ ramonEvent: 'coach', opcoes: [] })
        .find('[data-testid="rastro-ia"]')
        .exists()
    ).toBe(false);
    expect(
      mountRamonEvent({ ramonEvent: 'doc_match' })
        .find('[data-testid="rastro-ia"]')
        .exists()
    ).toBe(false);
  });
});
