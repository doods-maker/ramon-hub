import { withFullI18n } from 'test-i18n';
import { mount, flushPromises } from '@vue/test-utils';
import RamonFluxosAPI from 'dashboard/api/ramonFluxos';
import { useRoute } from 'vue-router';
import Editor from '../Editor.vue';
import PainelPasso from '../PainelPasso.vue';
import { oferecerDesfazer } from 'dashboard/routes/dashboard/ramon/components/AvisoDesfazer.vue';

withFullI18n();

vi.mock(
  'dashboard/routes/dashboard/ramon/components/AvisoDesfazer.vue',
  () => ({
    default: {},
    oferecerDesfazer: vi.fn(),
  })
);

vi.mock('vue-router', async () => {
  const { reactive } = await import('vue');
  const rota = reactive({ params: { fluxoId: '5' } });
  return {
    useRoute: () => rota,
    useRouter: () => ({ push: vi.fn() }),
    onBeforeRouteLeave: vi.fn(),
  };
});
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params, query) => ({ name, params, query }),
  }),
}));
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: vi.fn() }),
  useMapGetter: () => ({ value: [{ id: 1 }] }),
}));
vi.mock('dashboard/api/ramonFluxos', () => ({
  default: {
    show: vi.fn(),
    execucoes: vi.fn(),
    update: vi.fn(),
    publicar: vi.fn(),
  },
}));

const SISTEMA = {
  id: 5,
  nome: 'Cadência de retomada',
  origem: 'sistema',
  sistema_chave: 'cadencia',
  descricao: 'No código: Ramon::DailyFollowUpJob (todo dia às 11:00)',
  alcance: 'fala_com_cliente',
  grupo: 'leads_conversas',
  fixa: true,
  ativo: false,
  versao: null,
  versoes: [],
  rascunho: {
    nos: [
      {
        id: 'n1',
        tipo: 'gatilho',
        config: { tipo: 'manual' },
        posicao: { x: 0, y: 0 },
      },
    ],
    setas: [],
  },
  ficha: {
    o_que_faz: 'Prepara rascunhos de retomada.',
    quando: 'Todo dia às 11:00.',
    o_que_mexe: ['Notas do lead.'],
    travas: ['Até 15 por dia.'],
    por_que: 'Porque sim.',
    mudar: {
      pedido: 'Peça ao Claude.',
      arquivos: ['app/x.rb'],
      impacto: 'Nenhum.',
    },
    fluxos: [],
  },
};

describe('Editor — desenho do sistema', () => {
  it('mostra Como roda hoje, o selo e volta para a aba do sistema', async () => {
    RamonFluxosAPI.show.mockResolvedValue({ data: SISTEMA });
    RamonFluxosAPI.execucoes.mockResolvedValue({ data: { payload: [] } });
    const wrapper = mount(Editor, {
      global: {
        stubs: {
          Quadro: true,
          RouterLink: {
            name: 'RouterLink',
            template: '<a><slot /></a>',
            props: ['to'],
          },
        },
      },
    });
    await flushPromises();

    const descricao = wrapper.get('[data-testid="sistema-descricao"]');
    expect(descricao.text()).toContain(
      'How it runs in code (technical details)'
    );
    expect(descricao.text()).toContain('Ramon::DailyFollowUpJob');
    expect(wrapper.get('[data-testid="sistema-alcance"]').text()).toContain(
      'talks to the client'
    );
    expect(wrapper.text()).not.toContain('Versions');
    expect(wrapper.text()).not.toContain('Test with a lead');
    expect(wrapper.findComponent({ name: 'RouterLink' }).props('to')).toEqual({
      name: 'captain_automacoes_index',
      params: {},
      query: { aba: 'sistema' },
    });
    expect(RamonFluxosAPI.update).not.toHaveBeenCalled();
    expect(wrapper.get('[data-testid="ficha-o-que-faz"]').text()).toContain(
      'Prepara rascunhos de retomada.'
    );
  });

  it('trocar de fluxo pela rota (Abrir o fluxo) recarrega o editor', async () => {
    RamonFluxosAPI.show.mockResolvedValue({ data: SISTEMA });
    RamonFluxosAPI.execucoes.mockResolvedValue({ data: { payload: [] } });
    mount(Editor, {
      global: {
        stubs: { Quadro: true, RouterLink: { template: '<a><slot /></a>' } },
      },
    });
    await flushPromises();
    RamonFluxosAPI.show.mockClear();
    useRoute().params.fluxoId = '9';
    await flushPromises();
    expect(RamonFluxosAPI.show).toHaveBeenCalledWith(9); // useFluxoEditor.carregar(id) → RamonFluxosAPI.show(id)
    useRoute().params.fluxoId = '5';
    await flushPromises();
  });

  it('fluxo do usuário: Versões e Testar com um lead presentes; Voltar vai à lista sem aba', async () => {
    RamonFluxosAPI.show.mockResolvedValue({
      data: {
        ...SISTEMA,
        origem: 'usuario',
        sistema_chave: null,
        versoes: [],
        alcance: null,
      },
    });
    RamonFluxosAPI.execucoes.mockResolvedValue({ data: { payload: [] } });
    const wrapper = mount(Editor, {
      global: {
        stubs: {
          Quadro: true,
          RouterLink: {
            name: 'RouterLink',
            template: '<a><slot /></a>',
            props: ['to'],
          },
        },
      },
    });
    await flushPromises();

    expect(wrapper.find('[aria-label="Versions"]').exists()).toBe(true);
    expect(
      wrapper.get('[data-testid="editor-testar"]').attributes('title')
    ).toBe('Test with a lead…');
    expect(wrapper.find('[data-testid="sistema-descricao"]').exists()).toBe(
      false
    );
    expect(wrapper.findComponent({ name: 'RouterLink' }).props('to')).toEqual({
      name: 'captain_automacoes_index',
      params: {},
      query: {},
    });
  });
});

