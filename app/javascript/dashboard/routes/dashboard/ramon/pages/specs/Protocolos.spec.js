import { mount, flushPromises } from '@vue/test-utils';
import { reactive, ref } from 'vue';
import RamonPeticoesAPI from 'dashboard/api/ramonPeticoes';
import Protocolos from '../Protocolos.vue';

const rota = vi.hoisted(() => ({ atual: null }));
const papel = vi.hoisted(() => ({ admin: null, juridico: null }));
const push = vi.hoisted(() => vi.fn());
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('vue-router', () => ({
  useRoute: () => rota.atual,
  useRouter: () => ({ push }),
}));
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: () => ref(1),
}));
vi.mock('dashboard/composables/useAdmin', () => ({
  useAdmin: () => ({ isAdmin: papel.admin }),
}));
vi.mock('../../composables/useJuridico', () => ({
  useJuridico: () => papel.juridico,
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/components-next/button/ConfirmButton.vue', () => ({
  default: { render: () => null },
}));
vi.mock('dashboard/api/ramonPeticoes', () => ({
  default: {
    get: vi.fn(),
    show: vi.fn(),
    relerPasta: vi.fn(),
    pastasProntas: vi.fn(),
  },
}));

const base = {
  id: 7,
  status: 'rascunho',
  pela_pasta: true,
  inicial: false,
  numero_processo: '5001234',
  contato: null,
  responsavel: { id: 1, name: 'Ana' },
  arquivos: [],
  problemas: [],
};

const montar = async () => {
  const w = mount(Protocolos, {
    global: {
      stubs: {
        PeticaoForm: true,
        PacoteEditor: true,
        ConferenciaPasta: { template: '<div data-testid="conferencia" />' },
        SeletorDrive: true,
        RegistrarProtocolo: true,
      },
    },
  });
  await flushPromises();
  return w;
};

const lista = payload =>
  RamonPeticoesAPI.get.mockResolvedValue({
    data: { payload, tribunais: [], tipos: [] },
  });

