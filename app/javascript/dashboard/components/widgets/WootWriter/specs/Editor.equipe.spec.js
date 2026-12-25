import { nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import Editor from '../Editor.vue';

// o jsdom não mede texto; a lista do @ pede a posição do cursor
const ponto = { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };
Range.prototype.getClientRects = () => [ponto];
Range.prototype.getBoundingClientRect = () => ponto;

let view;
const preferencia = vi.fn();

vi.mock('@chatwoot/prosemirror-schema', async original => {
  const real = await original();
  return {
    ...real,
    EditorView: class extends real.EditorView {
      constructor(...args) {
        super(...args);
        view = this;
      }
    },
  };
});
vi.mock('dashboard/helper/editorHelper', async original => ({
  ...(await original()),
  scrollCursorIntoView: vi.fn(),
}));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({
  useTrack: vi.fn(),
  useAlert: vi.fn(),
}));
vi.mock('dashboard/composables/emitter', () => ({ useEmitter: vi.fn() }));
vi.mock('dashboard/composables/useKeyboardEvents', () => ({
  useKeyboardEvents: vi.fn(),
}));
vi.mock('dashboard/composables/useCaptain', () => ({
  useCaptain: () => ({ captainTasksEnabled: ref(false) }),
}));
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({
    isEditorHotKeyEnabled: preferencia,
    fetchSignatureFlagFromUISettings: () => false,
  }),
}));

const ITENS = [
  { id: 0, name: 'todos', type: 'todos' },
  { id: 2, name: 'Ana', type: 'user' },
];

const montar = props =>
  mount(Editor, {
    attachTo: document.body,
    props: {
      channelType: 'Channel::Api',
      enableVariables: true,
      focusOnMount: false,
      ...props,
    },
    global: {
      stubs: {
        TagAgents: true,
        CannedResponse: true,
        VariableList: true,
        KeyboardEmojiSelector: true,
        TagTools: true,
        CopilotMenuBar: true,
      },
    },
  });

const digitar = async texto => {
  view.dispatch(view.state.tr.insertText(texto));
  await nextTick();
};

const enter = () =>
  new KeyboardEvent('keydown', {
    key: 'Enter',
    code: 'Enter',
    keyCode: 13,
    bubbles: true,
    cancelable: true,
  });

const lista = w => w.findComponent({ name: 'TagAgents' });
// quem acha nomes para o @ é o TagAgents (aqui um stub)
const acharNomes = async w => {
  lista(w).vm.$emit('update:hasMatches', true);
  await nextTick();
};

describe('Editor na caixa Equipe', () => {
  let w;

  beforeEach(() => preferencia.mockReset());
  afterEach(() => w.unmount());

  it('abre a lista do @ em mensagem pública, com os itens recebidos', async () => {
    w = montar({ equipe: true, itensMarcacao: ITENS });
    await digitar('@');
    expect(lista(w).exists()).toBe(true);
    expect(lista(w).props('itens')).toEqual(ITENS);
    await acharNomes(w);
    expect(w.emitted('toggleUserMention').at(-1)).toEqual([true]);
  });

  it('marcar @todos gera exatamente o token, e o rascunho reabre igual', async () => {
    w = montar({ equipe: true, itensMarcacao: ITENS });
    await digitar('@');
    lista(w).vm.$emit('selectAgent', ITENS[0]);
    await nextTick();
    const conteudo = w.emitted('update:modelValue').at(-1)[0];
    expect(conteudo).toContain('[@todos](mention://todos/0/todos)');

    await w.setProps({ modelValue: `${conteudo}oi` });
    expect(view.state.doc.textContent).toContain('@todos');
    await digitar('!');
    expect(w.emitted('update:modelValue').at(-1)[0]).toContain(
      '[@todos](mention://todos/0/todos)'
    );
  });

  it('desliga / e {{', async () => {
    w = montar({ equipe: true, itensMarcacao: ITENS });
    await digitar('/');
    expect(w.findComponent({ name: 'CannedResponse' }).exists()).toBe(false);
    await digitar(' {{');
    expect(w.findComponent({ name: 'VariableList' }).exists()).toBe(false);
  });

  it('Enter envia mesmo com a preferência de Cmd+Enter, sem consultá-la', () => {
    preferencia.mockImplementation(tecla => tecla === 'cmd_enter');
    w = montar({ equipe: true });
    view.dom.dispatchEvent(enter());
    expect(view.state.doc.childCount).toBe(1);
    expect(preferencia).not.toHaveBeenCalled();
  });
});

