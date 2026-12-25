import { withFullI18n } from 'test-i18n';
import { reactive, nextTick } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import RamonFluxosAPI from 'dashboard/api/ramonFluxos';
import Lista from '../Lista.vue';

withFullI18n();

const push = vi.fn();
const replace = vi.fn();
const rota = reactive({ query: {} });
vi.mock('vue-router', () => ({
  useRouter: () => ({ push, replace }),
  useRoute: () => rota,
}));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params, query) => ({ name, params, query }),
  }),
}));
vi.mock('dashboard/api/ramonFluxos', () => ({
  default: {
    get: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    execucoes: vi.fn(),
    delete: vi.fn(),
  },
}));

const FLUXO = {
  id: 1,
  nome: 'Pós-contrato',
  gatilho_tipo: 'lead_mudou_etapa',
  ativo: true,
  limite_dia: 20,
  origem: 'usuario',
  versao: 3,
  editado_em: '2026-10-04T12:00:00Z',
  hoje: 3,
  esperando: 8,
  falharam_24h: 0,
  ultima_em: null,
};
// do sistema (B3): desligado, sem versão, em grupo; "Hoje" vem do código (null = sem contador)
const SISTEMA = {
  ...FLUXO,
  id: 3,
  nome: 'Cadência de retomada',
  descricao:
    'No código: Ramon::DailyFollowUpJob (todo dia às 11:00)\n\nO desenho não consegue mostrar: o teto de 15 por dia',
  resumo: 'Todo dia às 11h, prepara rascunhos de retomada para leads parados.',
  gatilho_tipo: 'lead_parado',
  ativo: false,
  limite_dia: 15,
  origem: 'sistema',
  sistema_chave: 'cadencia',
  grupo: 'leads_conversas',
  versao: null,
  hoje: 2,
  esperando: 0,
};

