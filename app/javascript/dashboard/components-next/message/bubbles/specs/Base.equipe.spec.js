import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import Base from '../Base.vue';
import { provideMessageContext } from '../../provider.js';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: () => ({ value: [] }),
}));

const montar = (inReplyTo, isEquipe = true) =>
  mount(
    {
      components: { Base },
      setup() {
        provideMessageContext({
          variant: ref('agent'),
          orientation: ref('right'),
          inReplyTo: ref(inReplyTo),
          shouldGroupWithNext: ref(false),
          isEquipe: ref(isEquipe),
          mostrarAutor: ref(false),
          marcadoEquipe: ref(false),
          primeiroDoAutor: ref(false),
          sender: ref(null),
          content: ref('Eu cubro hoje.'),
          attachments: ref([]),
          currentUserId: ref(1),
        });
      },
      template:
        '<Base hide-meta><span class="prose">Eu cubro hoje.</span></Base>',
    },
    {
      global: {
        directives: {
          'dompurify-html': (el, { value }) => {
            el.innerHTML = value;
          },
        },
      },
    }
  );

const citacao = w => w.find('[data-testid="equipe-cita"]');
const colega = { sender: { id: 2, name: 'Thaís' } };

describe('Base: citação na Equipe', () => {
  it('mostra o nome de quem escreveu e o texto, sem o token do @', () => {
    const w = montar({
      ...colega,
      id: 9,
      content: '[@Eduardo](mention://user/1/Eduardo) o cliente chegou?',
    });
    expect(citacao(w).text()).toContain('Thaís');
    expect(citacao(w).text()).toContain('@Eduardo o cliente chegou?');
    expect(citacao(w).text()).not.toContain('mention://');
  });

  it('mostra "Você" quando a mensagem citada é minha', () => {
    const w = montar({
      id: 9,
      sender: { id: 1, name: 'Eduardo' },
      content: 'Oi',
    });
    expect(citacao(w).text()).toContain('RAMON.EQUIPE.VOCE');
    expect(citacao(w).text()).not.toContain('Eduardo');
  });

  it('citação só com anexo mostra o rótulo do anexo', () => {
    const w = montar({
      ...colega,
      id: 9,
      content: null,
      attachments: [{ file_type: 'audio' }],
    });
    expect(citacao(w).text()).toContain('CHAT_LIST.ATTACHMENTS.audio.CONTENT');
  });

  it('citação de mensagem apagada mostra o texto de apagada', () => {
    const w = montar({
      ...colega,
      id: 9,
      content: 'Esta mensagem foi excluída',
      contentAttributes: { deleted: true },
    });
    expect(citacao(w).text()).toContain('Esta mensagem foi excluída');
  });

  it('autor apagado: citação sem nome', () => {
    const w = montar({ id: 9, sender: null, content: 'Oi' });
    expect(citacao(w).findAll('span')).toHaveLength(1);
  });

  it('a citação não é .prose: a reserva da hora só alcança o conteúdo da mensagem', () => {
    const w = montar({ ...colega, id: 9, content: 'Quem cobre o almoço?' });
    expect(citacao(w).find('.prose').exists()).toBe(false);
    expect(citacao(w).classes()).not.toContain('prose');
    expect(w.findAll('.prose')).toHaveLength(1);
    expect(w.find('.prose').text()).toBe('Eu cubro hoje.');
  });
});

describe('Base: citação fora da Equipe', () => {
  it('fica como a nativa: sem nome, com o preview em .prose', () => {
    const w = montar({ ...colega, id: 9, content: 'Oi' }, false);
    expect(citacao(w).exists()).toBe(false);
    expect(w.text()).not.toContain('Thaís');
    expect(w.find('.prose.line-clamp-2').text()).toBe('Oi');
  });
});

const META = { name: 'MessageMeta' };
const bolha = w => w.find('div').classes();

const montarPele = ({ variant, orientation, isEquipe = false }) =>
  mount(
    {
      components: { Base },
      setup() {
        provideMessageContext({
          variant: ref(variant),
          orientation: ref(orientation),
          inReplyTo: ref(null),
          shouldGroupWithNext: ref(false),
          isEquipe: ref(isEquipe),
          mostrarAutor: ref(false),
          marcadoEquipe: ref(false),
          primeiroDoAutor: ref(false),
          sender: ref(null),
          content: ref('Oi'),
          attachments: ref([]),
          currentUserId: ref(1),
        });
      },
      template: '<Base><span class="prose">Oi</span></Base>',
    },
    {
      global: {
        stubs: { MessageMeta: { name: 'MessageMeta', render: () => null } },
        directives: { 'dompurify-html': () => {} },
      },
    }
  );

