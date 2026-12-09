import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils';
import { createStore } from 'vuex';
import { nextTick, ref } from 'vue';
import BotaoMacros from '../BotaoMacros.vue';
import ramon from 'dashboard/i18n/locale/pt_BR/ramon.json';
import macrosJson from 'dashboard/i18n/locale/pt_BR/macros.json';
import { useAlert } from 'dashboard/composables';

// t de verdade (pt_BR); as ações usam os nomes curtos do mockup.
const TEXTOS = {
  RAMON: ramon.RAMON,
  MACROS: {
    ...macrosJson.MACROS,
    ACTIONS: {
      ...macrosJson.MACROS.ACTIONS,
      SEND_MESSAGE: 'Enviar mensagem',
      ADD_LABEL: 'Adicionar etiqueta',
    },
  },
};
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (k, p = {}) =>
      k
        .split('.')
        .reduce((o, c) => o?.[c], TEXTOS)
        ?.replace?.(/\{(\w+)\}/g, (_, n) => p[n]) ?? k,
  }),
}));
vi.mock('dashboard/composables', () => ({
  useAlert: vi.fn(),
  useTrack: vi.fn(),
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedUrl: p => `/app/accounts/1/${p}` }),
}));
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({
    uiSettings: ref({ macros_display_order: [3, 1, 2] }),
  }),
}));

const MACROS = [
  {
    id: 1,
    name: 'Pedir documentos',
    actions: [{ action_name: 'send_message', action_params: ['Olá'] }],
  },
  {
    id: 2,
    name: 'Solicitação enviada',
    actions: [{ action_name: 'resolve_conversation', action_params: [] }],
  },
  {
    id: 3,
    name: 'Sem documentação',
    actions: [
      { action_name: 'send_message', action_params: ['Olá'] },
      { action_name: 'add_label', action_params: ['sem-documentacao'] },
    ],
  },
];

const montar = ({ macros = MACROS, props = {}, execute } = {}) => {
  const exec = execute || vi.fn(async () => ({}));
  const get = vi.fn();
  const store = createStore({
    modules: {
      macros: {
        namespaced: true,
        getters: {
          getMacros: () => macros,
          getUIFlags: () => ({ isFetching: false }),
        },
        actions: { get, execute: exec },
      },
      labels: {
        namespaced: true,
        getters: {
          getLabels: () => [{ title: 'sem-documentacao' }],
        },
      },
    },
  });
  const w = mount(BotaoMacros, {
    props: { conversationId: 42, ...props },
    global: {
      plugins: [store],
      stubs: { 'router-link': RouterLinkStub },
      mocks: { $t: k => k },
    },
    attachTo: document.body,
  });
  return { w, exec, get };
};
const abrir = async w => {
  await w.find('[data-testid="macros-abrir"]').trigger('click');
  await nextTick();
};
const linhas = w => w.findAll('[data-testid="macro-linha"]');

