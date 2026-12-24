import { withFullI18n } from 'test-i18n';
import { mount } from '@vue/test-utils';
import LinhaConversa from '../LinhaConversa.vue';
import SeloPrazo from '../SeloPrazo.vue';
import Checkbox from 'dashboard/components-next/checkbox/Checkbox.vue';

withFullI18n();

// I18nT real (textos em inglês) para o "Você: {texto}"; o t() devolve a chave.
vi.mock('vue-i18n', async original => ({
  ...(await original()),
  useI18n: () => ({ t: k => k }),
}));

const AGORA = Date.UTC(2026, 11, 7, 17, 5, 0); // 14:05 em São Paulo
const AVATAR = {
  name: 'AvatarIniciais',
  props: ['nome', 'tamanho', 'tipo'],
  template: '<i />',
};
const WA = { id: 3, channel_type: 'Channel::Whatsapp', auto_create_lead: true };
const ESC = {
  id: 4,
  channel_type: 'Channel::Whatsapp',
  portaria_enabled: true,
};
const LONGO = 'Maria Aparecida dos Santos Bittencourt Kowalski';

const chatBase = {
  id: 10,
  status: 'open',
  unread_count: 0,
  timestamp: AGORA / 1000 - 3 * 60,
  created_at: AGORA / 1000 - 60,
  messages: [],
  meta: { sender: { name: 'Sônia Wagner' } },
};
const linha = (chat = {}, inbox = WA, props = {}) =>
  mount(LinhaConversa, {
    props: {
      chat: { ...chatBase, ...chat },
      inbox,
      nome: 'Sônia Wagner',
      ...props,
    },
    global: {
      mocks: { $t: k => k },
      stubs: { AvatarIniciais: AVATAR, 'fluent-icon': true },
    },
  });
const tid = (w, id) => w.find(`[data-testid="${id}"]`);

