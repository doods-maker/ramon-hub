import { ref } from 'vue';
import { mount } from '@vue/test-utils';
import MessageList from '../MessageList.vue';

const selecionada = ref({ id: 43, inbox_id: 7 });

vi.mock('dashboard/composables/store.js', () => ({
  useStoreGetters: () => ({}),
  useStore: () => ({ getters: {}, dispatch: vi.fn() }),
  useMapGetter: key =>
    ({
      'inboxes/getInbox': ref(id => ({ id, equipe: id === 7 })),
      getSelectedChat: selecionada,
    })[key] ?? ref(null),
}));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/api/inbox/message.js', () => ({ default: {} }));
vi.mock('../Message.vue', () => ({
  default: {
    name: 'MensagemFalsa',
    props: ['primeiroDoAutor', 'groupWithNext', 'inboxId'],
    render: () => null,
  },
}));

// 02/11/2026, meio-dia em São Paulo.
const AGORA = Date.UTC(2026, 10, 2, 15, 0, 0);
const SEG = AGORA / 1000;
const DIA = 86400;

const msg = (id, autor, createdAt, extra = {}) => ({
  id,
  created_at: createdAt,
  sender_id: autor,
  message_type: 1,
  status: 'sent',
  ...extra,
});

const montar = messages =>
  mount(MessageList, { props: { currentUserId: 1, messages } });

const mensagens = w => w.findAllComponents({ name: 'MensagemFalsa' });
const dias = w =>
  w.findAll('[data-testid="equipe-dia"]').map(item => item.text());

