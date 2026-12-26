import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils';
import Conexoes from '../Conexoes.vue';
import RamonConexoesAPI from 'dashboard/api/ramonConexoes';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params) => ({ name, params }),
  }),
}));
vi.mock('dashboard/api/ramonConexoes', () => ({
  default: { carregar: vi.fn(), testar: vi.fn() },
}));

const CONEXOES = [
  {
    chave: 'caixa_5',
    grupo: 'caixas',
    nome: 'WhatsApp',
    ligada: true,
    inbox_id: 5,
  },
  { chave: 'advbox', grupo: 'escritorio', nome: null, ligada: true },
  { chave: 'facebook', grupo: 'marketing', nome: null, ligada: false },
];

const montar = async () => {
  const wrapper = mount(Conexoes, {
    global: { stubs: { 'router-link': RouterLinkStub, AbasIntranet: true } },
  });
  await flushPromises();
  return wrapper;
};
const estados = wrapper =>
  wrapper
    .findAll('[data-testid="conexao-estado"]')
    .map(e => e.text().split('.').pop());

describe('Conexoes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    RamonConexoesAPI.carregar.mockResolvedValue({
      data: { conexoes: CONEXOES },
    });
  });

  it('mostra o que está ligado, sem testar sozinha; a desligada não tem botão', async () => {
    const wrapper = await montar();

    expect(estados(wrapper)).toEqual(['ligada', 'ligada', 'desligada']);
    expect(wrapper.findAll('[data-testid="conexao-testar"]')).toHaveLength(2);
    expect(RamonConexoesAPI.testar).not.toHaveBeenCalled();
  });

  it('abre com o último teste guardado, dizendo o dia', async () => {
    RamonConexoesAPI.carregar.mockResolvedValue({
      data: {
        conexoes: [
          {
            ...CONEXOES[0],
            ultimo: { estado: 'falhou', motivo: 'autorizacao' },
          },
          {
            ...CONEXOES[1],
            ultimo: { estado: 'ok', testada_em: new Date().toISOString() },
          },
        ],
      },
    });

    expect(estados(await montar())).toEqual(['RECONECTAR', 'TESTADA']);
  });

  it('testar todas: só as ligadas, cada uma com o próprio resultado e motivo', async () => {
    RamonConexoesAPI.testar.mockImplementation(async chave => ({
      data:
        chave === 'advbox'
          ? { estado: 'ok', testada_em: new Date().toISOString() }
          : { estado: 'falhou', motivo: 'autorizacao' },
    }));
    const wrapper = await montar();
    await wrapper
      .find('[data-testid="conexoes-testar-todas"]')
      .trigger('click');
    await flushPromises();

    expect(RamonConexoesAPI.testar.mock.calls).toEqual([
      ['caixa_5'],
      ['advbox'],
    ]);
    expect(estados(wrapper)).toEqual(['RECONECTAR', 'TESTADA', 'desligada']);
    expect(wrapper.text()).toContain('RAMON.CONEXOES.MOTIVO.autorizacao');
    expect(
      wrapper.findAllComponents(RouterLinkStub).map(l => l.props('to'))
    ).toEqual([{ name: 'settings_inbox_show', params: { inboxId: 5 } }]);
  });

  it('caixa sem teste direto não aparece como funcionando', async () => {
    RamonConexoesAPI.testar.mockResolvedValue({
      data: { estado: 'sem_teste' },
    });
    const wrapper = await montar();
    await wrapper.find('[data-testid="conexao-testar"]').trigger('click');
    await flushPromises();

    expect(estados(wrapper)[0]).toBe('sem_teste');
    expect(wrapper.text()).toContain('RAMON.CONEXOES.SEM_TESTE');
  });

  it('erro ao carregar oferece tentar de novo', async () => {
    RamonConexoesAPI.carregar.mockRejectedValueOnce(new Error('x'));
    const wrapper = await montar();
    await wrapper.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();

    expect(wrapper.findAll('[data-testid="conexao"]')).toHaveLength(3);
  });
});
