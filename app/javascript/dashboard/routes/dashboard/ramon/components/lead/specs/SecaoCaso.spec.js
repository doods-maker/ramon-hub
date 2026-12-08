import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import SecaoCaso from '../SecaoCaso.vue';
import { CHIP_20 } from '../../../helpers/ui';
import { useAlert } from 'dashboard/composables';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));

const lead = {
  id: 7,
  contact_id: 9,
  thesis_id: 1,
  dcb_em: '2025-03-14',
  channel: 'meta_ads',
  source: 'Anúncio auxílio-acidente',
};
const CONTA = [
  { title: 'acompanhar', color: '#F59E0B' },
  { title: 'urgente', color: '#E5484D' },
  { title: 'fase-novo', color: '#2563EB' },
  { title: 'tese-x', color: '#10B981' },
  { title: 'tese-b31', color: '#10B981' },
];

const update = vi.fn();
const show = vi.fn();
const leadsUpdate = vi.fn();
let portao = null; // promessa que segura a gravação das etiquetas

const montar = ({
  inConversation = true,
  lead: l = lead,
  labels = [],
  contato = { id: 9, created_at: 1764946800 },
} = {}) => {
  // o módulo de etiquetas é de verdade: o que o update grava volta no getter
  const store = createStore({
    getters: {
      getSelectedChat: () => ({ id: 42 }),
      'labels/getLabels': () => CONTA,
      'theses/getTheses': () => [
        { id: 1, name: 'Auxílio-acidente', active: true },
      ],
      'leadConfig/getChannels': () => [{ key: 'meta_ads', label: 'Meta Ads' }],
      'contacts/getContact': () => () => contato,
    },
    modules: {
      leads: { namespaced: true, actions: { update: leadsUpdate } },
      contacts: { namespaced: true, actions: { show } },
      conversationLabels: {
        namespaced: true,
        state: { labels },
        getters: { getConversationLabels: s => () => s.labels },
        mutations: {
          set: (s, v) => {
            s.labels = v;
          },
        },
        actions: {
          update: async ({ commit }, payload) => {
            update(payload);
            if (portao) await portao;
            commit('set', payload.labels);
          },
        },
      },
    },
  });
  return mount(SecaoCaso, {
    props: { lead: l, inConversation },
    attachTo: document.body,
    global: { plugins: [store], stubs: { transition: true } },
  });
};

const ids = w =>
  w.findAll('[data-testid^="lead-row-"]').map(r => r.attributes('data-testid'));
const valor = (w, c) =>
  w.find(`[data-testid="lead-row-${c}"] [data-testid="linha-dado-valor"]`);
const abrir = w =>
  w.find('[data-testid="lead-row-etiquetas"]').trigger('keydown', {
    key: 'Enter',
  });

