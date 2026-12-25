import { mount } from '@vue/test-utils';
import Configuracoes from '../Configuracoes.vue';
import { GRUPOS_CONFIGURACAO } from '../../helpers/configuracoes';

// Rotas registradas: todas as do cartão, menos as que o teste tira.
const rotas = vi.hoisted(() => ({ fora: [], bloqueadas: [] }));
vi.mock('vue-router', () => ({
  useRouter: () => ({
    getRoutes: () =>
      GRUPOS_CONFIGURACAO.flatMap(g => g.cartoes)
        .filter(c => !rotas.fora.includes(c.name))
        .map(c => ({
          name: c.name,
          meta: { permissions: ['administrator'], featureFlag: c.name },
        })),
  }),
}));
vi.mock('dashboard/composables/usePolicy', () => ({
  usePolicy: () => ({
    shouldShow: flag => !rotas.bloqueadas.includes(flag),
  }),
}));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params, query) => ({ name, params, query }),
  }),
}));

const montar = () =>
  mount(Configuracoes, {
    global: {
      stubs: {
        'router-link': {
          props: ['to'],
          template:
            '<a :data-to="to.name" :data-path="to.params && to.params.navigationPath"><slot /></a>',
        },
      },
    },
  });

const destinos = wrapper =>
  wrapper.findAll('[data-testid="config-cartao"]').map(a => a.attributes());

describe('Configuracoes.vue', () => {
  beforeEach(() => {
    rotas.fora = [];
    rotas.bloqueadas = [];
  });

  it('um cartão-link por tela, nos 4 grupos, com título e frase', () => {
    const wrapper = montar();
    const grupos = wrapper.findAll('section h2').map(h => h.text());

    expect(grupos).toEqual([
      'RAMON.CONFIGURACOES.GRUPO.ATENDIMENTO',
      'RAMON.CONFIGURACOES.GRUPO.IA',
      'RAMON.CONFIGURACOES.GRUPO.FUNIL',
      'RAMON.CONFIGURACOES.GRUPO.EQUIPE',
    ]);
    const caixas = wrapper.find('[data-to="settings_inbox_list"]');
    expect(caixas.text()).toContain('RAMON.CONFIGURACOES.CARTAO.CAIXAS.TITULO');
    expect(caixas.text()).toContain('RAMON.CONFIGURACOES.CARTAO.CAIXAS.FRASE');
    expect(destinos(wrapper).map(d => d['data-to'])).toEqual(
      expect.arrayContaining([
        'settings_teams_list',
        'agent_list',
        'labels_list',
        'canned_list',
        'macros_wrapper',
        'captain_ferramentas_index',
        'captain_como_ia_atende_index',
        'ramon_funil_config',
        'ramon_playbooks',
        'ramon_motivos_perda',
        'ramon_registro_acoes',
        'ramon_quem_ve',
        'ramon_conexoes',
        'general_settings_index',
      ])
    );
  });

  it('Papéis, Auditoria e SLA nativos (pagos) não têm cartão; o cartão SLA abre o nosso', () => {
    const wrapper = montar();
    const nomes = destinos(wrapper).map(d => d['data-to']);
    ['custom_roles_list', 'auditlogs_list', 'sla_list'].forEach(nome =>
      expect(nomes).not.toContain(nome)
    );
    expect(wrapper.find('[data-to="ramon_sla"]').text()).toContain(
      'RAMON.CONFIGURACOES.CARTAO.SLA.TITULO'
    );
  });

  it('cartão de assistente passa pelo resolvedor do Captain, como a aba do menu', () => {
    const regras = montar().find(
      '[data-path="captain_assistants_settings_index"]'
    );
    expect(regras.attributes('data-to')).toBe('captain_assistants_index');
  });

  it('cartão some se a rota não existe ou se a regra nativa não deixa abrir; grupo vazio some', () => {
    rotas.fora = ['ramon_funil_config', 'ramon_motivos_perda'];
    rotas.bloqueadas = ['macros_wrapper', 'ramon_playbooks'];
    const wrapper = montar();
    const nomes = destinos(wrapper).map(d => d['data-to']);

    expect(nomes).not.toContain('ramon_funil_config');
    expect(nomes).not.toContain('macros_wrapper');
    expect(nomes).toContain('canned_list');
    expect(wrapper.text()).not.toContain('RAMON.CONFIGURACOES.GRUPO.FUNIL');
  });
});