describe('Lista de automações', () => {
  beforeEach(() => {
    rota.query = {};
    push.mockClear();
    RamonFluxosAPI.get.mockClear();
    RamonFluxosAPI.execucoes.mockReset();
    RamonFluxosAPI.get.mockResolvedValue({
      data: {
        payload: [
          FLUXO,
          {
            ...FLUXO,
            id: 2,
            nome: 'Rascunho',
            ativo: false,
            versao: null,
            gatilho_tipo: null,
            falharam_24h: 1,
          },
          SISTEMA,
          {
            ...SISTEMA,
            id: 4,
            nome: 'Resumo do dia',
            sistema_chave: 'resumo_do_dia',
            descricao: 'No código: Ramon::DailyDigestJob',
            gatilho_tipo: 'relogio',
            gatilho_rotulo: 'Todo dia às 08:00 (1 vez por conta)',
            grupo: 'rotinas_relatorios',
            limite_dia: null,
            hoje: null,
          },
          {
            ...SISTEMA,
            id: 5,
            nome: 'Avisos do Painel do Cliente',
            sistema_chave: 'avisos_painel',
            descricao:
              'No código: Ramon::PortalAvisosJob — DESLIGADO até o Eduardo aprovar os textos',
            gatilho_tipo: 'relogio',
            grupo: 'painel_cliente',
            alcance: 'fala_com_cliente',
            limite_dia: null,
            hoje: null,
          },
        ],
        resumo: {
          ligados: 1,
          total: 2,
          hoje: 3,
          esperando: 8,
          falharam_24h: 1,
        },
      },
    });
    RamonFluxosAPI.update.mockResolvedValue({ data: {} });
  });

  it('mostra os 4 números e só "Meus fluxos" (sem os do sistema)', async () => {
    const wrapper = mount(Lista);
    await flushPromises();
    expect(wrapper.findAll('[data-testid="fluxo-linha"]')).toHaveLength(2);
    expect(wrapper.find('[data-testid="fluxos-resumo"]').text()).toContain('1');
    expect(wrapper.get('[data-testid="fluxo-hoje"]').text()).toBe('3');
    expect(wrapper.get('[data-testid="fluxo-status"]').text()).toBe('On');
    expect(wrapper.find('[data-testid="sistema-linha"]').exists()).toBe(false);
  });

  it('"Falharam 24h" leva ao Histórico → Automações já filtrado (IA-10)', async () => {
    const wrapper = mount(Lista, {
      global: {
        stubs: {
          RouterLink: {
            props: ['to'],
            template: '<a :data-to="JSON.stringify(to)"><slot /></a>',
          },
        },
      },
    });
    await flushPromises();
    const card = wrapper.get('[data-testid="fluxos-numero-falharam_24h"]');
    expect(JSON.parse(card.attributes('data-to'))).toMatchObject({
      name: 'captain_execucoes_automacoes',
      query: { status: 'falhou', periodo: '24h' },
    });
    expect(
      wrapper.get('[data-testid="fluxos-numero-hoje"]').element.tagName
    ).toBe('DIV');
  });

  it('carregando: esqueleto no lugar dos números e da tabela; "nenhum fluxo" só depois da resposta (IA-04)', async () => {
    let soltar;
    const resposta = await RamonFluxosAPI.get();
    RamonFluxosAPI.get.mockReturnValueOnce(
      new Promise(r => {
        soltar = () => r(resposta);
      })
    );
    const wrapper = mount(Lista);
    await flushPromises();
    expect(
      wrapper.findAll('[data-testid="fluxos-numero-carregando"]')
    ).toHaveLength(4);
    expect(wrapper.find('[data-testid="fluxos-carregando"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-testid="fluxos-vazio"]').exists()).toBe(false);
    soltar();
    await flushPromises();
    expect(wrapper.find('[data-testid="fluxos-carregando"]').exists()).toBe(
      false
    );
    expect(wrapper.findAll('[data-testid="fluxo-linha"]')).toHaveLength(2);
  });

  it('recarregar que falha mantém a lista e avisa com "Tentar de novo"', async () => {
    const wrapper = mount(Lista);
    await flushPromises();
    RamonFluxosAPI.get.mockRejectedValueOnce(new Error('rede'));
    await wrapper
      .find('[data-testid="fluxo-linha"] [role="switch"]')
      .trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-testid="fluxo-linha"]')).toHaveLength(2);
    await wrapper.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="aviso-falha"]').exists()).toBe(false);
  });

  it('sem limite: Hoje mostra só o número, sem title', async () => {
    RamonFluxosAPI.get.mockResolvedValue({
      data: {
        payload: [{ ...FLUXO, limite_dia: null }],
        resumo: {},
      },
    });
    const wrapper = mount(Lista);
    await flushPromises();
    const hoje = wrapper.get('[data-testid="fluxo-hoje"]');
    expect(hoje.text()).toBe('3');
    expect(hoje.attributes('title')).toBeUndefined();
  });

  it('cabeçalho: título, busca e "Novo fluxo"', async () => {
    const w = mount(Lista);
    await flushPromises();
    expect(
      w.get('[data-testid="busca-fluxos"]').attributes('placeholder')
    ).toBe('Search flow…');
    expect(w.text()).toContain('New flow');
  });

  it('busca filtra por nome, sem acento nem caixa', async () => {
    const w = mount(Lista);
    await flushPromises();
    await w.get('[data-testid="busca-fluxos"]').setValue('POS-CONTR');
    expect(w.findAll('[data-testid="fluxo-linha"]')).toHaveLength(1);
  });

  it('colunas Fluxo · Gatilho · Status · Última execução · Hoje; sem Esperando', async () => {
    const w = mount(Lista);
    await flushPromises();
    const ths = w.findAll('thead th').map(th => th.text());
    expect(ths).toEqual(
      expect.arrayContaining(['Flow', 'Trigger', 'Status', 'Last run', 'Today'])
    );
    expect(ths).not.toContain('Waiting');
  });

  it('status: Ligada / Erro com o motivo no title', async () => {
    const w = mount(Lista);
    await flushPromises();
    const [ok, falhou] = w.findAll('[data-testid="fluxo-status"]');
    expect(ok.text()).toBe('On');
    expect(falhou.text()).toBe('Error');
    expect(falhou.attributes('title')).toBe('1 run(s) failed in the last 24 h');
  });

  it('Hoje: só o número; o limite vai para o title', async () => {
    const w = mount(Lista);
    await flushPromises();
    const hoje = w.get('[data-testid="fluxo-hoje"]');
    expect(hoje.text()).toBe('3');
    expect(hoje.attributes('title')).toBe('Today: 3 of 20');
  });

  it('última execução: "Nunca rodou" em sans; falha recente "hh:mm · falhou" em perigo', async () => {
    RamonFluxosAPI.get.mockResolvedValue({
      data: {
        payload: [
          { ...FLUXO, ultima_em: null },
          {
            ...FLUXO,
            id: 2,
            nome: 'B',
            falharam_24h: 1,
            ultima_em: new Date().toISOString(),
          },
        ],
        resumo: {},
      },
    });
    const w = mount(Lista);
    await flushPromises();
    const [nunca, falhou] = w.findAll('[data-testid="fluxo-ultima"]');
    expect(nunca.text()).toBe('Never ran');
    expect(nunca.classes()).not.toContain('font-mono');
    expect(falhou.text()).toContain('· failed');
    expect(falhou.classes()).toContain('text-[rgb(var(--ramon-perigo-texto))]');
  });

  it('linha de fluxo com falha abre a última execução que falhou', async () => {
    RamonFluxosAPI.execucoes.mockResolvedValue({
      data: { payload: [{ id: 88, status: 'falhou', ensaio: false }] },
    });
    const w = mount(Lista);
    await flushPromises();
    await w.findAll('[data-testid="fluxo-linha"]')[1].trigger('click');
    await flushPromises();
    expect(RamonFluxosAPI.execucoes).toHaveBeenCalledWith(2, {
      status: 'falhou',
    });
    expect(push).toHaveBeenCalledWith({
      name: 'captain_automacoes_execucao',
      params: { fluxoId: 2, execId: 88 },
    });
  });

  it('com falha mas sem execução real (ou erro da API) cai no editor', async () => {
    RamonFluxosAPI.execucoes.mockRejectedValue(new Error('500'));
    const w = mount(Lista);
    await flushPromises();
    await w.findAll('[data-testid="fluxo-linha"]')[1].trigger('click');
    await flushPromises();
    expect(push).toHaveBeenCalledWith({
      name: 'captain_automacoes_editor',
      params: { fluxoId: 2 },
    });
  });

  it('⋯: "Abrir o editor" e "Excluir fluxo" com confirmação', async () => {
    RamonFluxosAPI.delete.mockResolvedValue({});
    const w = mount(Lista);
    await flushPromises();
    await w.get('[aria-label="Options for Pós-contrato"]').trigger('click');
    expect(w.text()).toContain('Open the editor');
    await w
      .findAll('button')
      .find(b => b.text() === 'Delete flow')
      .trigger('click');
    await w.findComponent({ name: 'ConfirmModal' }).vm.$emit('confirm');
    await flushPromises();
    expect(RamonFluxosAPI.delete).toHaveBeenCalledWith(1);
    expect(RamonFluxosAPI.get).toHaveBeenCalledTimes(2);
  });

  it('trocar de aba escreve ?aba=sistema na URL e "Meus" a tira', async () => {
    rota.query = { x: '1' };
    const wrapper = mount(Lista);
    await flushPromises();
    await wrapper.find('[data-testid="aba-sistema"]').trigger('click');
    expect(replace).toHaveBeenLastCalledWith({
      query: { x: '1', aba: 'sistema' },
    });
    await wrapper.find('[data-testid="aba-meus"]').trigger('click');
    expect(replace).toHaveBeenLastCalledWith({ query: { x: '1' } });
  });

  it('clicar na linha abre o editor', async () => {
    const wrapper = mount(Lista);
    await flushPromises();
    await wrapper.find('[data-testid="fluxo-linha"]').trigger('click');
    expect(push).toHaveBeenCalledWith({
      name: 'captain_automacoes_editor',
      params: { fluxoId: 1 },
    });
  });

  it('a chave liga/desliga sem abrir o editor', async () => {
    const wrapper = mount(Lista);
    await flushPromises();
    await wrapper
      .find('[data-testid="fluxo-linha"] [role="switch"]')
      .trigger('click');
    expect(RamonFluxosAPI.update).toHaveBeenCalledWith(1, { ativo: false });
    expect(push).not.toHaveBeenCalled();
  });

  it('fluxo nunca publicado: chave desabilitada; erro ao ligar avisa e recarrega', async () => {
    const wrapper = mount(Lista);
    await flushPromises();
    const [publicado, rascunho] = wrapper.findAll(
      '[data-testid="fluxo-linha"] [role="switch"]'
    );
    expect(rascunho.attributes('disabled')).toBeDefined();
    RamonFluxosAPI.update.mockRejectedValueOnce(new Error('422'));
    RamonFluxosAPI.get.mockClear();
    await publicado.trigger('click');
    await flushPromises();
    expect(RamonFluxosAPI.get).toHaveBeenCalled();
  });

  it('aba Do sistema: explica, só os do sistema, sem chave nem números; "—" sem contador; clicar abre o desenho', async () => {
    const wrapper = mount(Lista);
    await flushPromises();
    await wrapper.find('[data-testid="aba-sistema"]').trigger('click');
    expect(wrapper.find('[data-testid="sistema-explica"]').exists()).toBe(true);
    const linhas = wrapper.findAll('[data-testid="sistema-linha"]');
    expect(linhas).toHaveLength(3);
    expect(linhas[0].text()).toContain(
      'Todo dia às 11h, prepara rascunhos de retomada para leads parados.'
    );
    expect(linhas[0].text()).not.toContain('No código');
    expect(linhas[0].text()).not.toContain('Ramon::');
    expect(linhas[0].text()).not.toContain('O desenho não consegue');
    expect(linhas[0].text()).toContain('2 / 15');
    expect(linhas[2].text()).toContain('—');
    expect(linhas[2].text()).toContain('Todo dia às 08:00 (1 vez por conta)');
    expect(wrapper.find('[role="switch"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="fluxos-resumo"]').exists()).toBe(false);
    await linhas[0].trigger('click');
    expect(push).toHaveBeenCalledWith({
      name: 'captain_automacoes_editor',
      params: { fluxoId: 3 },
    });
  });

  it('Do sistema em grupos, na ordem da tela; selo em quem fala com o cliente', async () => {
    rota.query = { aba: 'sistema' };
    const wrapper = mount(Lista);
    await flushPromises();
    const grupos = wrapper
      .findAll('[data-testid^="sistema-grupo-"]')
      .map(g => g.attributes('data-testid'));
    expect(grupos).toEqual([
      'sistema-grupo-leads_conversas',
      'sistema-grupo-painel_cliente',
      'sistema-grupo-rotinas_relatorios',
    ]);
    const selos = wrapper.findAll('[data-testid="sistema-alcance"]');
    expect(selos).toHaveLength(1);
    expect(selos[0].text()).toContain('talks to the client');
    expect(
      wrapper.find('[data-testid="sistema-grupo-painel_cliente"]').text()
    ).toContain('Avisos do Painel do Cliente');
  });

  it('?aba=sistema (volta do desenho do sistema) abre direto na aba Do sistema', async () => {
    rota.query = { aba: 'sistema' };
    const wrapper = mount(Lista);
    await flushPromises();
    expect(wrapper.findAll('[data-testid="sistema-linha"]')).toHaveLength(3);
    expect(wrapper.find('[data-testid="fluxo-linha"]').exists()).toBe(false);
  });

  it('a aba segue a URL quando ?aba muda sem remontar', async () => {
    rota.query = { aba: 'sistema' };
    const wrapper = mount(Lista);
    await flushPromises();
    expect(wrapper.findAll('[data-testid="sistema-linha"]')).toHaveLength(3);
    rota.query = {};
    await nextTick();
    expect(wrapper.find('[data-testid="sistema-linha"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="fluxo-linha"]').exists()).toBe(true);
  });
  it('fluxo em sombra tem selo próprio', async () => {
    RamonFluxosAPI.get.mockResolvedValue({
      data: { payload: [{ ...FLUXO, modo: 'sombra' }], resumo: {} },
    });
    const wrapper = mount(Lista);
    await flushPromises();
    expect(wrapper.get('[data-testid="fluxo-status"]').text()).toBe(
      'In shadow'
    );
  });

  it('Do sistema: regra fixa ganha o selo próprio no lugar de "roda no código"', async () => {
    rota.query = { aba: 'sistema' };
    RamonFluxosAPI.get.mockResolvedValue({
      data: {
        payload: [
          {
            ...SISTEMA,
            id: 7,
            nome: 'Histórico do lead',
            sistema_chave: 'historico_do_lead',
            fixa: true,
          },
          SISTEMA,
        ],
        resumo: {},
      },
    });
    const wrapper = mount(Lista);
    await flushPromises();
    const fixas = wrapper.findAll('[data-testid="sistema-fixa"]');
    expect(fixas).toHaveLength(1);
    expect(fixas[0].text()).toContain('fixed rule (stays in code)');
    expect(wrapper.get('[data-testid="sistema-no-fluxo"]').text()).toBe(
      'runs in a flow'
    );
  });

  describe('menu ⋯ fixo', () => {
    const abrir = async () => {
      const w = mount(Lista);
      await flushPromises();
      await w.get('[data-testid="fluxo-opcoes"]').trigger('click');
      expect(w.find('[data-testid="fluxo-menu"]').exists()).toBe(true);
      return w;
    };
    it('fecha ao rolar, redimensionar ou apertar Esc', async () => {
      const w = await abrir();
      window.dispatchEvent(new Event('scroll'));
      await nextTick();
      expect(w.find('[data-testid="fluxo-menu"]').exists()).toBe(false);
      await w.get('[data-testid="fluxo-opcoes"]').trigger('click');
      window.dispatchEvent(new Event('resize'));
      await nextTick();
      expect(w.find('[data-testid="fluxo-menu"]').exists()).toBe(false);
      await w.get('[data-testid="fluxo-opcoes"]').trigger('click');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await nextTick();
      expect(w.find('[data-testid="fluxo-menu"]').exists()).toBe(false);
    });
    it('fecha ao trocar de aba e ao mudar a busca', async () => {
      const w = await abrir();
      await w.get('[data-testid="aba-sistema"]').trigger('click');
      expect(w.find('[data-testid="fluxo-menu"]').exists()).toBe(false);
      await w.get('[data-testid="aba-meus"]').trigger('click');
      await w.get('[data-testid="fluxo-opcoes"]').trigger('click');
      await w.get('[data-testid="busca-fluxos"]').setValue('a');
      expect(w.find('[data-testid="fluxo-menu"]').exists()).toBe(false);
    });
    it('clicar no mesmo ⋯ com o menu aberto fecha', async () => {
      const w = await abrir();
      await w.get('[data-testid="fluxo-opcoes"]').trigger('click');
      expect(w.find('[data-testid="fluxo-menu"]').exists()).toBe(false);
    });
    it('célula da última execução tem uma cor só', async () => {
      const w = mount(Lista);
      await flushPromises();
      w.findAll('[data-testid="fluxo-ultima"]').forEach(el => {
        const cores = el.classes().filter(c => /^text-(n-|\[rgb)/.test(c));
        expect(cores).toHaveLength(1);
      });
    });
  });
});