describe('SecaoCaso', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    portao = null;
  });

  it('Tese, DCB, Origem, Etiquetas e Contato desde, nessa ordem (conversa)', () => {
    expect(ids(montar())).toEqual([
      'lead-row-tese',
      'lead-row-dcb',
      'lead-row-origem',
      'lead-row-etiquetas',
      'lead-row-contato-desde',
    ]);
  });

  it('na gaveta: sem Etiquetas', () => {
    expect(ids(montar({ inConversation: false }))).not.toContain(
      'lead-row-etiquetas'
    );
  });

  it('DCB em mono; sem DCB mostra "Sem DCB" cinza', () => {
    expect(montar().find('[data-testid="field-dcb-em"]').classes()).toContain(
      'font-mono'
    );
    const v = valor(montar({ lead: { ...lead, dcb_em: null } }), 'dcb');
    expect(v.text()).toContain('RAMON.LEAD_PANEL.VAZIO.DCB');
  });

  it('Origem = rótulo do canal · source; tudo vazio = "Sem origem"', () => {
    expect(valor(montar(), 'origem').text()).toContain(
      'Meta Ads · Anúncio auxílio-acidente'
    );
    expect(
      valor(
        montar({ lead: { ...lead, channel: null, source: null } }),
        'origem'
      ).text()
    ).toContain('RAMON.LEAD_PANEL.VAZIO.ORIGEM');
  });

  it('valor longo da Origem trunca na própria coluna', () => {
    const w = montar({ lead: { ...lead, source: 'x'.repeat(60) } });
    expect(w.find('[data-testid="lead-origem-texto"]').classes()).toEqual(
      expect.arrayContaining(['min-w-0', 'truncate'])
    );
  });

  it('Etiquetas: só as da conversa sem fase-*/tese-*, em chips CHIP_20 com --stage; a linha é alta', () => {
    const w = montar({ labels: ['fase-novo', 'acompanhar', 'tese-b31'] });
    const chips = w.findAll('[data-testid="lead-chip-etiqueta"]');
    expect(chips.map(c => c.text())).toEqual(['acompanhar']);
    expect(chips[0].attributes('style')).toContain('--stage: #F59E0B');
    expect(chips[0].classes()).toEqual(
      expect.arrayContaining(CHIP_20.split(' '))
    );
    expect(w.find('[data-testid="lead-row-etiquetas"]').classes()).toContain(
      'h-auto'
    );
  });

  it('sem etiquetas visíveis: "Nenhuma" cinza e o "+" continua', () => {
    const w = montar({ labels: ['fase-novo'] });
    expect(valor(w, 'etiquetas').text()).toContain(
      'RAMON.LEAD_PANEL.VAZIO.ETIQUETAS'
    );
    expect(w.find('[data-testid="lead-etiqueta-mais"]').exists()).toBe(true);
  });

  it('cinco etiquetas quebram linha sem empurrar a coluna', () => {
    const v = valor(
      montar({ labels: ['a1', 'a2', 'a3', 'a4', 'a5'] }),
      'etiquetas'
    );
    expect(v.classes()).toEqual(
      expect.arrayContaining(['flex-wrap', 'whitespace-normal'])
    );
  });

  it('popover lista só etiquetas visíveis (sem fase-*/tese-*)', async () => {
    const w = montar({ labels: [] });
    await abrir(w);
    expect(w.find('[data-testid="lead-opcao-etiqueta-urgente"]').exists()).toBe(
      true
    );
    expect(
      w.find('[data-testid="lead-opcao-etiqueta-fase-novo"]').exists()
    ).toBe(false);
  });

  it('Etiquetas por popover: marcar adiciona e desmarcar remove; fica aberto', async () => {
    const w = montar({ labels: ['acompanhar'] });
    await abrir(w);
    await w
      .find('[data-testid="lead-opcao-etiqueta-urgente"]')
      .trigger('click');
    expect(update).toHaveBeenLastCalledWith(
      expect.objectContaining({ labels: ['acompanhar', 'urgente'] })
    );
    await w
      .find('[data-testid="lead-opcao-etiqueta-acompanhar"]')
      .trigger('click');
    expect(update).toHaveBeenLastCalledWith(
      expect.objectContaining({ labels: ['urgente'] })
    );
    expect(
      w.find('[data-testid="lead-row-etiquetas"]').attributes('aria-expanded')
    ).toBe('true');
  });

  // A11 (obrigatório): gravar a partir da lista visível apagaria fase-* e tese-*,
  // que movem o funil e as automações.
  it('A11: marcar/desmarcar a visível preserva fase-novo e tese-x', async () => {
    const w = montar({ labels: ['fase-novo', 'tese-x', 'acompanhar'] });
    await abrir(w);
    await w
      .find('[data-testid="lead-opcao-etiqueta-urgente"]')
      .trigger('click');
    const gravadas = update.mock.calls.at(-1)[0].labels;
    expect(gravadas).toEqual(
      expect.arrayContaining(['fase-novo', 'tese-x', 'acompanhar', 'urgente'])
    );
    expect(gravadas).toHaveLength(4);
    await w
      .find('[data-testid="lead-opcao-etiqueta-acompanhar"]')
      .trigger('click');
    const depois = update.mock.calls.at(-1)[0].labels;
    expect([...depois].sort()).toEqual(['fase-novo', 'tese-x', 'urgente']);
  });

  it('dois cliques rápidos: uma gravação só até a primeira voltar', async () => {
    let solta;
    portao = new Promise(r => {
      solta = r;
    });
    const w = montar({ labels: ['fase-novo'] });
    await abrir(w);
    const urgente = w.find('[data-testid="lead-opcao-etiqueta-urgente"]');
    await urgente.trigger('click');
    await urgente.trigger('click');
    expect(update).toHaveBeenCalledTimes(1);
    solta();
    await flushPromises();
    await w
      .find('[data-testid="lead-opcao-etiqueta-acompanhar"]')
      .trigger('click');
    expect(update).toHaveBeenCalledTimes(2);
    expect([...update.mock.calls[1][0].labels].sort()).toEqual([
      'acompanhar',
      'fase-novo',
      'urgente',
    ]);
  });

  it('"+" fora da ordem de tab e lista do popover rola', async () => {
    const w = montar();
    expect(
      w.find('[data-testid="lead-etiqueta-mais"]').attributes('tabindex')
    ).toBe('-1');
    await abrir(w);
    const item = w.find('[data-testid="lead-opcao-etiqueta-urgente"]');
    expect(item.element.parentElement.className).toContain('max-h-72');
    expect(item.element.parentElement.className).toContain('overflow-y-auto');
  });

  // O valor da linha tem overflow-hidden (trunca) e cortaria o anel externo do controle: o anel mora na linha.
  it.each(['tese', 'dcb', 'origem'])(
    'linha %s: anel de foco na própria linha, nenhum anel dentro do valor',
    campo => {
      const w = montar({ lead: { ...lead, dcb_em: null } });
      const linha = w.find(`[data-testid="lead-row-${campo}"]`);
      expect(linha.classes()).toContain('has-[:focus-visible]:ring-[1.5px]');
      const valorDaLinha = linha.find('[data-testid="linha-dado-valor"]');
      expect(valorDaLinha.html()).not.toMatch(/focus-visible:(ring|shadow)/);
      expect(valorDaLinha.html()).not.toContain('has-[:focus-visible]');
    }
  );

  it('"+" abre o mesmo popover', async () => {
    const w = montar();
    await w.find('[data-testid="lead-etiqueta-mais"]').trigger('click');
    expect(
      w.find('[data-testid="lead-row-etiquetas"]').attributes('aria-expanded')
    ).toBe('true');
  });

  it('Contato desde = created_at do contato em data curta; sem contato no store, pede contacts/show', () => {
    expect(valor(montar(), 'contato-desde').text()).toBe('05 dez 2025');
    montar({ contato: null });
    expect(show).toHaveBeenCalledWith(expect.anything(), { id: 9 });
  });

  it('tese, DCB e canal gravam por leads/update; erro avisa', async () => {
    leadsUpdate.mockRejectedValueOnce(new Error('x'));
    const w = montar();
    await w.find('[data-testid="field-dcb-em"]').setValue('2025-04-01');
    await w.find('[data-testid="field-thesis"]').setValue('');
    expect(leadsUpdate).toHaveBeenCalledWith(expect.anything(), {
      id: 7,
      dcb_em: '2025-04-01',
    });
    expect(leadsUpdate).toHaveBeenCalledWith(expect.anything(), {
      id: 7,
      thesis_id: null,
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(useAlert).toHaveBeenCalledWith('RAMON.FUNIL.SAVE_ERROR');
  });
});
