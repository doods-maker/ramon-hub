import { shallowMount, mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import i18nMessages from 'dashboard/i18n';
import Draggable from 'vuedraggable';
import KanbanColumn from '../KanbanColumn.vue';
import LeadCard from '../LeadCard.vue';

const stage = { id: 5, name: 'Qualificação', probability: 40 };
const leads = [{ id: 10, name: 'João', lead_stage_id: 5, position: 0 }];

// A i18n global do vitest é `en`: a coluna fala PT, então monta com pt_BR.
const i18nPt = () =>
  createI18n({ legacy: false, locale: 'pt_BR', messages: i18nMessages });
// o LeadCard lê getCurrentRole (quem pode atribuir o SDR)
const comEtapas = (etapas = []) => ({
  install: app => {
    app.config.globalProperties.$store = {
      getters: { 'leadConfig/getStages': etapas, getCurrentRole: 'agent' },
    };
  },
});
const opts = (plugins = []) => ({
  plugins: [i18nPt(), comEtapas(), ...plugins],
  // o menu da etapa é teleportado pro body; o stub o mantém no wrapper
  stubs: { teleport: true },
});
const mountColumn = (props = {}) =>
  shallowMount(KanbanColumn, {
    props: { stage, leads, ...props },
    global: opts(),
  });
const mountFull = (props = {}, plugins = []) =>
  mount(KanbanColumn, {
    props: { stage, leads, ...props },
    global: opts(plugins),
  });
const find = (w, id) => w.find(`[data-testid="${id}"]`);
const quatro = [1, 2, 3, 4].map(id => ({ id, lead_stage_id: 5, value: 0 }));

describe('KanbanColumn.vue', () => {
  it('emite "move" com a etapa de destino quando um card chega (evt.added)', () => {
    const wrapper = mountColumn();
    wrapper
      .findComponent(Draggable)
      .vm.$emit('change', { added: { element: { id: 10 }, newIndex: 2 } });

    expect(wrapper.emitted('move')).toBeTruthy();
    expect(wrapper.emitted('move')[0][0]).toEqual({
      id: 10,
      leadStageId: 5,
    });
  });

  // Solto noutra coluna, o cartão já entra onde o servidor vai pô-lo (acabou de
  // entrar na etapa), sem pular quando a resposta chega.
  it.each([
    ['aberta: no fim da fila', stage, [10, 20]],
    ['de ganho: no topo', { ...stage, is_won: true }, [20, 10]],
  ])('cartão solto em etapa %s', async (_, etapa, ordem) => {
    const w = mountFull({
      stage: etapa,
      leads: [
        { id: 10, name: 'João', stage_entered_at: '2026-12-01T10:00:00Z' },
      ],
    });
    const chegou = {
      id: 20,
      name: 'Ana',
      stage_entered_at: '2026-01-01T10:00:00Z',
    };
    const arrasto = w.findComponent(Draggable);
    await arrasto.vm.$emit('update:modelValue', [chegou, ...w.props('leads')]);
    await arrasto.vm.$emit('change', {
      added: { element: chegou, newIndex: 0 },
    });
    expect(w.findAllComponents(LeadCard).map(c => c.props('lead').id)).toEqual(
      ordem
    );
  });

  // FU-02 (decisão 6a): a coluna se ordena sozinha; arrastar só troca de etapa.
  it('não reordena dentro da coluna: sort desligado e evt.moved não emite "move"', () => {
    const wrapper = mountColumn();
    const arrasto = wrapper.findComponent(Draggable);
    expect(arrasto.vm.$attrs.sort).toBe(false);
    arrasto.vm.$emit('change', {
      moved: { element: { id: 10 }, newIndex: 1 },
    });
    expect(wrapper.emitted('move')).toBeFalsy();
  });

  it('NÃO emite "move" para a coluna de origem (evt.removed)', () => {
    const wrapper = mountColumn();
    wrapper
      .findComponent(Draggable)
      .vm.$emit('change', { removed: { element: { id: 10 }, oldIndex: 0 } });

    expect(wrapper.emitted('move')).toBeFalsy();
  });

  it('sincroniza a contagem local quando a prop leads muda', async () => {
    const wrapper = mountColumn();
    expect(wrapper.find('[data-testid="stage-count"]').text()).toBe('1');

    await wrapper.setProps({
      leads: [...leads, { id: 11, name: 'Ana', lead_stage_id: 5, position: 1 }],
    });
    expect(wrapper.find('[data-testid="stage-count"]').text()).toBe('2');
  });

  it('re-emite openLead vindo do LeadCard', () => {
    const wrapper = mount(KanbanColumn, {
      props: { stage, leads },
      global: opts(),
    });
    wrapper.findComponent(LeadCard).vm.$emit('openLead', { id: 10 });
    expect(wrapper.emitted('openLead')[0][0]).toEqual({ id: 10 });
  });

  describe('topo com a cor da etapa', () => {
    const valor = (id, value) => ({ id, lead_stage_id: 5, value });
    it('quantidade, "62% avançam" com a dica e a cor da etapa', () => {
      const w = mountFull({
        stage: { ...stage, color: '#0ea5e9' },
        leads: quatro,
        conversionRate: 62,
      });
      expect(find(w, 'stage-count').text()).toBe('4');
      expect(find(w, 'stage-avancam').text()).toBe('62% avançam');
      expect(find(w, 'stage-avancam').attributes('title')).toBe(
        'Conversão da etapa nos últimos 90 dias'
      );
      expect(w.find('.ramon-column-topo').attributes('style')).toContain(
        '--stage: #0ea5e9'
      );
    });

    it('coluna vazia ou etapa sem conversão: sem "% avançam"', () => {
      const vazia = mountFull({ leads: [], conversionRate: 62 });
      expect(find(vazia, 'stage-count').text()).toBe('0');
      expect(find(vazia, 'stage-avancam').exists()).toBe(false);
      const ganho = mountFull({ leads: quatro, conversionRate: null });
      expect(find(ganho, 'stage-avancam').exists()).toBe(false);
    });

    it('total em reais sem centavos; total zero não aparece', () => {
      const w = mountFull({
        leads: [valor(1, 40000), valor(2, null), valor(3, 3200)],
      });
      expect(find(w, 'stage-soma-toggle').text()).toBe('R$\u00a043.200');
      expect(
        find(mountFull({ leads: quatro }), 'stage-soma-toggle').exists()
      ).toBe(false);
    });

    it('ponderado mostra soma × probabilidade e o menu emite trocarSoma', async () => {
      const w = mountFull({ leads: [valor(1, 1000)], modoSoma: 'ponderado' });
      expect(find(w, 'stage-soma-toggle').text()).toBe('R$\u00a0400 ponderado');
      await find(w, 'stage-soma-toggle').trigger('click');
      await find(w, 'stage-soma-soma').trigger('click');
      expect(w.emitted('trocarSoma')[0]).toEqual(['soma']);
      expect(find(w, 'stage-soma-menu').exists()).toBe(false);
    });

    it('Esc com o foco num item do menu Soma fecha o menu', async () => {
      const w = mountFull({ leads: [valor(1, 1000)] });
      await find(w, 'stage-soma-toggle').trigger('click');
      await find(w, 'stage-soma-ponderado').trigger('keydown', {
        key: 'Escape',
      });
      expect(find(w, 'stage-soma-menu').exists()).toBe(false);
    });
  });

  describe('"+" da coluna', () => {
    it('emite novoLead com o id da etapa', async () => {
      const w = mountFull();
      await find(w, 'stage-new-lead').trigger('click');
      expect(w.emitted('novoLead')[0]).toEqual([5]);
      expect(find(w, 'stage-new-lead').attributes('aria-label')).toBe(
        'Novo lead em Qualificação'
      );
    });

    it('etapas de ganho e de perda não têm "+" (gate de valor e motivo)', () => {
      expect(
        find(
          mountFull({ stage: { ...stage, is_won: true } }),
          'stage-new-lead'
        ).exists()
      ).toBe(false);
      expect(
        find(
          mountFull({ stage: { ...stage, is_lost: true } }),
          'stage-new-lead'
        ).exists()
      ).toBe(false);
    });
  });

  describe('coluna vazia', () => {
    it('com leads em outras colunas: tracejado "Arraste um lead para cá" em text-2', () => {
      const w = mountFull({ leads: [], quadroTemLeads: true });
      const vazio = find(w, 'column-empty');
      expect(vazio.text()).toBe('Arraste um lead para cá');
      expect(vazio.classes()).toContain('border-dashed');
      expect(vazio.classes()).toContain('text-n-slate-11');
    });

    it('com filtro ligado: diz que o filtro escondeu os leads e oferece "Limpar filtros" (FU-21)', async () => {
      const w = mountFull({ leads: [], quadroTemLeads: true, filtrado: true });
      const vazio = find(w, 'column-empty');
      expect(vazio.text()).toContain('Nenhum lead desta etapa no filtro');
      expect(vazio.text()).not.toContain('Arraste');
      // Astryx: filtro sem resultado = lupa + Limpar filtros
      expect(vazio.find('.i-lucide-search-x').exists()).toBe(true);
      await find(w, 'column-empty-limpar').trigger('click');
      expect(w.emitted('limparFiltros')).toHaveLength(1);
    });

    it('sem leads no quadro (filtro sem resultado): sem tracejado', () => {
      const w = mountFull({ leads: [], quadroTemLeads: false });
      expect(find(w, 'column-empty').exists()).toBe(false);
    });

    it('o tracejado não vira item arrastável (só .ramon-drag-item arrasta)', () => {
      const w = mountFull({ leads: [], quadroTemLeads: true });
      expect(w.findComponent(Draggable).vm.$attrs.draggable).toBe(
        '.ramon-drag-item'
      );
      expect(find(w, 'column-empty').classes()).not.toContain(
        'ramon-drag-item'
      );
    });
  });

  describe('alertas em ícone + número', () => {
    it('lead parado vira número com o texto no aria-label', () => {
      const w = mountFull({
        stage: { id: 5, name: 'Qualificação', stalled_after_days: 3 },
        leads: [{ id: 1, lead_stage_id: 5, stalled: true }],
      });
      const a = find(w, 'column-alert-stalled');
      expect(a.text()).toBe('1');
      expect(a.attributes('role')).toBe('img');
      expect(a.attributes('aria-label')).toBe(
        '1 lead parado há mais de 3 dias'
      );
      expect(a.attributes('title')).toBe('1 lead parado há mais de 3 dias');
    });

    it('prescrevendo conta leads com parcela prescrita, não o valor', () => {
      const w = mountFull({
        leads: [
          {
            id: 1,
            lead_stage_id: 5,
            dcb_em: '2019-01-01',
            benefit_monthly_value: 1412,
          },
        ],
      });
      const a = find(w, 'column-alert-prescribing');
      expect(a.text()).toBe('1');
      expect(a.attributes('aria-label')).toBe(
        '1 lead com parcelas prescrevendo'
      );
    });
  });

  describe('alertas agregados no header', () => {
    const breachedSla = {
      due_at: new Date(Date.now() - 3600000).toISOString(),
      replied_at: null,
      minutes: 60,
    };

    it('conta os leads fora do SLA sem resposta (perigo)', () => {
      const w = mountFull({
        stage: { id: 1, name: 'Novo' },
        leads: [
          { id: 1, lead_stage_id: 1, sla: breachedSla },
          {
            id: 2,
            lead_stage_id: 1,
            sla: { ...breachedSla, replied_at: new Date().toISOString() },
          },
          {
            id: 3,
            lead_stage_id: 1,
            sla: {
              ...breachedSla,
              due_at: new Date(Date.now() + 3600000).toISOString(),
            },
          },
          { id: 4, lead_stage_id: 1 },
        ],
      });
      const a = find(w, 'column-alert-sla');
      expect(a.text()).toBe('1');
      expect(a.find('span').classes()).toContain(
        'text-[rgb(var(--ramon-perigo-texto))]'
      );
      expect(a.attributes('aria-label')).toBe(
        '1 lead fora do SLA de 1º contato'
      );
    });

    it('fora da etapa de entrada não conta "fora do SLA"', () => {
      const w = mountFull(
        {
          stage: { id: 3, name: 'Reunião' },
          leads: [{ id: 1, lead_stage_id: 3, sla: breachedSla }],
        },
        [
          comEtapas([
            { id: 1, position: 1 },
            { id: 3, position: 3 },
          ]),
        ]
      );
      expect(find(w, 'column-alert-sla').exists()).toBe(false);
    });

    it('prioriza prescrevendo > SLA > parados e mostra até 2 alertas', () => {
      const w = mountFull({
        stage: { id: 1, name: 'Novo' },
        leads: [
          {
            id: 1,
            lead_stage_id: 1,
            stalled: true,
            dcb_em: '2019-01-01',
            benefit_monthly_value: 1412,
            sla: breachedSla,
          },
        ],
      });
      expect(find(w, 'column-alert-prescribing').exists()).toBe(true);
      expect(find(w, 'column-alert-sla').exists()).toBe(true);
      expect(find(w, 'column-alert-stalled').exists()).toBe(false);
    });

    it('parado usa o tom de atenção e coluna saudável não tem alerta', () => {
      const w = mountFull({
        leads: [{ id: 1, lead_stage_id: 5, stalled: true }],
      });
      expect(find(w, 'column-alert-stalled').find('span').classes()).toContain(
        'text-[rgb(var(--ramon-atencao-texto))]'
      );
      const saudavel = mountFull();
      expect(find(saudavel, 'column-alert-stalled').exists()).toBe(false);
      expect(find(saudavel, 'column-alert-sla').exists()).toBe(false);
    });
  });

  it('repassa lote ao cartão', () => {
    const w = mountFull({ lote: true });
    expect(w.findComponent(LeadCard).props('lote')).toBe(true);
  });

  it('repassa o move vindo do cartão para o board', () => {
    const w = mountFull();
    const payload = { id: 10, leadStageId: 2, lead: { id: 10 } };
    w.findComponent(LeadCard).vm.$emit('move', payload);
    expect(w.emitted('move').at(-1)[0]).toEqual(payload);
  });

  it('repassa openDossie e toggleSelect do card para cima', () => {
    const wrapper = mountFull({ selectable: true });
    wrapper.findComponent(LeadCard).vm.$emit('openDossie', { id: 10 });
    wrapper.findComponent(LeadCard).vm.$emit('toggleSelect', { id: 10 });
    expect(wrapper.emitted('openDossie')[0][0]).toEqual({ id: 10 });
    expect(wrapper.emitted('toggleSelect')[0][0]).toEqual({ id: 10 });
  });

  describe('coluna colapsável', () => {
    beforeEach(() => localStorage.clear());
    const recolher = async w => {
      await find(w, 'stage-menu-toggle').trigger('click');
      await find(w, 'stage-collapse-toggle').trigger('click');
    };

    it('recolhe pelo menu ⋯ e esconde a lista de cards', async () => {
      const w = mountFull();
      await recolher(w);
      expect(w.findComponent(Draggable).exists()).toBe(false);
      // contador continua visível na faixa recolhida
      expect(find(w, 'stage-count').text()).toBe('1');
    });

    it('expande de volta ao clicar na faixa de 40', async () => {
      const w = mountFull();
      await recolher(w);
      await find(w, 'stage-expand').trigger('click');
      expect(w.findComponent(Draggable).exists()).toBe(true);
    });

    it('persiste o estado em localStorage por stage id', async () => {
      const w = mountFull();
      await recolher(w);
      expect(
        JSON.parse(localStorage.getItem('ramon_kanban_collapsed'))
      ).toContain(stage.id);
      // um remount da mesma etapa nasce recolhido
      expect(mountFull().findComponent(Draggable).exists()).toBe(false);
    });

    it('faixa recolhida: aria-label "Expandir coluna Proposta, 4 leads" e contagem em text-2', () => {
      localStorage.setItem('ramon_kanban_collapsed', JSON.stringify([7]));
      const w = mountFull({
        stage: { id: 7, name: 'Proposta' },
        leads: quatro,
      });
      const faixa = find(w, 'stage-expand');
      expect(faixa.attributes('aria-label')).toBe(
        'Expandir coluna Proposta, 4 leads'
      );
      expect(find(w, 'stage-count').classes()).toContain('text-n-slate-11');
      expect(faixa.classes()).toContain('w-10');
      expect(faixa.classes()).toContain('hover:bg-n-hover');
    });
  });

  it('a coluna não cria setInterval', () => {
    const spy = vi.spyOn(window, 'setInterval');
    mountColumn();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  describe('arrasto que levanta (D19)', () => {
    it('o Draggable dos cartões recebe as opções de arrasto', () => {
      const w = mountFull();
      expect(w.findComponent(Draggable).vm.$attrs).toMatchObject({
        forceFallback: true,
        dragClass: 'ramon-drag-lift',
        ghostClass: 'ramon-drag-vaga',
        draggable: '.ramon-drag-item',
      });
    });

    it('cada cartão vai dentro do invólucro ramon-drag-item', () => {
      const w = mountFull({ leads: [...leads, { id: 11, name: 'Ana' }] });
      const itens = w.findAll('.ramon-drag-item');
      expect(itens).toHaveLength(2);
      itens.forEach(i =>
        expect(i.find('[data-testid="lead-card-body"]').exists()).toBe(true)
      );
    });

    it('nenhum Draggable usa ramon-drag-ghost', () => {
      const w = mountFull();
      expect(w.html()).not.toContain('ramon-drag-ghost');
      expect(w.findComponent(Draggable).vm.$attrs.ghostClass).not.toBe(
        'ramon-drag-ghost'
      );
    });
  });

  describe('carregando', () => {
    it('bolinha e nome reais, contagem em esqueleto, N cartões-esqueleto pelo índice, sem spinner', () => {
      const w0 = mountFull({ carregando: true, indice: 0, leads: [] });
      expect(w0.text()).toContain('Qualificação');
      expect(find(w0, 'stage-count').exists()).toBe(false);
      expect(find(w0, 'stage-count-skeleton').exists()).toBe(true);
      expect(w0.findAll('[data-testid="card-skeleton"]')).toHaveLength(3);
      expect(w0.find('.animate-spin').exists()).toBe(false);
      const w7 = mountFull({ carregando: true, indice: 7, leads: [] });
      expect(w7.findAll('[data-testid="card-skeleton"]')).toHaveLength(1);
      const fora = mountFull({ carregando: true, indice: 20, leads: [] });
      expect(fora.findAll('[data-testid="card-skeleton"]')).toHaveLength(1);
    });

    it('mantém o + e o ⋯, sem alertas nem total', () => {
      const w = mountFull({ carregando: true, indice: 1, leads: [] }, [
        comEtapas([stage]),
      ]);
      expect(find(w, 'stage-new-lead').exists()).toBe(true);
      expect(find(w, 'stage-menu-toggle').exists()).toBe(true);
      expect(w.find('[data-testid^="column-alert-"]').exists()).toBe(false);
      expect(find(w, 'stage-soma-toggle').exists()).toBe(false);
    });

    it('cartões-esqueleto são aria-hidden, com a barra do P09 (pulso parado com movimento reduzido)', () => {
      const w = mountFull({ carregando: true, indice: 0, leads: [] });
      const cartao = w.find('[data-testid="card-skeleton"]');
      expect(cartao.attributes('aria-hidden')).toBe('true');
      expect(cartao.find('.animate-ramon-pulso').classes()).toContain(
        'motion-reduce:animate-none'
      );
    });

    it('coluna-esqueleto (etapa ainda sem nome): nome em esqueleto, sem + e ⋯', () => {
      const w = mountFull({
        carregando: true,
        indice: 0,
        leads: [],
        stage: { id: 'esqueleto-0' },
      });
      expect(find(w, 'stage-name-skeleton').exists()).toBe(true);
      expect(find(w, 'stage-new-lead').exists()).toBe(false);
      expect(find(w, 'stage-menu-toggle').exists()).toBe(false);
    });

    it('coluna recolhida salva continua recolhida, com a contagem em esqueleto', () => {
      localStorage.setItem('ramon_kanban_collapsed', JSON.stringify([5]));
      const w = mountFull({ carregando: true, indice: 0, leads: [] });
      expect(find(w, 'stage-expand').exists()).toBe(true);
      expect(find(w, 'stage-count').exists()).toBe(false);
      expect(find(w, 'stage-count-skeleton').exists()).toBe(true);
      localStorage.clear();
    });

    it('as larguras das barras variam com (índice + posição) % 3', () => {
      const nome = (indice, k) =>
        mountFull({ carregando: true, indice, leads: [] })
          .findAll('[data-testid="card-skeleton"]')
          [k].findAll('.animate-ramon-pulso')[1]
          .classes();
      expect(nome(0, 0)).toContain('w-[62%]');
      expect(nome(0, 1)).toContain('w-[48%]');
      expect(nome(2, 1)).toContain('w-[62%]');
    });
  });
});
