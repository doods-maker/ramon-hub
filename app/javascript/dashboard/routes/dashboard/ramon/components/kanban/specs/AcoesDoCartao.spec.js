import { withFullI18n } from 'test-i18n';
import { mount, flushPromises } from '@vue/test-utils';
import en from 'dashboard/i18n/locale/en/ramon.json';
import AcoesDoCartao from '../AcoesDoCartao.vue';
import { FOCO_ANEL } from '../../../helpers/ui';

withFullI18n();

// o setup global já instala o i18n com as mensagens reais (en)
const T = k => k.split('.').reduce((o, p) => o[p], en);
const K = 'RAMON.KANBAN.CARD_ACOES.';
const etapas = Array.from({ length: 9 }, (_, i) => ({
  id: i + 1,
  name: `Etapa ${i + 1}`,
  position: i + 1,
  is_won: i === 6,
  is_lost: i === 8,
}));
const agentes = [
  { id: 10, name: 'Gabriela Souza' },
  { id: 11, name: 'Thais Lima' },
];
const lead = {
  id: 5,
  name: 'Rosana Pereira',
  lead_stage_id: 2,
  conversation_id: 77,
  contact_phone: '+5548999990000',
  sdr_id: 11,
  closer_id: 10,
};

let wrappers = [];
const montar = (props = {}) => {
  const w = mount(AcoesDoCartao, {
    attachTo: document.body,
    props: {
      lead,
      stages: etapas,
      agents: agentes,
      podeAtribuir: true,
      slaEstourado: false,
      ...props,
    },
    global: {
      stubs: { teleport: true },
    },
  });
  wrappers.push(w);
  return w;
};
afterEach(() => {
  wrappers.forEach(w => w.unmount());
  wrappers = [];
});

const por = (w, id) => w.find(`[data-testid="${id}"]`);
const abrir = async (w, id) => {
  await por(w, id).trigger('click');
  await flushPromises();
};

