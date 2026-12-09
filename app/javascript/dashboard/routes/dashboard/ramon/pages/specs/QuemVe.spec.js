import { mount, flushPromises } from '@vue/test-utils';
import QuemVe from '../QuemVe.vue';
import RamonQuemVeAPI from 'dashboard/api/ramonQuemVe';

const t = (key, params) =>
  params ? `${key} ${Object.values(params).join(' ')}` : key;
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));
vi.mock('dashboard/api/ramonQuemVe', () => ({
  default: { carregar: vi.fn() },
}));

const PESSOAS = [
  {
    id: 1,
    nome: 'Ana Gestora',
    admin: true,
    juridico: false,
    painel: true,
    times: [],
    caixas: [],
  },
  {
    id: 2,
    nome: 'Bia Recepção',
    admin: false,
    juridico: false,
    painel: false,
    times: ['recepção'],
    caixas: [{ nome: 'Escritório', escritorio: true }],
  },
  {
    id: 3,
    nome: 'Carla Advogada',
    admin: false,
    juridico: true,
    painel: false,
    times: ['advogados'],
    caixas: [],
  },
];

const montar = () =>
  mount(QuemVe, {
    global: {
      stubs: {
        'router-link': {
          props: ['to'],
          template: '<a :data-to="to.name"><slot /></a>',
        },
      },
    },
  });

const linha = (wrapper, nome) =>
  wrapper
    .findAll('[data-testid="quem-ve-linha"]')
    .find(l => l.text().includes(nome));

describe('QuemVe.vue', () => {
  beforeEach(() => vi.clearAllMocks());

  it('uma linha por pessoa: papel, times, conversas e telas', async () => {
    RamonQuemVeAPI.carregar.mockResolvedValue({ data: { pessoas: PESSOAS } });
    const wrapper = montar();
    await flushPromises();

    const ana = linha(wrapper, 'Ana Gestora');
    expect(ana.text()).toContain('RAMON.QUEM_VE.ADMIN');
    expect(ana.text()).toContain('RAMON.QUEM_VE.CONVERSAS.TODAS');

    const bia = linha(wrapper, 'Bia Recepção');
    expect(bia.text()).toContain('RAMON.QUEM_VE.AGENTE');
    expect(bia.text()).toContain('RAMON.QUEM_VE.CONVERSAS.CAIXAS Escritório');
    expect(bia.text()).toContain('RAMON.QUEM_VE.CAIXA_ESCRITORIO');
    expect(bia.text()).toContain('RAMON.QUEM_VE.CONVERSAS.TIMES recepção');
    expect(bia.text()).toContain('RAMON.QUEM_VE.CONVERSAS.ATRIBUIDAS');
    expect(bia.text()).not.toContain('RAMON.NAV.CONFIGURACOES');

    const carla = linha(wrapper, 'Carla Advogada');
    expect(carla.text()).toContain('RAMON.QUEM_VE.CONVERSAS.SEM_CAIXA');
    expect(carla.text()).toContain('RAMON.NAV.PROTOCOLOS');
    expect(ana.text()).toContain('RAMON.NAV.CONFIGURACOES');
  });

  it('carregando: esqueleto, sem "nenhuma pessoa" antes da resposta', () => {
    RamonQuemVeAPI.carregar.mockReturnValue(new Promise(() => {}));
    const wrapper = montar();
    expect(wrapper.find('[data-testid="quem-ve-carregando"]').exists()).toBe(
      true
    );
    expect(wrapper.text()).not.toContain('RAMON.QUEM_VE.VAZIO');
  });

  it('erro com "Tentar de novo", que pede de novo', async () => {
    RamonQuemVeAPI.carregar.mockRejectedValueOnce(new Error('rede'));
    const wrapper = montar();
    await flushPromises();
    expect(wrapper.text()).toContain('RAMON.QUEM_VE.ERRO');

    RamonQuemVeAPI.carregar.mockResolvedValue({ data: { pessoas: PESSOAS } });
    await wrapper.find('[data-testid="quem-ve-tentar"]').trigger('click');
    await flushPromises();
    expect(wrapper.findAll('[data-testid="quem-ve-linha"]')).toHaveLength(3);
  });

  it('diz o que a tabela cobre e o que não cobre', async () => {
    RamonQuemVeAPI.carregar.mockResolvedValue({ data: { pessoas: PESSOAS } });
    const wrapper = montar();
    await flushPromises();
    expect(wrapper.find('[data-testid="quem-ve-cobertura"]').text()).toBe(
      'RAMON.QUEM_VE.COBERTURA'
    );
  });

  it('vazio só depois da resposta: título, porquê e a ação de convidar', async () => {
    RamonQuemVeAPI.carregar.mockResolvedValue({ data: { pessoas: [] } });
    const wrapper = montar();
    await flushPromises();
    expect(wrapper.text()).toContain('RAMON.QUEM_VE.VAZIO_TITULO');
    expect(wrapper.text()).toContain('RAMON.QUEM_VE.VAZIO_TEXTO');
    expect(wrapper.find('[data-to="agent_list"]').text()).toBe(
      'RAMON.QUEM_VE.VAZIO_ACAO'
    );
  });
});
