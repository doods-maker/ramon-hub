import { mount } from '@vue/test-utils';
import RamonEvent from '../RamonEvent.vue';
import AvatarDaMensagem from 'dashboard/routes/dashboard/ramon/components/conversation/AvatarDaMensagem.vue';
import { provideMessageContext } from '../../provider.js';
import { emitter } from 'shared/helpers/mitt';
import { useAlert } from 'dashboard/composables';

vi.mock('shared/helpers/mitt', () => ({ emitter: { emit: vi.fn() } }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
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

const mountRamonEvent = contentAttributes =>
  mount(
    {
      components: { RamonEvent },
      setup() {
        provideMessageContext({
          content: 'Um evento do coach',
          contentAttributes: { value: contentAttributes },
        });
      },
      template: '<RamonEvent />',
    },
    {
      global: { mocks: { $t: key => key } },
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
    expect(html).toContain('focus-visible:ring');
  });
});
