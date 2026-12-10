import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import { nextTick } from 'vue';
import EtapaNoCabecalho from '../EtapaNoCabecalho.vue';
import WonValueModal from '../../kanban/WonValueModal.vue';
import LostReasonModal from '../../kanban/LostReasonModal.vue';
import { useDescarteDoLead } from '../../../composables/useDescarteDoLead';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k} ${Object.values(p).join(' ')}` : k),
  }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/api/leads', () => ({ default: { createNote: vi.fn() } }));

// Funil de hoje depois do P14, sem as reuniões (que saem no E3).
const ETAPAS = [
  { id: 1, name: 'Novo', label: 'fase-novo', position: 1, color: '#3b82f6' },
  { id: 2, name: 'Qualificação', label: 'fase-qualificacao', position: 2 },
  { id: 3, name: 'Proposta', label: 'fase-negociacao', position: 3 },
  { id: 4, name: 'Assinatura', label: 'fase-assinatura', position: 4 },
  { id: 5, name: 'Última chance', label: 'fase-ultima-chance', position: 5 },
  {
    id: 6,
    name: 'Fechado',
    label: 'fase-fechado',
    position: 6,
    is_won: true,
  },
  {
    id: 7,
    name: 'Documentos',
    label: 'fase-documentos',
    position: 7,
    is_won: true,
  },
  {
    id: 8,
    name: 'Jurídico',
    label: 'fase-juridico',
    position: 8,
    is_won: true,
  },
  { id: 9, name: 'Perdido', label: 'fase-perdido', position: 9, is_lost: true },
];
const LEAD = { id: 5, conversation_id: 42, lead_stage_id: 2 };

const montar = ({
  leads = [{ ...LEAD }],
  etapas = ETAPAS,
  ensure = vi.fn(async () => null),
  props = {},
} = {}) => {
  const update = vi.fn(async () => ({}));
  const getConfig = vi.fn();
  const store = createStore({
    modules: {
      leads: {
        namespaced: true,
        state: () => ({ records: leads }),
        getters: {
          getLeadByConversationId: s => id =>
            s.records.find(l => l.conversation_id === id),
        },
        mutations: {
          add: (s, l) => s.records.push(l),
          stage: (s, v) => {
            s.records[0] = { ...s.records[0], lead_stage_id: v };
          },
          conv: (s, v) => {
            s.records[0] = { id: 6, conversation_id: v, lead_stage_id: 1 };
          },
        },
        actions: { ensureForConversation: ensure, update },
      },
      leadConfig: {
        namespaced: true,
        state: () => ({}),
        getters: {
          getStages: () => etapas,
          getLostReasons: () => [{ id: 1, name: 'Preço' }],
          getLostReasonFormato: () => ({ outro: 'Outro', separador: ' — ' }),
          getEtapaDocumentos: () => true,
        },
        actions: { get: getConfig },
      },
    },
  });
  const w = mount(EtapaNoCabecalho, {
    props: { conversationId: 42, ...props },
    global: {
      plugins: [store],
      mocks: { $t: k => k },
      stubs: { 'router-link': true },
    },
    attachTo: document.body,
  });
  return { w, store, update, ensure, getConfig };
};

const abrir = async w => {
  await w.find('[data-testid="etapa-cabecalho-abrir"]').trigger('click');
  await nextTick();
};
const opcoes = w => w.findAll('[data-testid="etapa-opcao"]').map(i => i.text());
const opcao = (w, nome) =>
  w.findAll('[data-testid="etapa-opcao"]').find(i => i.text().includes(nome));

describe('EtapaNoCabecalho', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
  });

  it('sem lead no store, pede o lead pela store e mostra a etapa quando chega', async () => {
    let store;
    const ensure = vi.fn(async () => {
      await Promise.resolve();
      store.commit('leads/add', { ...LEAD });
      return LEAD;
    });
    const m = montar({ leads: [], ensure });
    store = m.store;
    await flushPromises();
    expect(ensure).toHaveBeenCalledWith(expect.anything(), {
      conversationId: 42,
    });
    expect(m.w.find('[data-testid="etapa-cabecalho"]').text()).toContain(
      'Qualificação'
    );
  });

  it('ensure devolve null (204) ou falha: não renderiza nada', async () => {
    const a = montar({ leads: [], ensure: vi.fn(async () => null) });
    await flushPromises();
    expect(a.w.find('[data-testid="etapa-cabecalho"]').exists()).toBe(false);
    const b = montar({
      leads: [],
      ensure: vi.fn(async () => {
        throw new Error('403');
      }),
    });
    await flushPromises();
    expect(b.w.find('[data-testid="etapa-cabecalho"]').exists()).toBe(false);
  });

  it('conversa descartada do funil no painel ("Não é lead"): não recria o lead nem mostra o seletor', async () => {
    useDescarteDoLead().descartar(4242);
    const ensure = vi.fn(async () => null);
    const { w } = montar({
      leads: [{ id: 9, conversation_id: 4242, lead_stage_id: 2 }],
      ensure,
      props: { conversationId: 4242 },
    });
    await flushPromises();
    expect(w.find('[data-testid="etapa-cabecalho"]').exists()).toBe(false);
    const sem = montar({ leads: [], ensure, props: { conversationId: 4242 } });
    await flushPromises();
    expect(ensure).not.toHaveBeenCalled();
    expect(sem.w.find('[data-testid="etapa-cabecalho"]').exists()).toBe(false);
  });

  it('menu: ↓ da busca vai à 1ª etapa; ↓/↑ andam; End/Home vão às pontas', async () => {
    const { w } = montar();
    await abrir(w);
    const itens = w.findAll('[data-testid="etapa-opcao"]');
    const raiz = w.find('[data-testid="etapa-cabecalho"]');
    await w.find('[data-testid="etapa-busca"]').trigger('keydown', {
      key: 'ArrowDown',
    });
    expect(document.activeElement).toBe(itens[0].element);
    await raiz.trigger('keydown', { key: 'ArrowDown' });
    expect(document.activeElement).toBe(itens[1].element);
    await raiz.trigger('keydown', { key: 'ArrowUp' });
    expect(document.activeElement).toBe(itens[0].element);
    await raiz.trigger('keydown', { key: 'End' });
    expect(document.activeElement).toBe(itens.at(-1).element);
    await raiz.trigger('keydown', { key: 'Home' });
    expect(document.activeElement).toBe(itens[0].element);
  });

  it('com o lead no store não pede de novo', async () => {
    const { ensure } = montar();
    await flushPromises();
    expect(ensure).not.toHaveBeenCalled();
  });

  it('carrega a configuração do funil quando as etapas estão vazias', async () => {
    const { getConfig } = montar({ etapas: [] });
    await flushPromises();
    expect(getConfig).toHaveBeenCalled();
  });

  it('menu: busca, título do funil, abertas e ganhos na ordem, divisor e Perdido por último', async () => {
    const { w } = montar();
    await abrir(w);
    const itens = opcoes(w);
    expect(itens[0]).toContain('Novo');
    expect(itens.at(-1)).toContain('Perdido');
    expect(itens).toHaveLength(9);
    expect(
      w.find('[data-testid="etapa-busca"]').attributes('placeholder')
    ).toBe('RAMON.CABECALHO.ETAPA.BUSCAR');
    expect(w.find('[role="menu"]').text()).toContain(
      'RAMON.CABECALHO.ETAPA.FUNIL'
    );
    expect(w.find('[data-testid="etapa-divisor"]').exists()).toBe(true);
    expect(w.find('[role="menu"]').classes()).toContain('w-[248px]');
  });

  it('"pede valor" em Fechado, Documentos e Jurídico vindo de etapa aberta; "pede motivo" no Perdido', async () => {
    const { w } = montar();
    await abrir(w);
    ['Fechado', 'Documentos', 'Jurídico'].forEach(n =>
      expect(opcao(w, n).text()).toContain('RAMON.CABECALHO.ETAPA.PEDE_VALOR')
    );
    expect(opcao(w, 'Perdido').text()).toContain(
      'RAMON.CABECALHO.ETAPA.PEDE_MOTIVO'
    );
    expect(opcao(w, 'Proposta').text()).not.toContain('PEDE_');
  });

  it('lead já ganho: nenhuma etapa de ganho diz "pede valor" (ganho → ganho não é ganho novo)', async () => {
    const { w } = montar({ leads: [{ ...LEAD, lead_stage_id: 6 }] });
    await abrir(w);
    expect(w.find('[role="menu"]').text()).not.toContain('PEDE_VALOR');
    expect(opcao(w, 'Perdido').text()).toContain('PEDE_MOTIVO');
  });

  it('etapa atual marcada (check, fundo selecionado); as dicas das outras em slate-10', async () => {
    const { w } = montar();
    await abrir(w);
    const atual = opcao(w, 'Qualificação');
    expect(atual.attributes('aria-checked')).toBe('true');
    expect(atual.find('.i-lucide-check').exists()).toBe(true);
    expect(atual.classes()).toContain('bg-n-alpha-2');
    expect(opcao(w, 'Fechado').attributes('aria-checked')).toBe('false');
    expect(opcao(w, 'Fechado').find('.i-lucide-check').exists()).toBe(false);
    expect(
      opcao(w, 'Fechado').find('[data-testid="etapa-dica"]').classes()
    ).toContain('text-n-slate-10');
  });

  it('buscar "doc" deixa só Documentos (sem acento e sem caixa)', async () => {
    const { w } = montar();
    await abrir(w);
    await w.find('[data-testid="etapa-busca"]').setValue('DOC');
    expect(opcoes(w)).toHaveLength(1);
    expect(opcoes(w)[0]).toContain('Documentos');
    await w.find('[data-testid="etapa-busca"]').setValue('juridico');
    expect(opcoes(w)[0]).toContain('Jurídico');
    expect(w.find('[data-testid="etapa-divisor"]').exists()).toBe(false);
    await w.find('[data-testid="etapa-busca"]').setValue('zzz');
    expect(w.text()).toContain('RAMON.CABECALHO.ETAPA.VAZIO');
  });

  it('escolher Fechado abre a janela de valor (WonValueModal) e não grava antes do confirmar', async () => {
    const { w, update } = montar();
    await abrir(w);
    await opcao(w, 'Fechado').trigger('click');
    await flushPromises();
    expect(w.findComponent(WonValueModal).exists()).toBe(true);
    expect(update).not.toHaveBeenCalled();
    expect(w.find('[role="menu"]').exists()).toBe(false);
    await w.findComponent(WonValueModal).vm.$emit('confirmValue', {
      value: 1500,
    });
    await flushPromises();
    expect(update.mock.calls[0][1]).toEqual({
      id: 5,
      lead_stage_id: 6,
      value: 1500,
    });
    expect(w.findComponent(WonValueModal).exists()).toBe(false);
  });

  it('escolher Perdido abre o LostReasonModal; confirmar grava lead_stage_id + lost_reason', async () => {
    const { w, update } = montar();
    await abrir(w);
    await opcao(w, 'Perdido').trigger('click');
    await flushPromises();
    const modal = w.findComponent(LostReasonModal);
    expect(modal.exists()).toBe(true);
    expect(update).not.toHaveBeenCalled();
    await modal.vm.$emit('confirmMove', { lostReason: 'Preço' });
    await flushPromises();
    expect(update.mock.calls[0][1]).toEqual({
      id: 5,
      lead_stage_id: 9,
      lost_reason: 'Preço',
    });
  });

  it('escolher uma etapa comum grava direto; a atual só fecha o menu', async () => {
    const { w, update } = montar();
    await abrir(w);
    await opcao(w, 'Qualificação').trigger('click');
    await flushPromises();
    expect(update).not.toHaveBeenCalled();
    expect(w.find('[role="menu"]').exists()).toBe(false);
    await abrir(w);
    await opcao(w, 'Proposta').trigger('click');
    await flushPromises();
    expect(update.mock.calls[0][1]).toEqual({ id: 5, lead_stage_id: 3 });
  });

  it('Esc e clique fora fecham o menu', async () => {
    const { w } = montar();
    await abrir(w);
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    await nextTick();
    expect(w.find('[role="menu"]').exists()).toBe(false);
    await abrir(w);
    // o onClickOutside ignora cliques no mesmo tick do anterior (o do botão)
    await new Promise(r => {
      setTimeout(r, 5);
    });
    document.body.dispatchEvent(
      new MouseEvent('pointerdown', { bubbles: true })
    );
    document.body.click();
    await nextTick();
    expect(w.find('[role="menu"]').exists()).toBe(false);
  });

  it('"›" em Assinatura abre a janela de valor; tooltip "Avançar para Fechado"', async () => {
    const { w } = montar({ leads: [{ ...LEAD, lead_stage_id: 4 }] });
    const seta = w.find('[data-testid="etapa-avancar"]');
    expect(seta.attributes('title')).toContain('Fechado');
    await seta.trigger('click');
    await flushPromises();
    expect(w.findComponent(WonValueModal).exists()).toBe(true);
  });

  it('"›" em Qualificação grava a próxima etapa direto (leads/update)', async () => {
    const { w, update } = montar();
    await w.find('[data-testid="etapa-avancar"]').trigger('click');
    await flushPromises();
    expect(update.mock.calls[0][1]).toEqual({ id: 5, lead_stage_id: 3 });
    expect(w.findComponent(WonValueModal).exists()).toBe(false);
  });

  it('em Jurídico o "›" fica desabilitado (aria-disabled) com "é a última etapa"; em Perdido ele some', async () => {
    const a = montar({ leads: [{ ...LEAD, lead_stage_id: 8 }] });
    const seta = a.w.find('[data-testid="etapa-avancar"]');
    expect(seta.attributes('aria-disabled')).toBe('true');
    expect(seta.attributes('title')).toContain('ULTIMA');
    expect(seta.attributes('title')).toContain('Jurídico');
    await seta.trigger('click');
    await flushPromises();
    expect(a.update).not.toHaveBeenCalled();
    expect(a.w.findComponent(WonValueModal).exists()).toBe(false);
    const b = montar({ leads: [{ ...LEAD, lead_stage_id: 9 }] });
    expect(b.w.find('[data-testid="etapa-avancar"]').exists()).toBe(false);
  });

  it('compacta: sem chevron e sem "›", container encolhe com mín. 96', () => {
    const { w } = montar({ props: { compacta: true } });
    expect(w.find('[data-testid="etapa-avancar"]').exists()).toBe(false);
    expect(w.find('.i-lucide-chevron-down').exists()).toBe(false);
    const raiz = w.find('[data-testid="etapa-cabecalho"]');
    expect(raiz.classes()).toEqual(
      expect.arrayContaining(['shrink', 'min-w-24'])
    );
    expect(raiz.classes()).not.toContain('shrink-0');
    expect(w.find('[data-testid="etapa-cabecalho-abrir"]').classes()).toContain(
      'truncate'
    );
  });

  it('não compacta: com chevron, container sem encolher', () => {
    const { w } = montar();
    expect(w.find('.i-lucide-chevron-down').exists()).toBe(true);
    expect(w.find('[data-testid="etapa-cabecalho"]').classes()).toContain(
      'shrink-0'
    );
  });

  it('etapa mudou (IA, automação ou pessoa): flash de 360 ms; trocar de conversa não pisca', async () => {
    vi.useFakeTimers();
    const { w, store } = montar();
    await nextTick();
    expect(w.find('.ramon-flash').exists()).toBe(false);
    store.commit('leads/stage', 3);
    await nextTick();
    expect(w.find('.ramon-flash').exists()).toBe(true);
    vi.advanceTimersByTime(360);
    await nextTick();
    expect(w.find('.ramon-flash').exists()).toBe(false);
    // outra conversa (outro lead, outra etapa) não pisca
    store.commit('leads/conv', 77);
    await w.setProps({ conversationId: 77 });
    await nextTick();
    expect(w.find('.ramon-flash').exists()).toBe(false);
  });
});