describe('Base: pele LiderHub fora da Equipe', () => {
  it('recebida branca com borda, sem o cinza', () => {
    const w = montarPele({ variant: 'user', orientation: 'left' });
    expect(bolha(w)).toEqual(
      expect.arrayContaining([
        'bg-[rgb(var(--ramon-recebida))]',
        'border',
        'border-[rgb(var(--ramon-recebida-borda))]',
      ])
    );
    expect(bolha(w)).not.toContain('bg-n-slate-4');
  });
  it('raio 20 nos quatro cantos, sem rabicho', () => {
    ['left', 'right'].forEach(orientation => {
      const classes = bolha(montarPele({ variant: 'agent', orientation }));
      expect(classes).toContain('rounded-[20px]');
      expect(classes.join(' ')).not.toMatch(
        /rounded-(bl|br)-sm|left-bubble|right-bubble/
      );
    });
  });
  it('quebra palavra longa dentro da bolha', () => {
    expect(
      bolha(montarPele({ variant: 'user', orientation: 'left' }))
    ).toContain('[overflow-wrap:anywhere]');
  });
  it('falhou: tinta de perigo, texto do corpo', () => {
    const classes = bolha(
      montarPele({ variant: 'error', orientation: 'right' })
    );
    expect(classes).toEqual(
      expect.arrayContaining([
        'bg-n-ruby-9/[.12]',
        'dark:bg-n-ruby-9/[.18]',
        'text-n-slate-12',
      ])
    );
    expect(classes).not.toContain('bg-n-ruby-4');
  });
  it('nota: rótulo 11/600 no âmbar do kit', () => {
    const rotulo = montarPele({
      variant: 'private',
      orientation: 'right',
    }).find('[data-testid="nota-privada-rotulo"]');
    expect(rotulo.classes()).toEqual(
      expect.arrayContaining([
        'text-[11px]',
        'font-semibold',
        'mb-0.5',
        'text-[rgb(var(--ramon-atencao-texto))]',
      ])
    );
  });
  it('corpo 14/22 fora da Equipe', () => {
    expect(bolha(montarPele({ variant: 'user', orientation: 'left' }))).toEqual(
      expect.arrayContaining(['text-sm', 'leading-[22px]'])
    );
  });
  it('hora sai da bolha (vai para a grade do Message)', () => {
    expect(
      montarPele({ variant: 'user', orientation: 'left' })
        .findComponent(META)
        .exists()
    ).toBe(false);
  });
  it('e-mail mantém a hora dentro', () => {
    expect(
      montarPele({ variant: 'email', orientation: 'left' })
        .findComponent(META)
        .exists()
    ).toBe(true);
  });
  it('e-mail: cartão no mapa de hoje (sem raio 20, sem quebra forçada, sem 22 de entrelinha)', () => {
    const classes = bolha(
      montarPele({ variant: 'email', orientation: 'left' })
    );
    expect(classes).toEqual(
      expect.arrayContaining(['w-full', 'rounded-xl', 'text-sm'])
    );
    expect(classes).not.toContain('rounded-[20px]');
    expect(classes).not.toContain('[overflow-wrap:anywhere]');
    expect(classes).not.toContain('leading-[22px]');
  });
  it('atividade sem fundo, 12 no cinza secundário, sem o text-sm que venceria o text-xs', () => {
    const classes = bolha(
      montarPele({ variant: 'activity', orientation: 'center' })
    );
    expect(classes).not.toContain('bg-n-alpha-1');
    expect(classes).not.toContain('text-sm');
    expect(classes).toEqual(
      expect.arrayContaining(['text-xs', 'text-n-slate-11'])
    );
  });
});

describe('Base: Equipe sem mudança', () => {
  it('colega no cinza, cantos de hoje, corpo 14, hora dentro', () => {
    const w = montarPele({
      variant: 'user',
      orientation: 'left',
      isEquipe: true,
    });
    expect(bolha(w)).toEqual(
      expect.arrayContaining([
        'bg-n-slate-4',
        'rounded-xl',
        'left-bubble',
        'text-sm',
      ])
    );
    expect(w.findComponent(META).exists()).toBe(true);
  });
  it('erro na Equipe segue a pele de hoje', () => {
    const classes = bolha(
      montarPele({ variant: 'error', orientation: 'right', isEquipe: true })
    );
    expect(classes).toEqual(
      expect.arrayContaining(['bg-n-ruby-4', 'text-n-ruby-12'])
    );
    expect(classes).not.toContain('bg-n-ruby-9/[.12]');
  });
  it('atividade não empurra rounded-lg na raiz', () => {
    expect(
      bolha(montarPele({ variant: 'activity', orientation: 'center' }))
    ).not.toContain('rounded-lg');
  });
});