describe('BotaoMacros', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.clearAllMocks();
  });

  it('botão "Macros" com zap; soIcone: 32×32, sem texto, title "Macros"', () => {
    const { w } = montar();
    const b = w.find('[data-testid="macros-abrir"]');
    expect(b.text()).toBe('Macros');
    expect(b.find('.i-lucide-zap').exists()).toBe(true);
    expect(b.attributes('aria-haspopup')).toBe('menu');
    const { w: icone } = montar({ props: { soIcone: true } });
    const i = icone.find('[data-testid="macros-abrir"]');
    expect(i.text()).toBe('');
    expect(i.classes()).toContain('w-8');
    expect(i.attributes('title')).toBe('Macros');
  });

  it('abre o popover de 296 com busca, a lista na ordem salva e "Gerenciar macros" para settings/macros', async () => {
    const { w } = montar();
    expect(w.find('[data-testid="macros-menu"]').exists()).toBe(false);
    await abrir(w);
    const menu = w.find('[data-testid="macros-menu"]');
    expect(menu.classes()).toContain('w-[296px]');
    expect(
      w.find('[data-testid="macros-abrir"]').attributes('aria-expanded')
    ).toBe('true');
    expect(w.find('[data-testid="macros-busca"]').exists()).toBe(true);
    expect(
      linhas(w).map(l => l.find('[data-testid="macro-nome"]').text())
    ).toEqual(['Sem documentação', 'Pedir documentos', 'Solicitação enviada']);
    const link = w.findComponent(RouterLinkStub);
    expect(link.props('to')).toBe('/app/accounts/1/settings/macros');
    expect(link.text()).toBe('Gerenciar macros');
  });

  it('cada linha: nome 13/500 e resumo das ações "Enviar mensagem + Adicionar etiqueta: sem-documentacao"', async () => {
    const { w } = montar();
    await abrir(w);
    const l = linhas(w)[0];
    expect(l.find('[data-testid="macro-nome"]').classes()).toEqual(
      expect.arrayContaining(['text-[13px]', 'font-medium'])
    );
    expect(l.find('[data-testid="macro-resumo"]').text()).toBe(
      'Enviar mensagem + Adicionar etiqueta: sem-documentacao'
    );
  });

  it('buscar filtra pelo nome sem acento; sem resultado mostra "Nenhuma macro"', async () => {
    const { w } = montar();
    await abrir(w);
    const busca = w.find('[data-testid="macros-busca"]');
    await busca.setValue('solicitacao');
    expect(linhas(w)).toHaveLength(1);
    await busca.setValue('zzz');
    expect(linhas(w)).toHaveLength(0);
    expect(w.text()).toContain('Nenhuma macro');
  });

  it('macro sem mensagem ao cliente roda direto nesta conversa, avisa e fecha', async () => {
    const { w, exec } = montar();
    await abrir(w);
    await linhas(w)[2].trigger('click');
    await flushPromises();
    expect(w.find('dialog').exists()).toBe(false);
    expect(exec).toHaveBeenCalledWith(expect.anything(), {
      macroId: 2,
      conversationIds: [42],
    });
    expect(useAlert).toHaveBeenCalledWith('Macro executada com sucesso');
    expect(w.find('[data-testid="macros-menu"]').exists()).toBe(false);
  });

  it('macro com "Enviar mensagem": confirma mostrando o texto, foco no Cancelar, e só roda no "Enviar ao cliente"', async () => {
    const { w, exec } = montar({
      macros: [
        {
          id: 5,
          name: 'Pedir documentos',
          actions: [
            {
              action_name: 'send_message',
              action_params: ['Oi! Pode mandar o RG?'],
            },
            { action_name: 'add_label', action_params: ['sem-documentacao'] },
          ],
        },
      ],
    });
    await abrir(w);
    await linhas(w)[0].trigger('click');
    await flushPromises();
    expect(exec).not.toHaveBeenCalled();
    const janela = w.find('dialog');
    expect(janela.text()).toContain('Oi! Pode mandar o RG?');
    expect(janela.text()).toContain('Pedir documentos');
    expect(document.activeElement).toBe(
      w.find('[data-testid="confirm-modal-cancel"]').element
    );
    const enviar = w.find('[data-testid="confirm-modal-confirm"]');
    expect(enviar.text()).toBe('Enviar ao cliente');
    await enviar.trigger('click');
    await flushPromises();
    expect(exec).toHaveBeenCalledTimes(1);
    expect(exec).toHaveBeenCalledWith(expect.anything(), {
      macroId: 5,
      conversationIds: [42],
    });
    expect(w.find('[data-testid="macros-menu"]').exists()).toBe(false);
  });

  it('enquanto roda, a linha da macro mostra o carregando no lugar do raio', async () => {
    let soltar;
    const execute = vi.fn(
      () =>
        new Promise(r => {
          soltar = r;
        })
    );
    const { w } = montar({ execute });
    await abrir(w);
    await linhas(w)[2].trigger('click');
    await nextTick();
    expect(linhas(w)[2].find('[data-testid="macro-rodando"]').exists()).toBe(
      true
    );
    expect(linhas(w)[0].find('[data-testid="macro-rodando"]').exists()).toBe(
      false
    );
    soltar({});
    await flushPromises();
  });

  it('Cancelar na confirmação não manda nada e mantém o menu', async () => {
    const { w, exec } = montar();
    await abrir(w);
    await linhas(w)[0].trigger('click');
    await w.find('[data-testid="confirm-modal-cancel"]').trigger('click');
    await flushPromises();
    expect(exec).not.toHaveBeenCalled();
    expect(w.find('dialog').exists()).toBe(false);
    expect(w.find('[data-testid="macros-menu"]').exists()).toBe(true);
  });

  it('falha na execução avisa o erro e mantém o menu', async () => {
    const { w } = montar({
      execute: vi.fn(async () => {
        throw new Error('x');
      }),
    });
    await abrir(w);
    await linhas(w)[2].trigger('click');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith(macrosJson.MACROS.ERROR);
  });

  it('sem macros: texto MACROS.LIST.404 e o link de criar', async () => {
    const { w } = montar({ macros: [] });
    await abrir(w);
    expect(w.text()).toContain('Nenhuma macro encontrada');
    const links = w.findAllComponents(RouterLinkStub);
    expect(links.some(l => l.text() === 'Adicionar uma nova macro')).toBe(true);
  });
});