describe('MessageList na caixa Equipe', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: AGORA });
    selecionada.value = { id: 43, inbox_id: 7 };
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('margem lateral de 8% só na Equipe', () => {
    const classes = () =>
      montar([msg(1, 2, SEG)])
        .find('ul')
        .classes();
    expect(classes()).toContain('md:px-[8%]');
    expect(classes()).not.toContain('md:px-[max(1rem,calc((100%-728px)/2))]');
    selecionada.value = { id: 44, inbox_id: 8 };
    expect(classes()).not.toContain('md:px-[8%]');
    expect(classes()).toContain('px-4');
  });

  it('marca a primeira do bloco e agrupa o autor em minutos diferentes', () => {
    const w = montar([
      msg(1, 2, SEG - 600),
      msg(2, 2, SEG - 300),
      msg(3, 3, SEG - 200),
    ]);
    const lista = mensagens(w);
    expect(lista.map(m => m.props('primeiroDoAutor'))).toEqual([
      true,
      false,
      true,
    ]);
    expect(lista.map(m => m.props('groupWithNext'))).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('virar o dia abre bloco novo', () => {
    const w = montar([msg(1, 2, SEG - DIA), msg(2, 2, SEG)]);
    const lista = mensagens(w);
    expect(lista[0].props('groupWithNext')).toBe(false);
    expect(lista[1].props('primeiroDoAutor')).toBe(true);
  });

  it('atividade no meio abre bloco novo', () => {
    const w = montar([
      msg(1, 2, SEG - 300),
      msg(2, 2, SEG - 200, { message_type: 2 }),
      msg(3, 2, SEG - 100),
    ]);
    expect(mensagens(w)[2].props('primeiroDoAutor')).toBe(true);
  });

  it('não agrupa com a próxima que falhou', () => {
    const w = montar([
      msg(1, 2, SEG - 60),
      msg(2, 2, SEG, { status: 'failed' }),
    ]);
    expect(mensagens(w)[0].props('groupWithNext')).toBe(false);
  });

  it('põe um separador por dia, com Hoje, Ontem e data', () => {
    const w = montar([
      msg(1, 2, SEG - 3 * DIA),
      msg(2, 2, SEG - DIA),
      msg(3, 2, SEG - DIA + 60),
      msg(4, 2, SEG),
    ]);
    expect(dias(w)).toEqual([
      'RAMON.LISTA.DIAS.5',
      'RAMON.EQUIPE.ONTEM',
      'RAMON.EQUIPE.HOJE',
    ]);
  });

  it('falha local e atividade abrem bloco novo (regra única do fio)', () => {
    const w = montar([
      msg(1, 1, SEG - 300),
      msg(2, undefined, SEG - 200, { status: 'failed' }),
      msg(3, 1, SEG - 150),
      msg(4, 1, SEG - 100, { message_type: 2 }),
      msg(5, 1, SEG - 50),
    ]);
    expect(mensagens(w).map(m => m.props('primeiroDoAutor'))).toEqual([
      true,
      true,
      true,
      true,
      true,
    ]);
  });

  it('pílula do dia com a margem de antes (8 em cima e embaixo)', () => {
    const li = montar([msg(1, 2, SEG)]).find('[data-testid="equipe-dia"]');
    expect(li.classes()).toContain('my-2');
    expect(li.classes()).not.toContain('mb-4');
  });

  it('mensagem em envio (sem caixa) recebe a caixa da conversa', () => {
    const w = montar([msg(9, undefined, SEG)]);
    expect(mensagens(w)[0].props('inboxId')).toBe(7);
  });

  describe('fora da Equipe', () => {
    beforeEach(() => {
      selecionada.value = { id: 44, inbox_id: 8 };
    });

    it('separador de dia e bloco por autor, como na Equipe', () => {
      const w = montar([msg(1, 2, SEG - DIA), msg(2, 2, SEG)]);
      expect(dias(w)).toEqual(['RAMON.EQUIPE.ONTEM', 'RAMON.EQUIPE.HOJE']);
      expect(mensagens(w).map(m => m.props('primeiroDoAutor'))).toEqual([
        true,
        true,
      ]);
    });

    it('agrupa o mesmo autor em minutos diferentes', () => {
      const w = montar([
        msg(1, 2, SEG),
        msg(2, 2, SEG + 30),
        msg(3, 2, SEG + 300),
      ]);
      expect(mensagens(w).map(m => m.props('groupWithNext'))).toEqual([
        true,
        true,
        false,
      ]);
    });

    it('conteúdo em 760 centrado só fora da Equipe', () => {
      const classes = montar([msg(1, 2, SEG)])
        .find('ul')
        .classes();
      expect(classes).toContain('md:px-[max(1rem,calc((100%-728px)/2))]');
      expect(classes).toContain('px-4');
    });

    it('pílula do dia: 16 embaixo; depois de atividade (mb-3) ganha 4 em cima', () => {
      const w = montar([
        msg(1, 2, SEG - DIA),
        msg(2, 2, SEG - DIA + 60, { message_type: 2 }),
        msg(3, 2, SEG),
      ]);
      const [primeira, depoisDaAtividade] = w.findAll(
        '[data-testid="equipe-dia"]'
      );
      expect(primeira.classes()).toContain('mb-4');
      expect(primeira.classes()).not.toContain('mt-1');
      expect(depoisDaAtividade.classes()).toEqual(
        expect.arrayContaining(['mb-4', 'mt-1'])
      );
    });

    it('pílula do dia: data em mono, dia da semana e Hoje em sans', () => {
      const w = montar([
        msg(1, 2, SEG - 10 * DIA),
        msg(2, 2, SEG - 3 * DIA),
        msg(3, 2, SEG),
      ]);
      expect(dias(w)).toEqual([
        '23/10',
        'RAMON.LISTA.DIAS.5',
        'RAMON.EQUIPE.HOJE',
      ]);
      const [data, semana, hoje] = w.findAll('[data-testid="equipe-dia"] span');
      expect(data.classes()).toEqual(
        expect.arrayContaining(['font-mono', 'tabular-nums'])
      );
      expect(semana.classes()).not.toContain('font-mono');
      expect(hoje.classes()).not.toContain('font-mono');
      expect(hoje.classes()).toEqual(
        expect.arrayContaining([
          'h-6',
          'px-2.5',
          'rounded-full',
          'bg-n-sunken',
          'text-xs',
          'font-medium',
          'text-n-slate-11',
        ])
      );
    });
  });
});
