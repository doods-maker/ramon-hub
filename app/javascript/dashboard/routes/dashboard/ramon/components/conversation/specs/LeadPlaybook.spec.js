import { shallowMount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import LeadPlaybook from '../LeadPlaybook.vue';

vi.mock('shared/helpers/mitt', () => ({ emitter: { emit: vi.fn() } }));

const thesisWithItems = {
  id: 1,
  name: 'Auxílio-acidente',
  active: true,
  position: 0,
  items: [
    { id: 1, section: 'abertura', title: 'Abrir', content: 'Bom dia…' },
    {
      id: 2,
      section: 'qualificacao',
      title: 'Perguntar sobre o acidente',
      content: 'Me conta como aconteceu o acidente.',
    },
    {
      id: 3,
      section: 'objecao',
      title: null,
      content: 'Entendo a preocupação, mas…',
    },
    {
      id: 4,
      section: 'documento',
      title: 'CAT',
      content: 'Precisamos da CAT.',
    },
  ],
};

const thesisWithoutItems = {
  id: 2,
  name: 'BPC/LOAS',
  active: true,
  position: 1,
};

const build = (theses, showSpy = vi.fn(), stages = []) =>
  createStore({
    modules: {
      theses: {
        namespaced: true,
        getters: { getTheses: () => theses },
        actions: { show: showSpy },
      },
      leadConfig: {
        namespaced: true,
        getters: { getStages: () => stages },
      },
    },
  });

const mountPlaybook = (
  lead,
  theses = [thesisWithItems],
  showSpy = vi.fn(),
  stages = [],
  inConversation = false
) =>
  shallowMount(LeadPlaybook, {
    props: { lead, inConversation },
    global: {
      plugins: [build(theses, showSpy, stages)],
      mocks: { $t: k => k },
      stubs: { Button: false },
    },
  });

describe('LeadPlaybook.vue', () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue() },
    });
  });

  it('shows the empty state when the lead has no thesis', () => {
    const wrapper = mountPlaybook({ id: 1, thesis_id: null });
    expect(wrapper.find('[data-testid="playbook-empty"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="playbook-section"]').exists()).toBe(
      false
    );
  });

  it('mostra abertura, qualificação, objeção e documento agrupados (sem colheita)', () => {
    const wrapper = mountPlaybook({ id: 1, thesis_id: 1 });
    const sections = wrapper.findAll('[data-testid="playbook-section"]');
    expect(sections).toHaveLength(4);
    expect(sections[0].text()).toContain('RAMON.PLAYBOOK.SECTIONS.ABERTURA');

    const items = wrapper.findAll('[data-testid="playbook-item"]');
    expect(items).toHaveLength(4);
    expect(wrapper.text()).toContain('Bom dia');
    expect(wrapper.text()).toContain('Perguntar sobre o acidente');
    expect(wrapper.text()).toContain('Precisamos da CAT.');
  });

  it('etapa antiga de reunião: sem destaque nem selo "nesta etapa"', () => {
    const thesis = {
      ...thesisWithItems,
      items: [
        ...thesisWithItems.items,
        { id: 5, section: 'roteiro', title: 'Passo 1', content: 'Resumo' },
        { id: 6, section: 'colheita', title: 'CPF', content: 'Colher CPF' },
      ],
    };
    const wrapper = mountPlaybook(
      { id: 1, thesis_id: 1, lead_stage_id: 3 },
      [thesis],
      vi.fn(),
      [{ id: 3, name: 'Reunião marcada', label: 'fase-reuniao-agendada' }]
    );
    expect(wrapper.find('[data-testid="playbook-stage-badge"]').exists()).toBe(
      false
    );
    expect(wrapper.text()).not.toContain('Colher CPF');
  });

  it('fetches the thesis items when the selected thesis has none loaded yet', async () => {
    const show = vi.fn().mockResolvedValue(thesisWithItems);
    mountPlaybook({ id: 1, thesis_id: 2 }, [thesisWithoutItems], show);
    await flushPromises();
    expect(show).toHaveBeenCalledWith(expect.anything(), 2);
  });

  it('copies an item content to the clipboard and shows feedback', async () => {
    const wrapper = mountPlaybook({ id: 1, thesis_id: 1 });
    const button = wrapper.findAll('[data-testid="playbook-copy"]')[0];
    await button.trigger('click');
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('Bom dia…');
    await flushPromises();
    expect(button.text()).toBe('RAMON.PLAYBOOK.COPIED');
  });
  it('destaca a seção da etapa pelo label, mesmo com a etapa renomeada', () => {
    const wrapper = mountPlaybook(
      { id: 1, thesis_id: 1, lead_stage_id: 9 },
      [thesisWithItems],
      vi.fn(),
      [{ id: 9, name: 'Proposta na mesa', label: 'fase-negociacao' }]
    );
    const first = wrapper.findAll('[data-testid="playbook-section"]')[0];
    expect(first.text()).toContain('RAMON.PLAYBOOK.SECTIONS.OBJECAO');
    expect(first.find('[data-testid="playbook-stage-badge"]').exists()).toBe(
      true
    );
  });
  it('na etapa Documentos, a seção de documentos vem primeiro com o selo', () => {
    const wrapper = mountPlaybook(
      { id: 1, thesis_id: 1, lead_stage_id: 12 },
      [thesisWithItems],
      vi.fn(),
      [{ id: 12, name: 'Documentos', label: 'fase-documentos' }]
    );
    const first = wrapper.findAll('[data-testid="playbook-section"]')[0];
    expect(first.text()).toContain('RAMON.PLAYBOOK.SECTIONS.DOCUMENTO');
    expect(first.find('[data-testid="playbook-stage-badge"]').exists()).toBe(
      true
    );
  });
  it('copia o roteiro com {{nome}} já trocado pelo primeiro nome do lead', async () => {
    const thesis = {
      ...thesisWithItems,
      items: [
        {
          id: 7,
          section: 'qualificacao',
          title: 'Abrir',
          content: 'Olá {{nome}}, tudo bem?',
        },
      ],
    };
    const wrapper = mountPlaybook(
      { id: 1, thesis_id: 1, contact_name: 'Maria Souza' },
      [thesis]
    );
    await wrapper.find('[data-testid="playbook-copy"]').trigger('click');
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      'Olá Maria, tudo bem?'
    );
  });

  describe('Usar no editor (CV-08)', () => {
    const comNome = {
      ...thesisWithItems,
      items: [
        {
          id: 7,
          section: 'qualificacao',
          title: 'Abrir',
          content: 'Olá {{nome}}, tudo bem?',
        },
      ],
    };
    const lead = { id: 1, thesis_id: 1, contact_name: 'Maria Souza' };
    beforeEach(() => emitter.emit.mockClear());

    it('a tela mostra o texto já com o primeiro nome, sem {{nome}}', () => {
      const item = mountPlaybook(lead, [comNome]).find(
        '[data-testid="playbook-item"]'
      );
      expect(item.text()).toContain('Olá Maria, tudo bem?');
      expect(item.text()).not.toContain('{{nome}}');
    });

    it('na conversa: "Usar no editor" põe o texto preenchido no editor, sem enviar', async () => {
      const w = mountPlaybook(lead, [comNome], vi.fn(), [], true);
      await w.find('[data-testid="playbook-usar-editor"]').trigger('click');
      expect(emitter.emit).toHaveBeenCalledWith(
        BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR,
        'Olá Maria, tudo bem?'
      );
      expect(w.find('[data-testid="playbook-copy"]').exists()).toBe(true);
    });

    it('fora da conversa (gaveta do Funil): só Copiar', () => {
      const w = mountPlaybook(lead, [comNome]);
      expect(w.find('[data-testid="playbook-usar-editor"]').exists()).toBe(
        false
      );
    });
  });
});