describe('Editor: troca de conversa com a lista do @ aberta', () => {
  let w;

  afterEach(() => w.unmount());

  it('da Equipe para cliente: avisa o ReplyBox que a lista fechou', async () => {
    w = montar({ equipe: true, itensMarcacao: ITENS, editorId: 'draft-1' });
    await digitar('@');
    await acharNomes(w);
    expect(w.emitted('toggleUserMention').at(-1)).toEqual([true]);

    await w.setProps({ equipe: false, editorId: 'draft-2' });
    await nextTick();
    expect(w.emitted('toggleUserMention').at(-1)).toEqual([false]);
    expect(lista(w).exists()).toBe(false);
  });

  it('de cliente para a Equipe: a lista não aparece sem @ digitado', async () => {
    w = montar({ editorId: 'draft-1' });
    await digitar('@');
    expect(lista(w).exists()).toBe(false);

    await w.setProps({
      equipe: true,
      itensMarcacao: ITENS,
      editorId: 'draft-2',
    });
    await nextTick();
    expect(lista(w).exists()).toBe(false);
    expect(w.emitted('toggleUserMention')).toBeUndefined();
  });
});

describe('Editor fora da caixa Equipe', () => {
  let w;

  beforeEach(() => preferencia.mockReset());
  afterEach(() => w.unmount());

  it('mensagem pública não mostra a lista do @ nem liga o bloqueio do Enter', async () => {
    w = montar({});
    await digitar('@');
    expect(lista(w).exists()).toBe(false);
    expect(w.emitted('toggleUserMention')).toBeUndefined();
  });

  it('nota privada mantém a lista nativa de agentes e times', async () => {
    w = montar({ isPrivate: true });
    await digitar('@');
    expect(lista(w).exists()).toBe(true);
    expect(lista(w).props('itens')).toBeFalsy();
    await acharNomes(w);
    expect(w.emitted('toggleUserMention').at(-1)).toEqual([true]);
  });

  it('mantém as respostas prontas em mensagem pública', async () => {
    w = montar({});
    await digitar('/');
    expect(w.findComponent({ name: 'CannedResponse' }).exists()).toBe(true);
  });

  it('Enter segue a preferência da pessoa', () => {
    preferencia.mockImplementation(tecla => tecla === 'cmd_enter');
    w = montar({});
    view.dom.dispatchEvent(enter());
    expect(view.state.doc.childCount).toBe(2);
    expect(preferencia).toHaveBeenCalledWith('enter');
  });
});

describe('Editor: placeholder muda com a prop', () => {
  // smoke 10/12: o ReplyBox troca "Carregando a conversa…" pelo nome quando a conversa
  // carrega (dataFetched), mas o editor só lia o placeholder ao montar.
  it('a caixa vazia mostra o placeholder novo, sem perder o rascunho depois', async () => {
    const w = montar({ placeholder: 'Carregando a conversa…', disabled: true });
    const vazio = () =>
      w.find('[data-placeholder]').attributes('data-placeholder');
    expect(vazio()).toBe('Carregando a conversa…');

    await w.setProps({ placeholder: 'Escreva para Fulano…', disabled: false });
    expect(vazio()).toBe('Escreva para Fulano…');

    await digitar('oi');
    await w.setProps({ placeholder: 'Nota só para a equipe' });
    expect(view.state.doc.textContent).toBe('oi');
    w.unmount();
  });
});
