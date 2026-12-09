import { mount } from '@vue/test-utils';
import SwimlaneBoard from '../SwimlaneBoard.vue';
import Draggable from 'vuedraggable';
import SwimlaneCell from '../SwimlaneCell.vue';
import LeadCard from '../LeadCard.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: key => key }),
}));

const stubStore = {
  getters: {
    'leadConfig/getChannels': [{ key: 'whatsapp', label: 'WhatsApp' }],
    'leadConfig/getStages': [],
    getCurrentRole: 'agent', // o LeadCard lê o papel
  },
  dispatch: vi.fn(),
};

const stages = [
  { id: 1, name: 'Novo', color: '#a00' },
  { id: 2, name: 'Triagem', color: '#0a0' },
];

const leads = [
  {
    id: 10,
    name: 'Ana',
    lead_stage_id: 1,
    position: 0,
    thesis_id: 5,
    thesis_name: 'B31',
    sdr_id: 3,
    sdr_name: 'Edu',
    channel: 'whatsapp',
    value: 100,
  },
  {
    id: 11,
    name: 'Bia',
    lead_stage_id: 2,
    position: 0,
    thesis_id: 5,
    thesis_name: 'B31',
    sdr_id: 4,
    sdr_name: 'Ramon',
    closer_id: 7,
    closer_name: 'Gabi',
    channel: 'whatsapp',
    value: 50,
  },
  {
    id: 12,
    name: 'Caio',
    lead_stage_id: 1,
    position: 1,
    thesis_id: null,
    thesis_name: null,
    sdr_id: 3,
    sdr_name: 'Edu',
    channel: 'whatsapp',
    value: 0,
  },
];

const mountBoard = (props = {}) =>
  mount(SwimlaneBoard, {
    props: { stages, leads, groupBy: 'thesis', ...props },
    global: {
      mocks: { $t: k => k },
      plugins: [
        {
          install: app => {
            app.config.globalProperties.$store = stubStore;
          },
        },
      ],
    },
  });

describe('SwimlaneBoard', () => {
  it('agrupa por tese com "Sem grupo" por último', () => {
    const wrapper = mountBoard();
    const names = wrapper
      .findAll('[data-testid="swimlane-name"]')
      .map(n => n.text());
    expect(names).toEqual(['B31', 'RAMON.KANBAN.LANES.NO_GROUP']);
  });

  it('mostra contagem e soma na célula-resumo da raia', () => {
    const wrapper = mountBoard();
    const summary = wrapper.find('[data-testid="swimlane-summary"]');
    expect(summary.text()).toContain('2');
    expect(summary.text()).toContain('150');
  });

  it('distribui os cards da raia pelas etapas', () => {
    const wrapper = mountBoard();
    const firstLane = wrapper.findAll('[data-testid="swimlane"]')[0];
    const cells = firstLane.findAllComponents(SwimlaneCell);
    expect(cells).toHaveLength(2);
    expect(cells[0].text()).toContain('Ana');
    expect(cells[1].text()).toContain('Bia');
  });

  // FU-02: a mesma ordem das colunas (ordemNaColuna), não a posição antiga
  it('na célula, há mais tempo na etapa primeiro; no ganho, quem acabou de fechar', () => {
    const lead = (id, etapa, quando, position) => ({
      id,
      name: `L${id}`,
      lead_stage_id: etapa,
      stage_entered_at: quando,
      position,
      thesis_id: 5,
      thesis_name: 'B31',
    });
    const wrapper = mountBoard({
      stages: [
        { id: 1, name: 'Novo' },
        { id: 7, name: 'Fechado', is_won: true },
      ],
      leads: [
        lead(1, 1, '2026-12-08T10:00:00Z', 0),
        lead(2, 1, '2026-11-01T10:00:00Z', 5),
        lead(3, 7, '2026-11-01T10:00:00Z', 0),
        lead(4, 7, '2026-12-08T10:00:00Z', 5),
      ],
    });
    const [novo, fechado] = wrapper.findAllComponents(SwimlaneCell);
    expect(novo.props('leads').map(l => l.id)).toEqual([2, 1]);
    expect(fechado.props('leads').map(l => l.id)).toEqual([4, 3]);
  });

  it('agrupar por Closer refaz as raias (sem Closer = Sem grupo, por último)', () => {
    const wrapper = mountBoard({ groupBy: 'closer' });
    const names = wrapper
      .findAll('[data-testid="swimlane-name"]')
      .map(n => n.text());
    expect(names).toEqual(['Gabi', 'RAMON.KANBAN.LANES.NO_GROUP']);
  });

  it('agrupar por SDR refaz as raias', async () => {
    const wrapper = mountBoard({ groupBy: 'sdr' });
    const names = wrapper
      .findAll('[data-testid="swimlane-name"]')
      .map(n => n.text());
    expect(names).toEqual(['Edu', 'Ramon']);
  });

  it('re-emite move do cell com a etapa de destino', () => {
    const wrapper = mountBoard();
    wrapper
      .findComponent(SwimlaneCell)
      .vm.$emit('move', { id: 10, leadStageId: 2 });
    expect(wrapper.emitted().move[0][0]).toEqual({
      id: 10,
      leadStageId: 2,
    });
  });

  it('o move do cartão na raia chega ao board', () => {
    const wrapper = mountBoard();
    const payload = { id: 10, leadStageId: 2, lead: leads[0] };
    wrapper.findComponent(LeadCard).vm.$emit('move', payload);
    expect(wrapper.emitted().move.at(-1)[0]).toEqual(payload);
  });

  it('a célula passa lote quando há seleção', () => {
    const wrapper = mountBoard({ lote: true });
    expect(wrapper.findComponent(LeadCard).props('lote')).toBe(true);
    expect(mountBoard().findComponent(LeadCard).props('lote')).toBe(false);
  });

  it('agrupar por prioridade: uma raia por valor e "Sem grupo" por último', () => {
    const withPriority = [
      { ...leads[0], priority: 'high' },
      { ...leads[1], priority: 'urgent' },
      { ...leads[2], priority: null },
    ];
    const wrapper = mountBoard({ groupBy: 'priority', leads: withPriority });
    const nomes = wrapper
      .findAll('[data-testid="swimlane-name"]')
      .map(n => n.text());
    expect(nomes).toEqual(
      expect.arrayContaining([
        'CONVERSATION.PRIORITY.OPTIONS.HIGH',
        'CONVERSATION.PRIORITY.OPTIONS.URGENT',
      ])
    );
    expect(nomes.at(-1)).toBe('RAMON.KANBAN.LANES.NO_GROUP');
  });

  describe('arrasto que levanta (D19)', () => {
    it('o Draggable dos cartões recebe as opções de arrasto', () => {
      const w = mountBoard();
      expect(w.findComponent(Draggable).vm.$attrs).toMatchObject({
        forceFallback: true,
        dragClass: 'ramon-drag-lift',
        ghostClass: 'ramon-drag-vaga',
        draggable: '.ramon-drag-item',
        // FU-02: sem reordenar dentro da célula
        sort: false,
      });
    });

    it('cada cartão vai dentro do invólucro ramon-drag-item', () => {
      const w = mountBoard();
      const itens = w.findAll('.ramon-drag-item');
      expect(itens).toHaveLength(leads.length);
      itens.forEach(i =>
        expect(i.find('[data-testid="lead-card-body"]').exists()).toBe(true)
      );
    });

    it('nenhum Draggable usa ramon-drag-ghost', () => {
      expect(mountBoard().html()).not.toContain('ramon-drag-ghost');
    });
  });
});