describe('Editor — fluxo do usuário (pele LiderHub)', () => {
  const USUARIO = {
    ...SISTEMA,
    origem: 'usuario',
    sistema_chave: null,
    alcance: null,
    fixa: false,
    versao: 3,
    ativo: true,
    limite_dia: 20,
    hoje: 7,
    versoes: [],
  };
  const montarEditor = async fluxo => {
    RamonFluxosAPI.show.mockResolvedValue({ data: fluxo });
    const w = mount(Editor, {
      global: {
        stubs: {
          Quadro: true,
          RouterLink: {
            name: 'RouterLink',
            template: '<a><slot /></a>',
            props: ['to'],
          },
        },
      },
    });
    await flushPromises();
    return w;
  };
  beforeEach(() =>
    RamonFluxosAPI.execucoes.mockResolvedValue({ data: { payload: [] } })
  );
  it('desligada: rótulo "Desligada", faixa de 40 com "Ligar" que liga na hora, quadro a 50%', async () => {
    RamonFluxosAPI.update.mockResolvedValue({ data: { ativo: true } });
    const w = await montarEditor({
      ...USUARIO,
      ativo: false,
      gatilho_tipo: 'contrato_assinado',
    });
    expect(w.text()).toContain('Off');
    const faixa = w.get('[data-testid="faixa-desligada"]');
    expect(faixa.text()).toContain('Off — nothing will run.');
    expect(faixa.classes()).toEqual(
      expect.arrayContaining(['h-10', 'bg-n-sunken'])
    );
    expect(w.get('[data-testid="editor-quadro"]').classes()).toContain(
      'opacity-50'
    );
    await faixa.get('button').trigger('click');
    expect(RamonFluxosAPI.update).toHaveBeenCalledWith(5, { ativo: true });
  });
  it('ligada ou nunca publicada: sem faixa', async () => {
    expect(
      (await montarEditor(USUARIO))
        .find('[data-testid="faixa-desligada"]')
        .exists()
    ).toBe(false);
    expect(
      (await montarEditor({ ...USUARIO, versao: null, ativo: false }))
        .find('[data-testid="faixa-desligada"]')
        .exists()
    ).toBe(false);
  });
  it('sem passo selecionado: Execuções recentes com ✓/✗, resumo e hora em mono', async () => {
    RamonFluxosAPI.execucoes.mockResolvedValue({
      data: {
        payload: [
          {
            id: 1,
            status: 'falhou',
            alvo_nome: 'Gilmar Souza',
            created_at: '2026-12-04T18:20:00Z',
            trilha: [
              { no: 'n1', tipo: 'gatilho' },
              { no: 'n2', tipo: 'mover_etapa', erro: true },
            ],
          },
          {
            id: 2,
            status: 'concluida',
            alvo_nome: 'Edson Ramos',
            created_at: '2026-12-02T16:31:00Z',
            trilha: [1, 2, 3, 4, 5].map(i => ({ no: `n${i}`, tipo: 'x' })),
          },
        ],
      },
    });
    const w = await montarEditor(USUARIO);
    const [falhou, ok] = w.findAll('[data-testid="execucao-recente"]');
    expect(falhou.text()).toContain('Gilmar Souza');
    expect(falhou.text()).toContain('Failed at');
    expect(falhou.find('.i-lucide-circle-x').exists()).toBe(true);
    expect(ok.text()).toContain('Done · 5 steps');
    expect(ok.get('time').classes()).toContain('font-mono');
  });

  describe('desfazer (IA-05)', () => {
    const DOIS_PASSOS = {
      nos: [
        ...SISTEMA.rascunho.nos,
        {
          id: 'n2',
          tipo: 'nota_privada',
          config: { texto: 'oi' },
          posicao: { x: 0, y: 140 },
        },
      ],
      setas: [{ de: 'n1', saida: 's', para: 'n2' }],
    };
    const passos = w => w.vm.$.setupState.nodes.map(n => n.id);
    beforeEach(() => oferecerDesfazer.mockReset());

    it('passo apagado: o aviso oferece Desfazer, que traz o passo de volta', async () => {
      const w = await montarEditor({ ...USUARIO, rascunho: DOIS_PASSOS });
      w.findComponent({ name: 'Quadro' }).vm.$emit('excluir', 'n2');
      await flushPromises();
      expect(passos(w)).toEqual(['n1']);
      expect(oferecerDesfazer).toHaveBeenCalledWith(
        'Step deleted',
        expect.any(Function)
      );
      oferecerDesfazer.mock.calls[0][1]();
      await flushPromises();
      expect(passos(w)).toEqual(['n1', 'n2']);
    });

    it('Versões: "Voltar à versão publicada" troca o desenho e oferece Desfazer', async () => {
      const w = await montarEditor({
        ...USUARIO,
        rascunho: DOIS_PASSOS,
        publicada: SISTEMA.rascunho,
      });
      await w.get('[aria-label="Versions"]').trigger('click');
      expect(
        w.get('[data-testid="versoes-desfazer"]').attributes()
      ).toHaveProperty('disabled');
      await w.get('[data-testid="versoes-voltar-publicada"]').trigger('click');
      await flushPromises();
      expect(passos(w)).toEqual(['n1']);
      expect(oferecerDesfazer).toHaveBeenCalledWith(
        'Draft replaced by v3',
        expect.any(Function)
      );
      oferecerDesfazer.mock.calls[0][1]();
      await flushPromises();
      expect(passos(w)).toEqual(['n1', 'n2']);
    });
  });

  it('cabeçalho: v3, Rascunho, Só admin, Ativa, Versões (ícone), Testar, Salvo, Publicar v4 — sem Salvar e sem Excluir', async () => {
    const w = await montarEditor(USUARIO);
    ['v3', 'Draft', 'Admins only', 'On', 'Saved', 'Publish v4'].forEach(t =>
      expect(w.text()).toContain(t)
    );
    expect(w.find('[aria-label="Versions"]').exists()).toBe(true);
    expect(w.get('[data-testid="editor-testar"]').attributes('title')).toBe(
      'Test with a lead…'
    );
    expect(w.findAll('button').some(b => b.text() === 'Save')).toBe(false);
    expect(w.find('[title="Delete flow"]').exists()).toBe(false);
    expect(w.get('[role="status"]').attributes('title')).toBe(
      'The editor saves on its own after every change'
    );
  });

  it('nunca publicado com erro: "Nunca publicado", chave travada com "Corrija 1 passo", Publicar desabilitado; o clique vai ao passo', async () => {
    const w = await montarEditor({
      ...USUARIO,
      versao: null,
      ativo: false,
      rascunho: {
        nos: [
          {
            id: 'n1',
            tipo: 'gatilho',
            config: { tipo: 'manual' },
            posicao: { x: 0, y: 0 },
          },
          {
            id: 'n2',
            tipo: 'mover_etapa',
            config: {},
            posicao: { x: 0, y: 196 },
          },
        ],
        setas: [{ de: 'n1', saida: 's', para: 'n2' }],
      },
    });
    expect(w.text()).toContain('Never published');
    expect(w.get('[role="switch"]').attributes('disabled')).toBeDefined();
    const motivo = w.get('[data-testid="chave-motivo"]');
    expect(motivo.text()).toBe('Fix 1 step');
    expect(w.get('[role="switch"]').attributes('aria-describedby')).toBe(
      motivo.attributes('id')
    );
    const publicar = w.get('[data-testid="editor-publicar"]');
    expect(publicar.attributes('disabled')).toBeDefined();
    expect(publicar.attributes('title')).toBe(
      'Before publishing, fix: 1 step marked in red on the board.'
    );
    expect(motivo.attributes('title')).toBe(
      'To turn it on, fix 1 step marked in red on the board and publish. Click to go there.'
    );
    await motivo.trigger('click');
    expect(w.findComponent({ name: 'Quadro' }).props('selecionado')).toBe('n2');
  });

  it('nome longo: encolhe até 96 e trunca, com o nome inteiro no title; Testar, Salvo e Publicar nunca encolhem', async () => {
    const nome =
      'Contrato assinado: pedir documentos do auxílio-acidente e avisar a advogada responsável';
    const w = await montarEditor({ ...USUARIO, nome });
    const input = w.get('[aria-label="Flow name"]');
    expect(input.attributes('title')).toBe(nome);
    expect(input.classes()).toEqual(
      expect.arrayContaining([
        'min-w-[96px]',
        'max-w-[380px]',
        'truncate',
        '[field-sizing:content]',
      ])
    );
    ['editor-testar', 'editor-publicar'].forEach(id =>
      expect(w.get(`[data-testid="${id}"]`).classes()).toEqual(
        expect.arrayContaining(['shrink-0', 'whitespace-nowrap'])
      )
    );
    expect(w.get('[role="status"]').classes()).toEqual(
      expect.arrayContaining(['shrink-0', 'whitespace-nowrap'])
    );
  });
  it('Limite por dia salva na hora (só limite_dia), sem publicar', async () => {
    RamonFluxosAPI.update.mockClear();
    RamonFluxosAPI.publicar.mockClear();
    RamonFluxosAPI.update.mockResolvedValue({ data: { limite_dia: 30 } });
    const w = await montarEditor(USUARIO);
    w.findComponent({ name: 'Quadro' }).vm.$emit('selecionar', 'n1');
    await flushPromises();
    const campo = w.get('[data-testid="limite-dia"]');
    await campo.setValue('30'); // setValue já dispara input + change
    await flushPromises();
    expect(RamonFluxosAPI.update).toHaveBeenCalledTimes(1);
    expect(RamonFluxosAPI.update).toHaveBeenCalledWith(5, { limite_dia: 30 });
    expect(RamonFluxosAPI.publicar).not.toHaveBeenCalled();
  });
  it('Limite por dia: se o save falha, o campo volta ao valor salvo', async () => {
    RamonFluxosAPI.update.mockReset();
    RamonFluxosAPI.update.mockRejectedValue(new Error('422'));
    const w = await montarEditor(USUARIO);
    w.findComponent({ name: 'Quadro' }).vm.$emit('selecionar', 'n1');
    await flushPromises();
    const campo = w.get('[data-testid="limite-dia"]');
    await campo.setValue('30');
    await flushPromises();
    expect(RamonFluxosAPI.update).toHaveBeenCalledWith(5, { limite_dia: 30 });
    expect(w.get('[data-testid="limite-dia"]').element.value).toBe('20');
  });
  it('Limite por dia: falha ao salvar não remonta o painel (só o campo)', async () => {
    RamonFluxosAPI.update.mockReset();
    RamonFluxosAPI.update.mockRejectedValue(new Error('422'));
    const w = await montarEditor(USUARIO);
    w.findComponent({ name: 'Quadro' }).vm.$emit('selecionar', 'n1');
    await flushPromises();
    const uid = w.findComponent(PainelPasso).vm.$.uid;
    await w.get('[data-testid="limite-dia"]').setValue('30');
    await flushPromises();
    expect(w.findComponent(PainelPasso).vm.$.uid).toBe(uid);
  });
  it('ao desligar o fluxo o editor fica sem passo selecionado', async () => {
    RamonFluxosAPI.update.mockReset();
    RamonFluxosAPI.update.mockResolvedValue({ data: { ativo: false } });
    const w = await montarEditor({
      ...USUARIO,
      gatilho_tipo: 'contrato_assinado',
    });
    w.findComponent({ name: 'Quadro' }).vm.$emit('selecionar', 'n1');
    await flushPromises();
    expect(w.findComponent(PainelPasso).exists()).toBe(true);
    w.findComponent({ name: 'Chave' }).vm.$emit('update:modelValue', false);
    await flushPromises();
    expect(w.find('[data-testid="faixa-desligada"]').exists()).toBe(true);
    expect(w.findComponent(PainelPasso).exists()).toBe(false);
  });
  it('execução que falhou: o resumo usa o nome do nó no quadro (nome dado ou campo da condição)', async () => {
    RamonFluxosAPI.execucoes.mockResolvedValue({
      data: {
        payload: [
          {
            id: 1,
            status: 'falhou',
            trilha: [{ no: 'n2', tipo: 'se', erro: true }],
          },
          {
            id: 2,
            status: 'falhou',
            trilha: [{ no: 'n3', tipo: 'se', erro: true }],
          },
        ],
      },
    });
    const campo = { campo: 'etapa', operador: 'igual', valor: 'x' };
    const w = await montarEditor({
      ...USUARIO,
      rascunho: {
        nos: [
          ...USUARIO.rascunho.nos,
          {
            id: 'n2',
            tipo: 'se',
            config: { rotulo: 'Cadastro ok?', condicoes: [campo] },
            posicao: { x: 0, y: 0 },
          },
          {
            id: 'n3',
            tipo: 'se',
            config: { condicoes: [campo] },
            posicao: { x: 0, y: 0 },
          },
        ],
        setas: [],
      },
    });
    const [nomeDado, doCampo] = w.findAll('[data-testid="execucao-recente"]');
    expect(nomeDado.text()).toContain('Failed at Cadastro ok?');
    expect(doCampo.text()).toContain('Failed at Stage');
  });
});