beforeEach(() => {
  vi.useFakeTimers({ now: AGORA });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('LinhaConversa', () => {
  it('linha tem 88 px e a linha 3 tem 20 px em todos os casos', () => {
    const casos = [
      linha({
        ramon_lead: { stage_name: 'Novo', thesis_name: 'Aposentadoria' },
      }),
      linha(),
      linha({ additional_attributes: { ramon_escritorio: 'menu' } }, ESC),
      linha({ created_at: AGORA / 1000 - 60 }),
      linha({ unread_count: 12 }),
    ];
    casos.forEach(w => {
      expect(w.classes()).toContain('h-[88px]');
      expect(tid(w, 'linha-3').exists()).toBe(true);
      expect(tid(w, 'linha-3').classes()).toContain('h-5');
      expect(w.text()).not.toContain('undefined');
    });
  });

  it('raiz é div.conversation e ganha .active quando aberta (Alt+J/K)', () => {
    const w = linha();
    expect(w.element.tagName).toBe('DIV');
    expect(w.classes()).toContain('conversation');
    const a = linha({}, WA, { ativa: true });
    expect(a.classes()).toEqual(
      expect.arrayContaining(['active', 'bg-n-selected'])
    );
    expect(a.classes().some(c => c.startsWith('hover:'))).toBe(false);
    expect(w.classes()).toContain('hover:bg-n-hover');
    expect(a.classes().some(c => c.startsWith('shadow-[inset'))).toBe(false);
  });

  it('nome longo trunca e fica inteiro no title; hora e selo não encolhem', () => {
    const w = linha({ unread_count: 3 }, WA, { nome: LONGO });
    const nome = tid(w, 'linha-nome');
    expect(nome.classes()).toContain('truncate');
    expect(nome.attributes('title')).toBe(LONGO);
    expect(tid(w, 'linha-hora').classes()).toContain('shrink-0');
    expect(tid(w, 'selo-nao-lidas').classes()).toContain('shrink-0');
  });

  it('sem nome no store usa o nome do remetente', () => {
    const tel = '+55 48 9 9000-0042';
    const w = linha({ meta: { sender: { name: tel } } }, WA, { nome: '' });
    expect(tid(w, 'linha-nome').text()).toBe(tel);
    expect(w.findComponent(AVATAR).props()).toMatchObject({
      nome: tel,
      tamanho: 40,
      tipo: 'pessoa',
    });
  });

  it('hora: hoje em mono; selecionada em slate-11; não lida em slate-12 500', () => {
    const w = linha();
    expect(tid(w, 'linha-hora').text()).toBe('14:02');
    expect(tid(w, 'linha-hora').classes()).toEqual(
      expect.arrayContaining(['font-mono', 'tabular-nums', 'text-n-slate-10'])
    );
    expect(
      tid(linha({}, WA, { ativa: true }), 'linha-hora').classes()
    ).toContain('text-n-slate-11');
    const nl = linha({ unread_count: 1 }, WA, { ativa: true });
    expect(tid(nl, 'linha-hora').classes()).toEqual(
      expect.arrayContaining(['text-n-slate-12', 'font-medium'])
    );
  });

  it('prévia: "Você: " na enviada, cadeado na nota privada, nada na recebida', () => {
    const previa = ultima =>
      tid(linha({ last_non_activity_message: ultima }), 'linha-previa');
    expect(previa({ message_type: 1, content: 'Pode mandar' }).text()).toBe(
      'You: Pode mandar'
    );
    const nota = previa({
      private: true,
      message_type: 1,
      content: 'Ligar de novo',
    });
    expect(nota.find('.i-lucide-lock').exists()).toBe(true);
    expect(nota.text()).not.toContain('You:');
    expect(previa({ message_type: 0, content: 'Oi' }).text()).toBe('Oi');
    expect(tid(linha(), 'linha-previa').text()).toBe(
      'RAMON.LISTA.SEM_MENSAGEM'
    );
  });

  it('selo de não lidas: número, "9+" acima de 9, some com 0', () => {
    expect(tid(linha({ unread_count: 2 }), 'selo-nao-lidas').text()).toBe('2');
    expect(tid(linha({ unread_count: 12 }), 'selo-nao-lidas').text()).toBe(
      'CHAT_LIST.UNREAD_COUNT_OVERFLOW'
    );
    expect(tid(linha({ unread_count: 0 }), 'selo-nao-lidas').exists()).toBe(
      false
    );
  });

  it('Comercial: chip de etapa com bolinha na cor da etapa e a tese', () => {
    const lead = {
      stage_name: 'Qualificação',
      stage_color: '#0EA5E9',
      thesis_name: 'Auxílio-acidente',
    };
    const w = linha({ ramon_lead: lead });
    const chip = tid(w, 'chip-etapa');
    expect(chip.text()).toBe('Qualificação');
    expect(chip.classes()).toContain('bg-n-sunken');
    expect(chip.classes()).not.toContain('ramon-stage-pill');
    expect(chip.find('.ramon-stage-dot').attributes('style')).toContain(
      '--stage: #0EA5E9'
    );
    expect(tid(w, 'linha-3').text()).toContain('Auxílio-acidente');
    const sem = linha({ ramon_lead: { stage_name: 'Novo' } });
    expect(
      tid(sem, 'chip-etapa').find('.ramon-stage-dot').attributes('style')
    ).toContain('#737373');
    expect(tid(linha(), 'chip-etapa').exists()).toBe(false);
  });

  it('Escritório: chip do assunto no lugar da etapa, sem tese', () => {
    const lead = { stage_name: 'Novo', thesis_name: 'X' };
    const mp = linha(
      {
        additional_attributes: { ramon_escritorio: 'meu_processo' },
        ramon_lead: lead,
      },
      ESC
    );
    const chip = tid(mp, 'chip-assunto');
    expect(chip.find('.i-lucide-scale').exists()).toBe(true);
    expect(chip.text()).toBe('RAMON.LISTA.ASSUNTO.meu_processo');
    expect(tid(mp, 'chip-etapa').exists()).toBe(false);
    expect(tid(mp, 'linha-3').text()).not.toContain('X');
    const rc = linha(
      { additional_attributes: { ramon_escritorio: 'recepcao' } },
      ESC
    );
    expect(
      tid(rc, 'chip-assunto').find('.i-lucide-concierge-bell').exists()
    ).toBe(true);
  });

  it('responsável: IA = quadrado com robô e aria-label; pessoa = iniciais 20', () => {
    const ia = linha({ status: 'pending' });
    expect(tid(ia, 'resp-ia').findComponent(AVATAR).props()).toMatchObject({
      tipo: 'ia',
      tamanho: 20,
      nome: 'RAMON.LISTA.IA_ATENDENDO',
    });
    const andamento = linha(
      { additional_attributes: { ramon_escritorio: 'meu_processo' } },
      ESC
    );
    expect(tid(andamento, 'resp-ia').findComponent(AVATAR).props('nome')).toBe(
      'RAMON.LISTA.IA_ANDAMENTO'
    );
    const pessoa = linha({ meta: { assignee: { name: 'Bruno Teixeira' } } });
    expect(
      tid(pessoa, 'resp-pessoa').findComponent(AVATAR).props()
    ).toMatchObject({
      tipo: 'pessoa',
      nome: 'Bruno Teixeira',
      tamanho: 20,
    });
    const ninguem = linha();
    expect(tid(ninguem, 'resp-ia').exists()).toBe(false);
    expect(tid(ninguem, 'resp-pessoa').exists()).toBe(false);
  });

  it('selo de prazo só quando a regra dá prazo', () => {
    const criada = AGORA / 1000 - 60;
    const w = linha({ created_at: criada });
    expect(w.findComponent(SeloPrazo).props('prazoEm')).toBe(
      (criada + 300) * 1000
    );
    expect(
      linha({ created_at: criada, first_reply_created_at: criada + 10 })
        .findComponent(SeloPrazo)
        .exists()
    ).toBe(false);
    expect(
      linha({ created_at: criada }, ESC).findComponent(SeloPrazo).exists()
    ).toBe(false);
  });

  it('selo do WhatsApp só em Channel::Whatsapp, com o anel do fundo', () => {
    const s = tid(linha(), 'selo-whatsapp');
    expect(s.classes()).toEqual(
      expect.arrayContaining(['size-4', 'ring-n-surface-1'])
    );
    const a = tid(linha({}, WA, { ativa: true }), 'selo-whatsapp');
    expect(a.classes()).toEqual(
      expect.arrayContaining([
        'ring-n-selected',
        'shadow-[0_0_0_2px_rgb(var(--surface-1))]',
      ])
    );
    expect(
      tid(
        linha({}, { channel_type: 'Channel::Instagram' }),
        'selo-whatsapp'
      ).exists()
    ).toBe(false);
  });

  it('seleção em lote pelo avatar e botão direito', async () => {
    const w = linha();
    expect(tid(w, 'linha-caixinha').classes()).toContain('hidden');
    await tid(w, 'linha-avatar').trigger('mouseenter');
    expect(tid(w, 'linha-caixinha').classes()).not.toContain('hidden');
    const cb = w.findComponent(Checkbox);
    await cb.vm.$emit('update:modelValue', true);
    expect(w.emitted('selectConversation')[0]).toEqual([10, 3]);
    const m = linha({}, WA, { marcada: true });
    expect(tid(m, 'linha-caixinha').classes()).not.toContain('hidden');
    expect(m.classes()).toEqual(
      expect.arrayContaining(['selected', 'bg-n-slate-2'])
    );
    const am = linha({}, WA, { marcada: true, ativa: true });
    expect(am.classes()).toEqual(
      expect.arrayContaining(['active', 'selected', 'bg-n-selected'])
    );
    expect(am.classes()).not.toContain('bg-n-slate-2');
    await w.trigger('contextmenu');
    expect(w.emitted('contextmenu')).toHaveLength(1);
  });

  describe('teclado e leitor de tela (CV-17)', () => {
    it('o botão é o conteúdo da linha (texto lido como está); a caixinha fica fora dele', () => {
      const w = linha({
        unread_count: 2,
        ramon_lead: { stage_name: 'Qualificação' },
      });
      expect(w.attributes('role')).toBeUndefined();
      expect(w.attributes('tabindex')).toBeUndefined();
      const botao = tid(w, 'linha-abrir');
      expect(botao.attributes('role')).toBe('button');
      expect(botao.attributes('tabindex')).toBe('0');
      expect(botao.attributes('aria-label')).toBeUndefined();
      expect(botao.text()).toContain('Sônia Wagner');
      expect(botao.text()).toContain('Qualificação');
      expect(botao.find('input[type="checkbox"]').exists()).toBe(false);
    });

    it('Enter e Espaço no botão abrem a conversa', async () => {
      const w = linha();
      await tid(w, 'linha-abrir').trigger('keydown', { key: 'Enter' });
      await tid(w, 'linha-abrir').trigger('keydown', { key: ' ' });
      expect(w.emitted('click')).toHaveLength(2);
    });

    it('caixinha: aparece só no foco por teclado (focus-visible), não no clique; tem nome', async () => {
      const w = linha();
      const caixinha = tid(w, 'linha-caixinha');
      expect(caixinha.classes()).toEqual(
        expect.arrayContaining(['hidden', 'group-has-[:focus-visible]:flex'])
      );
      expect(w.classes()).toContain('group');
      // o clique do mouse também foca: não pode revelar a caixinha
      await w.trigger('focusin');
      expect(tid(w, 'linha-caixinha').classes()).toContain('hidden');
      expect(w.find('label .sr-only').text()).toBe(
        'RAMON.LISTA.SELECIONAR_CONVERSA'
      );
    });

    it('o avatar de quem atende mostra o nome no mouse', () => {
      const w = linha(
        {
          meta: {
            sender: { name: 'Sônia' },
            assignee: { name: 'Tamires Souza' },
          },
        },
        ESC
      );
      expect(tid(w, 'resp-pessoa').attributes('title')).toBe('Tamires Souza');
    });
  });
});