describe('AcoesDoCartao', () => {
  it('mostra os 4 botões na ordem, com title e aria-label, e a toolbar com o nome do lead', () => {
    const w = montar();
    const barra = por(w, 'card-actions');
    expect(barra.attributes('role')).toBe('toolbar');
    expect(barra.attributes('aria-label')).toBe('Actions for Rosana Pereira');
    const botoes = barra.findAll('button');
    expect(botoes.map(b => b.attributes('data-testid'))).toEqual([
      'card-action-conversation',
      'card-action-move',
      'card-action-assign',
      'card-action-more',
    ]);
    expect(botoes[0].attributes('title')).toBe(
      T('RAMON.FUNIL.OPEN_CONVERSATION')
    );
    expect(botoes[0].attributes('aria-label')).toBe(
      T('RAMON.FUNIL.OPEN_CONVERSATION')
    );
    expect(botoes[1].attributes('title')).toBe(T(`${K}MOVER`));
    expect(botoes[1].attributes('aria-label')).toBe(T(`${K}MOVER`));
    expect(botoes[1].attributes('aria-haspopup')).toBe('menu');
    expect(botoes[3].attributes('title')).toBe(T(`${K}MAIS`));
  });

  it('os 4 botões têm o anel do kit no foco por teclado (a barra só aparece no foco)', () => {
    const botoes = por(montar(), 'card-actions').findAll('button');
    botoes.forEach(b =>
      expect(b.classes()).toEqual(expect.arrayContaining(FOCO_ANEL.split(' ')))
    );
  });

  it('Abrir conversa emite openConversation com o conversation_id', async () => {
    const w = montar();
    await por(w, 'card-action-conversation').trigger('click');
    expect(w.emitted().openConversation).toEqual([[77]]);
  });

  it('sem conversation_id, Abrir conversa fica desabilitado no lugar com a dica e não emite', async () => {
    const w = montar({ lead: { ...lead, conversation_id: null } });
    const b = por(w, 'card-action-conversation');
    expect(b.attributes('aria-disabled')).toBe('true');
    expect(b.attributes('title')).toBe(T(`${K}SEM_CONVERSA`));
    expect(w.findAll('[data-testid="card-actions"] button')).toHaveLength(4);
    await b.trigger('click');
    expect(w.emitted().openConversation).toBeUndefined();
  });

  it('Mover etapa abre o move-menu, marca aria-expanded e emite menuChange(true)', async () => {
    const w = montar();
    await abrir(w, 'card-action-move');
    expect(por(w, 'move-menu').exists()).toBe(true);
    expect(por(w, 'card-action-move').attributes('aria-expanded')).toBe('true');
    expect(w.emitted().menuChange).toEqual([[true]]);
  });

  it('escolher uma etapa emite move { id, leadStageId, lead } e fecha o menu (menuChange(false))', async () => {
    const w = montar();
    await abrir(w, 'card-action-move');
    await w
      .find('[data-testid="move-option"][data-stage-id="4"]')
      .trigger('click');
    expect(w.emitted().move).toEqual([[{ id: 5, leadStageId: 4, lead }]]);
    expect(por(w, 'move-menu').exists()).toBe(false);
    expect(w.emitted().menuChange).toEqual([[true], [false]]);
  });

  it('escolher a etapa atual não emite move', async () => {
    const w = montar();
    await abrir(w, 'card-action-move');
    await w
      .find('[data-testid="move-option"][data-stage-id="2"]')
      .trigger('click');
    expect(w.emitted().move).toBeUndefined();
  });

  it('Atribuir sem permissão fica desabilitado com "Só o gestor troca SDR e Closer" e não abre menu', async () => {
    const w = montar({ podeAtribuir: false });
    const b = por(w, 'card-action-assign');
    expect(b.attributes('aria-disabled')).toBe('true');
    expect(b.attributes('title')).toBe(T(`${K}SO_GESTOR`));
    await b.trigger('click');
    expect(por(w, 'assign-menu').exists()).toBe(false);
    expect(w.emitted().menuChange).toBeUndefined();
  });

  it('a lista do Atribuir não rola na horizontal (o divisor com -mx-1 passava 4 px)', async () => {
    const w = montar();
    await abrir(w, 'card-action-assign');
    expect(por(w, 'assign-menu').classes()).toEqual(
      expect.arrayContaining(['overflow-y-auto', 'overflow-x-hidden'])
    );
  });

  it('Atribuir com permissão tem duas seções (SDR e Closer), cada uma com todos os agentes e a pessoa atual marcada', async () => {
    const w = montar();
    await abrir(w, 'card-action-assign');
    expect(por(w, 'assign-menu').text()).toContain(T(`${K}ATRIBUIR_SDR`));
    expect(por(w, 'assign-menu').text()).toContain(T(`${K}ATRIBUIR_CLOSER`));
    const sdr = w.findAll('[data-testid="assign-option-sdr"]');
    const closer = w.findAll('[data-testid="assign-option-closer"]');
    expect(sdr).toHaveLength(2);
    expect(closer).toHaveLength(2);
    expect(sdr.map(o => o.attributes('aria-checked'))).toEqual([
      'false',
      'true',
    ]);
    expect(closer.map(o => o.attributes('aria-checked'))).toEqual([
      'true',
      'false',
    ]);
    expect(sdr[1].find('.i-lucide-check').attributes('aria-hidden')).toBe(
      'true'
    );
  });

  it('escolher na seção SDR emite assign { campo: sdr, agentId } e fecha', async () => {
    const w = montar();
    await abrir(w, 'card-action-assign');
    await w.findAll('[data-testid="assign-option-sdr"]')[0].trigger('click');
    expect(w.emitted().assign).toEqual([[{ campo: 'sdr', agentId: 10 }]]);
    expect(por(w, 'assign-menu').exists()).toBe(false);
  });

  it('escolher na seção Closer emite assign { campo: closer, agentId }', async () => {
    const w = montar();
    await abrir(w, 'card-action-assign');
    await w.findAll('[data-testid="assign-option-closer"]')[1].trigger('click');
    expect(w.emitted().assign).toEqual([[{ campo: 'closer', agentId: 11 }]]);
  });

  it('escolher quem já está atribuído (em cada seção) não emite', async () => {
    const w = montar();
    await abrir(w, 'card-action-assign');
    await w.findAll('[data-testid="assign-option-sdr"]')[1].trigger('click');
    await abrir(w, 'card-action-assign');
    await w.findAll('[data-testid="assign-option-closer"]')[0].trigger('click');
    expect(w.emitted().assign).toBeUndefined();
  });

  it('⋯ sem SLA estourado não tem "Responder agora"; com SLA estourado e conversa, tem e emite openConversation', async () => {
    const sem = montar();
    await abrir(sem, 'card-action-more');
    expect(por(sem, 'sla-respond-now').exists()).toBe(false);
    const com = montar({ slaEstourado: true });
    await abrir(com, 'card-action-more');
    await por(com, 'sla-respond-now').trigger('click');
    expect(com.emitted().openConversation).toEqual([[77]]);
  });

  it('⋯ Dossiê 30s emite openDossie; Copiar telefone emite copyPhone; sem telefone, desabilitado', async () => {
    const w = montar();
    await abrir(w, 'card-action-more');
    await por(w, 'open-dossie').trigger('click');
    expect(w.emitted().openDossie).toEqual([[lead]]);
    await abrir(w, 'card-action-more');
    await por(w, 'card-more-copy-phone').trigger('click');
    expect(w.emitted().copyPhone).toHaveLength(1);

    const sem = montar({ lead: { ...lead, contact_phone: null } });
    await abrir(sem, 'card-action-more');
    const c = por(sem, 'card-more-copy-phone');
    expect(c.attributes('aria-disabled')).toBe('true');
    // o motivo escrito no item, não só no title (o teclado não lê o title)
    const motivo = c.find('[data-testid="card-more-copy-phone-motivo"]');
    expect(motivo.text()).toBe(T(`${K}SEM_TELEFONE`));
    expect(c.attributes('aria-describedby')).toBe(motivo.attributes('id'));
    await c.trigger('click');
    expect(sem.emitted().copyPhone).toBeUndefined();
  });

  it('⋯ Agendar follow-up chama abrirEm do TaskBellMenu e repassa schedule', async () => {
    const w = montar();
    await abrir(w, 'card-action-more');
    await por(w, 'card-more-follow-up').trigger('click');
    await flushPromises();
    expect(por(w, 'task-bell-menu').exists()).toBe(true);
    // o ⋯ saiu, mas a barra continua à vista enquanto o sino estiver aberto
    expect(por(w, 'more-menu').exists()).toBe(false);
    expect(w.emitted().menuChange).toEqual([[true]]);
    await por(w, 'task-bell-tomorrow').trigger('click');
    expect(w.emitted().schedule).toHaveLength(1);
    expect(w.emitted().schedule[0][0]).toHaveProperty('dueAt');
    expect(w.emitted().menuChange).toEqual([[true], [false]]);
  });

  it('um menu por vez: abrir Atribuir fecha Mover', async () => {
    const w = montar();
    await abrir(w, 'card-action-move');
    await abrir(w, 'card-action-assign');
    expect(por(w, 'move-menu').exists()).toBe(false);
    expect(por(w, 'assign-menu').exists()).toBe(true);
    expect(por(w, 'card-action-move').attributes('aria-expanded')).not.toBe(
      'true'
    );
  });

  it('Esc fecha o menu e devolve o foco ao botão que o abriu', async () => {
    const w = montar();
    await abrir(w, 'card-action-assign');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(por(w, 'assign-menu').exists()).toBe(false);
    expect(document.activeElement).toBe(por(w, 'card-action-assign').element);
    expect(w.emitted().menuChange).toEqual([[true], [false]]);
  });

  it('rolar dentro do menu não fecha; rolar fora fecha', async () => {
    const w = montar();
    await abrir(w, 'card-action-assign');
    por(w, 'assign-menu').element.dispatchEvent(new Event('scroll'));
    await flushPromises();
    expect(por(w, 'assign-menu').exists()).toBe(true);
    document.body.dispatchEvent(new Event('scroll'));
    await flushPromises();
    expect(por(w, 'assign-menu').exists()).toBe(false);
  });

  const posicionar = (w, rect) => {
    vi.spyOn(
      por(w, 'card-actions').element,
      'getBoundingClientRect'
    ).mockReturnValue(rect);
  };

  it('menu abre 4 px abaixo da barra, alinhado à direita dela', async () => {
    window.innerHeight = 900;
    const w = montar();
    posicionar(w, { top: 100, bottom: 132, right: 1200 });
    await abrir(w, 'card-action-move');
    const caixa = por(w, 'card-menu').element;
    expect(caixa.style.top).toBe('136px');
    expect(caixa.style.left).toBe('976px');
  });

  it('menu vira para cima quando não cabe abaixo da barra', async () => {
    window.innerHeight = 768;
    const w = montar();
    posicionar(w, { top: 700, bottom: 732, right: 1200 });
    await abrir(w, 'card-action-move');
    const caixa = por(w, 'card-menu').element;
    expect(caixa.style.top).toBe('365px');
    expect(caixa.style.left).toBe('976px');
  });

  describe('teclado', () => {
    const foco = () => document.activeElement;
    const tecla = (w, key) =>
      por(w, 'card-menu').element.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true })
      );

    it('ao abrir, o foco vai para a etapa atual, o SDR atual ou o 1º item', async () => {
      const w = montar();
      await abrir(w, 'card-action-move');
      expect(foco().getAttribute('data-stage-id')).toBe('2');
      await abrir(w, 'card-action-assign');
      expect(foco().textContent).toContain('Thais Lima');
      await abrir(w, 'card-action-more');
      expect(foco()).toBe(por(w, 'card-more-follow-up').element);
    });

    it('sem SDR e com Closer, o foco entra no Closer atual', async () => {
      const w = montar({ lead: { ...lead, sdr_id: null } });
      await abrir(w, 'card-action-assign');
      expect(foco()).toBe(
        w.findAll('[data-testid="assign-option-closer"]')[0].element
      );
    });

    it('setas e Home/End circulam pelas duas seções numa lista só', async () => {
      const w = montar();
      await abrir(w, 'card-action-assign');
      const [s1, s2] = w.findAll('[data-testid="assign-option-sdr"]');
      const [c1, c2] = w.findAll('[data-testid="assign-option-closer"]');
      expect(foco()).toBe(s2.element);
      tecla(w, 'ArrowDown');
      expect(foco()).toBe(c1.element);
      tecla(w, 'End');
      expect(foco()).toBe(c2.element);
      tecla(w, 'ArrowDown');
      expect(foco()).toBe(s1.element);
      tecla(w, 'ArrowUp');
      expect(foco()).toBe(c2.element);
      tecla(w, 'Home');
      expect(foco()).toBe(s1.element);
    });

    it('escolher pelo teclado devolve o foco ao botão que abriu o menu', async () => {
      const w = montar();
      await abrir(w, 'card-action-move');
      por(w, 'card-menu').element.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      );
      await w
        .find('[data-testid="move-option"][data-stage-id="4"]')
        .trigger('click');
      expect(foco()).toBe(por(w, 'card-action-move').element);
      await abrir(w, 'card-action-more');
      por(w, 'card-menu').element.dispatchEvent(
        new KeyboardEvent('keydown', { key: ' ', bubbles: true })
      );
      await por(w, 'open-dossie').trigger('click');
      expect(foco()).toBe(por(w, 'card-action-more').element);
    });

    it('escolher com o mouse não puxa o foco de volta ao botão', async () => {
      const w = montar();
      await abrir(w, 'card-action-move');
      por(w, 'card-menu').element.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      await por(w, 'card-menu').trigger('pointerdown');
      await w
        .find('[data-testid="move-option"][data-stage-id="4"]')
        .trigger('click');
      expect(w.emitted().move).toHaveLength(1);
      expect(foco()).not.toBe(por(w, 'card-action-move').element);
    });

    it('se a barra sumiu antes de medir, não quebra', async () => {
      const w = montar();
      por(w, 'card-action-move').trigger('click');
      wrappers.pop().unmount();
      await flushPromises();
      expect(document.querySelector('[data-testid="card-menu"]')).toBeNull();
    });

    it('a visibilidade da barra é do wrapper do cartão: a raiz é sempre flex', () => {
      const c = por(montar(), 'card-actions').classes();
      expect(c).toContain('flex');
      expect(c).not.toContain('hidden');
    });

    it('desabilitados não têm o hover que sugere clique', () => {
      const w = montar({
        lead: { ...lead, conversation_id: null },
        podeAtribuir: false,
      });
      ['card-action-conversation', 'card-action-assign'].forEach(id => {
        expect(por(w, id).classes()).not.toContain('hover:bg-n-hover');
      });
    });

    it('item desabilitado do ⋯ fica focável e o ITEM_MENU anula o hover (aria-disabled)', async () => {
      const w = montar({ lead: { ...lead, contact_phone: null } });
      await abrir(w, 'card-action-more');
      const item = por(w, 'card-more-copy-phone');
      expect(item.attributes('aria-disabled')).toBe('true');
      expect(item.classes()).toContain('aria-disabled:hover:bg-transparent');
    });
  });

  it('teclas (cartão do J/K): o botão da conversa mostra a tecla C', () => {
    const botao = por(montar({ teclas: true }), 'card-action-conversation');
    expect(botao.find('kbd').text()).toBe('C');
    expect(botao.attributes('aria-keyshortcuts')).toBe('C');
  });

  it('sem teclas: nenhuma tecla impressa', () => {
    const botao = por(montar(), 'card-action-conversation');
    expect(botao.find('kbd').exists()).toBe(false);
    expect(botao.attributes('aria-keyshortcuts')).toBeUndefined();
  });
});