describe('Protocolos.vue', () => {
  beforeEach(() => {
    rota.atual = reactive({ params: {}, query: {} });
    rota.atual.params = { peticaoId: 7 };
    rota.atual.query = {};
    papel.admin = ref(true);
    papel.juridico = ref(false);
    lista([]);
  });

  it('rascunho da pasta: Reler chama a API e a petição volta à conferência', async () => {
    RamonPeticoesAPI.show.mockResolvedValue({ data: base });
    RamonPeticoesAPI.relerPasta.mockResolvedValue({
      data: { ...base, status: 'conferencia', leitura: { estado: 'lendo' } },
    });
    const w = await montar();
    await w.find('[data-testid="protocolo-reler"]').trigger('click');
    await flushPromises();
    expect(RamonPeticoesAPI.relerPasta).toHaveBeenCalledWith(7);
    expect(w.find('[data-testid="conferencia"]').exists()).toBe(true);
    expect(w.find('[data-testid="protocolo-reler"]').exists()).toBe(false);
  });

  it('rascunho manual não oferece Reler', async () => {
    RamonPeticoesAPI.show.mockResolvedValue({
      data: { ...base, pela_pasta: false },
    });
    const w = await montar();
    expect(w.find('[data-testid="protocolo-reler"]').exists()).toBe(false);
  });

  it('sem número: INICIAL só se for inicial; senão, traço', async () => {
    rota.atual.params = {};
    lista([
      { ...base, id: 1, numero_processo: null, inicial: true },
      { ...base, id: 2, numero_processo: null },
    ]);
    const w = await montar();
    const linhas = w.findAll('[data-testid="protocolos-linha"]');
    expect(linhas[0].find('td').text()).toBe('RAMON.PETICOES.INICIAL');
    expect(linhas[1].find('td').text()).toBe('—');
  });

  it('HJ-20: a linha abre pelo teclado — o processo é um botão de verdade', async () => {
    rota.atual.params = {};
    lista([{ ...base, id: 7, numero_processo: '5001234-56.2026.8.24.0075' }]);
    const w = await montar();
    push.mockClear();
    const botao = w.find('[data-testid="protocolos-linha"] td button');
    expect(botao.text()).toBe('5001234-56.2026.8.24.0075');
    await botao.trigger('click');
    expect(push).toHaveBeenCalledWith({
      name: 'ramon_protocolo',
      params: { peticaoId: 7 },
    });
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('HJ-20: ir e voltar entre a lista e uma petição não recarrega a lista nem o Drive', async () => {
    rota.atual.params = {};
    rota.atual.query = { status: 'conferencia' };
    RamonPeticoesAPI.pastasProntas.mockResolvedValue({ data: { pastas: [] } });
    RamonPeticoesAPI.show.mockResolvedValue({ data: base });
    lista([base]);
    RamonPeticoesAPI.get.mockClear();
    RamonPeticoesAPI.pastasProntas.mockClear();
    await montar();
    expect(RamonPeticoesAPI.get).toHaveBeenCalledTimes(1);
    expect(RamonPeticoesAPI.pastasProntas).toHaveBeenCalledTimes(1);
    rota.atual.params = { peticaoId: 7 };
    await flushPromises();
    expect(RamonPeticoesAPI.show).toHaveBeenCalledWith(7);
    rota.atual.params = {};
    await flushPromises();
    expect(RamonPeticoesAPI.get).toHaveBeenCalledTimes(1);
    expect(RamonPeticoesAPI.pastasProntas).toHaveBeenCalledTimes(1);
  });

  it('HJ-20: excluir a petição faz a lista vir de novo na volta', async () => {
    RamonPeticoesAPI.show.mockResolvedValue({ data: base });
    RamonPeticoesAPI.delete = vi.fn().mockResolvedValue({});
    const w = await montar();
    const antes = RamonPeticoesAPI.get.mock.calls.length;
    // o excluir passa pelo ConfirmButton (mockado aqui): dispara a função direto
    await w.vm.$.setupState.excluir();
    rota.atual.params = {};
    await flushPromises();
    expect(RamonPeticoesAPI.get.mock.calls.length).toBe(antes + 1);
  });

  // Decisão 5a (HJ-06): o aviso de "pasta pronta" leva a advogada à conferência.
  it('advogada (não admin) que vem do sino cai na conferência com as pastas, mesmo com os times chegando depois', async () => {
    rota.atual.params = {};
    rota.atual.query = { status: 'conferencia' };
    papel.admin = ref(false);
    RamonPeticoesAPI.pastasProntas.mockResolvedValue({
      data: { pastas: [{ id: 3, drive_pasta_id: 'p3', titulo: 'Pasta X' }] },
    });
    const w = await montar();
    papel.juridico.value = true;
    await flushPromises();
    expect(RamonPeticoesAPI.get).toHaveBeenLastCalledWith({
      status: 'conferencia',
    });
    expect(RamonPeticoesAPI.pastasProntas).toHaveBeenCalled();
    expect(w.text()).toContain('Pasta X');
  });

  it('agente fora do jurídico não vê a conferência', async () => {
    rota.atual.params = {};
    rota.atual.query = { status: 'conferencia' };
    papel.admin = ref(false);
    RamonPeticoesAPI.pastasProntas.mockClear();
    await montar();
    expect(RamonPeticoesAPI.get).toHaveBeenLastCalledWith({
      status: 'rascunho',
    });
    expect(RamonPeticoesAPI.pastasProntas).not.toHaveBeenCalled();
  });

  it('resposta velha dos rascunhos não sobrescreve a da conferência', async () => {
    rota.atual.params = {};
    rota.atual.query = { status: 'conferencia' };
    papel.admin = ref(false);
    RamonPeticoesAPI.pastasProntas.mockResolvedValue({ data: { pastas: [] } });
    let soltarRascunhos;
    RamonPeticoesAPI.get
      .mockReturnValueOnce(
        new Promise(r => {
          soltarRascunhos = r;
        })
      )
      .mockResolvedValueOnce({
        data: {
          payload: [{ ...base, id: 2, numero_processo: 'DA-CONFERENCIA' }],
          tribunais: [],
          tipos: [],
        },
      });
    const w = await montar();
    papel.juridico.value = true;
    await flushPromises();
    soltarRascunhos({
      data: {
        payload: [{ ...base, id: 1, numero_processo: 'DOS-RASCUNHOS' }],
        tribunais: [],
        tipos: [],
      },
    });
    await flushPromises();
    expect(w.text()).toContain('DA-CONFERENCIA');
    expect(w.text()).not.toContain('DOS-RASCUNHOS');
  });

  it('7.4: o filtro de status é um seletor segmentado que diz qual está ligado', async () => {
    rota.atual.params = {};
    const w = await montar();
    const grupo = w.find('[data-testid="protocolos-filtro"]');
    expect(grupo.attributes('role')).toBe('group');
    expect(grupo.attributes('aria-label')).toBe('RAMON.PETICOES.FILTRO.GRUPO');
    const botoes = grupo.findAll('button');
    expect(
      botoes.filter(b => b.attributes('aria-pressed') === 'true')
    ).toHaveLength(1);
    await w
      .find('[data-testid="protocolos-filtro-protocolada"]')
      .trigger('click');
    expect(
      w
        .find('[data-testid="protocolos-filtro-protocolada"]')
        .attributes('aria-pressed')
    ).toBe('true');
    expect(
      botoes.filter(b => b.attributes('aria-pressed') === 'true')
    ).toHaveLength(1);
  });
});
