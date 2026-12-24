import { withFullI18n } from 'test-i18n';
import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import RamonIaAtendimentoAPI from 'dashboard/api/ramonIaAtendimento';
import {
  dados,
  ETAPAS_DA_LOGISTICA,
} from 'dashboard/routes/dashboard/ramon/helpers/specs/perfilIaDados';
import { retomarTela } from 'dashboard/routes/dashboard/ramon/helpers/perfilIa';
import ComoIaAtende from '../ComoIaAtende.vue';

withFullI18n();

vi.mock('vue-router', () => {
  const rota = { query: {} };
  const roteador = { push: vi.fn(() => Promise.resolve()) };
  return {
    useRoute: () => rota,
    useRouter: () => roteador,
    onBeforeRouteLeave: vi.fn(),
  };
});
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));
vi.mock('dashboard/api/ramonIaAtendimento', () => ({
  default: { get: vi.fn(), salvar: vi.fn() },
}));

const montar = async () => {
  const wrapper = mount(ComoIaAtende, {
    global: {
      stubs: {
        // Bloco do escritório (store do funil) tem spec próprio: AssistentePorEtapa.spec.js.
        AssistentePorEtapa: true,
        RouterLink: {
          name: 'RouterLink',
          template: '<a :data-to="JSON.stringify(to)"><slot /></a>',
          props: ['to'],
        },
      },
    },
  });
  await flushPromises();
  return wrapper;
};
// Histórico e Testar moram no "⋯" da página (7.1): abre o menu antes de achar.
const NO_MENU = ['historico', 'testar-perfil'];
const achar = (wrapper, id) => wrapper.find(`[data-testid="${id}"]`);
const abrirMais = async wrapper => {
  if (!wrapper.find('[role="menu"]').exists()) {
    await wrapper.find('[data-testid="pagina-mais-acoes"]').trigger('click');
  }
};
const clicar = async (wrapper, id) => {
  if (NO_MENU.includes(id)) await abrirMais(wrapper);
  return achar(wrapper, id).trigger('click');
};
const permissao = (wrapper, acao) =>
  wrapper.find(`[data-testid="limite-${acao}"] [data-testid="permissao"]`);

describe('Como a IA atende', () => {
  beforeEach(() => {
    useRoute().query = {};
    retomarTela(); // nada guardado de um teste anterior
    RamonIaAtendimentoAPI.get.mockResolvedValue({ data: dados() });
  });

  it('escolher Acelerada troca o perfil; ajuste mostra o selo Personalizado e Desfazer volta', async () => {
    const wrapper = await montar();
    expect(achar(wrapper, 'selo').text()).toBe('Profile Balanced');

    await clicar(wrapper, 'perfil-acelerada');
    expect(achar(wrapper, 'selo').text()).toBe('Profile Fast');
    expect(achar(wrapper, 'alvo-padrao').text()).toContain('Fast');

    await achar(wrapper, 'marcador').trigger('keydown', { key: 'ArrowLeft' });
    expect(achar(wrapper, 'selo').text()).toBe(
      'Custom · based on Fast · 1 adjustment'
    );
    expect(achar(wrapper, 'alvo-padrao').text()).toContain(
      'Fast · 1 adjustment'
    );

    await clicar(wrapper, 'desfazer');
    expect(achar(wrapper, 'selo').text()).toBe('Profile Fast');
  });

  it('mover o Marcador com ArrowRight muda a frase e a etiqueta da Etapa', async () => {
    const wrapper = await montar();
    expect(achar(wrapper, 'frase').text()).toContain(
      'up to Proposta. When the lead reaches Assinatura'
    );
    expect(achar(wrapper, 'etapa-fase-assinatura').text()).toContain('Draft');

    await achar(wrapper, 'marcador').trigger('keydown', { key: 'ArrowRight' });
    expect(achar(wrapper, 'frase').text()).toContain(
      'up to Assinatura. When the lead reaches Última chance'
    );
    expect(achar(wrapper, 'etapa-fase-assinatura').text()).toContain(
      'On its own'
    );
  });

  it('clicar na Permissão alterna Sozinha → Rascunho → Nunca e pula Nunca em logística', async () => {
    const wrapper = await montar();
    await clicar(wrapper, 'etapa-fase-qualificacao');
    const doc = () => permissao(wrapper, 'pedir_documentos');
    expect(doc().text()).toBe('On its own');
    await doc().trigger('click');
    expect(doc().text()).toBe('Draft');
    expect(
      wrapper
        .find(
          '[data-testid="limite-pedir_documentos"] [data-testid="ajustada"]'
        )
        .exists()
    ).toBe(true);
    await doc().trigger('click');
    expect(doc().text()).toBe('Never');
    await doc().trigger('click');
    expect(doc().text()).toBe('On its own');

    await clicar(wrapper, 'etapa-fase-negociacao');
    expect(achar(wrapper, 'limite-confirmacao').exists()).toBe(true);
    const log = () => permissao(wrapper, 'logistica');
    // antes do Marcador tudo sai sozinho: o ajuste aparece só na nota
    expect(log().text()).toBe('On its own');
    await log().trigger('click');
    expect(log().text()).toBe('On its own');
    expect(achar(wrapper, 'limite-logistica').text()).toContain(
      'before the marker everything goes out on its own (setting: Draft)'
    );

    // Marcador antes de Proposta: logística vale a própria e pula Nunca
    await achar(wrapper, 'marcador').trigger('keydown', { key: 'ArrowLeft' });
    expect(log().text()).toBe('Draft');
    await log().trigger('click');
    expect(log().text()).toBe('On its own');
    await log().trigger('click');
    expect(log().text()).toBe('Draft');
  });

  it('depois do Marcador mostra o valor efetivo; desconto travado; gatilho pendente não liga', async () => {
    const wrapper = await montar();
    await clicar(wrapper, 'etapa-fase-negociacao');
    await achar(wrapper, 'marcador').trigger('keydown', { key: 'ArrowLeft' });
    const contrato = () => achar(wrapper, 'limite-contrato_zapsign');
    expect(contrato().text()).not.toContain('limited by the marker');
    await permissao(wrapper, 'contrato_zapsign').trigger('click');
    await permissao(wrapper, 'contrato_zapsign').trigger('click');
    expect(permissao(wrapper, 'contrato_zapsign').text()).toBe('Draft');
    expect(contrato().text()).toContain(
      'limited by the marker (setting: On its own)'
    );
    expect(achar(wrapper, 'limite-desconto').text()).toContain(
      'Never · office rule'
    );
    expect(
      achar(wrapper, 'gatilho-irritado').attributes('disabled')
    ).toBeDefined();
    // pendente nunca chega ao prompt: desligado mesmo com a Equilibrada trazendo
    const irritado = achar(wrapper, 'gatilho-irritado');
    expect(irritado.text()).toContain('text pending');
    expect(irritado.attributes('aria-pressed')).toBe('false');
    expect(irritado.find('.i-lucide-check').exists()).toBe(false);

    await clicar(wrapper, 'gatilho-nao_le');
    expect(achar(wrapper, 'gatilho-nao_le').attributes('aria-pressed')).toBe(
      'true'
    );
    // marcador (1) + contrato (1) + nao_le (1)
    expect(achar(wrapper, 'selo').text()).toContain('3 adjustments');
  });

  it.each(ETAPAS_DA_LOGISTICA)(
    'confirmação da reunião aparece junto da Logística em %s',
    async chave => {
      const wrapper = await montar();
      await clicar(wrapper, `etapa-${chave}`);
      expect(achar(wrapper, 'limite-logistica').exists()).toBe(true);
      expect(achar(wrapper, 'limite-confirmacao').exists()).toBe(true);
    }
  );

  it('confirmação da reunião não aparece onde não há Logística', async () => {
    const wrapper = await montar();
    await clicar(wrapper, 'etapa-fase-ultima-chance');
    expect(achar(wrapper, 'limite-confirmacao').exists()).toBe(false);
  });

  it('"Personalizar só esta" numa tese copia o padrão; "Voltar a seguir o padrão" desfaz', async () => {
    const wrapper = await montar();
    await clicar(wrapper, 'alvo-tese:1');
    expect(achar(wrapper, 'herda').text()).toContain('Balanced');
    expect(
      achar(wrapper, 'perfil-cautelosa').attributes('disabled')
    ).toBeDefined();
    expect(achar(wrapper, 'nao-salvas').exists()).toBe(false);

    await clicar(wrapper, 'personalizar');
    expect(achar(wrapper, 'herda').exists()).toBe(false);
    expect(achar(wrapper, 'selo').text()).toBe('Profile Balanced');
    expect(achar(wrapper, 'nao-salvas').text()).toBe('1 unsaved change');

    await clicar(wrapper, 'voltar-padrao');
    expect(achar(wrapper, 'herda').exists()).toBe(true);
    expect(achar(wrapper, 'nao-salvas').exists()).toBe(false);
  });

  it('"Salvar alterações" manda só os alvos mudados e recarrega da resposta', async () => {
    const resposta = dados();
    resposta.padrao = { base: 'cautelosa' };
    resposta.teses[0].cfg = { base: 'cautelosa' };
    RamonIaAtendimentoAPI.salvar.mockResolvedValue({ data: resposta });
    const wrapper = await montar();
    expect(achar(wrapper, 'salvar').attributes('disabled')).toBeDefined();

    await clicar(wrapper, 'perfil-cautelosa');
    await clicar(wrapper, 'alvo-tese:1');
    await clicar(wrapper, 'personalizar');
    expect(achar(wrapper, 'nao-salvas').text()).toBe('2 unsaved changes');

    await clicar(wrapper, 'salvar');
    await flushPromises();
    expect(RamonIaAtendimentoAPI.salvar).toHaveBeenCalledWith({
      padrao: { base: 'cautelosa' },
      teses: { 1: { base: 'cautelosa' } },
    });
    expect(achar(wrapper, 'nao-salvas').exists()).toBe(false);
    expect(achar(wrapper, 'selo').text()).toBe('Profile Cautious');
  });

  it('salvar troca Marcador velho e tira gatilhos de Etapa que saiu da Trilha', async () => {
    const corpo = dados();
    corpo.teses.push({
      id: 4,
      nome: 'Tese antiga',
      cfg: {
        base: 'equilibrada',
        marcador: 'fase-apagada',
        gatilhos: { 'fase-apagada': ['juridica'], 'fase-novo': ['juridica'] },
      },
    });
    RamonIaAtendimentoAPI.get.mockResolvedValue({ data: corpo });
    RamonIaAtendimentoAPI.salvar.mockResolvedValue({ data: corpo });
    const wrapper = await montar();
    await clicar(wrapper, 'alvo-tese:4');
    await clicar(wrapper, 'gatilho-pediu_pessoa');
    await clicar(wrapper, 'salvar');
    await flushPromises();
    expect(RamonIaAtendimentoAPI.salvar).toHaveBeenCalledWith({
      teses: {
        4: {
          base: 'equilibrada',
          marcador: '_inicio',
          gatilhos: { 'fase-novo': ['pediu_pessoa', 'juridica'] },
        },
      },
    });
  });

  it('Documentos (conduzida) fica fora da Trilha: sempre Sozinha, com gatilhos próprios que vão no salvar', async () => {
    const corpo = dados();
    corpo.conduzidas = [{ chave: 'fase-documentos', nome: 'Documentos' }];
    corpo.acoes = corpo.acoes.map(a =>
      a.chave === 'pedir_documentos'
        ? { ...a, etapas: [...a.etapas, 'fase-documentos'] }
        : a
    );
    RamonIaAtendimentoAPI.get.mockResolvedValue({ data: corpo });
    RamonIaAtendimentoAPI.salvar.mockResolvedValue({ data: corpo });
    const wrapper = await montar();
    await clicar(wrapper, 'perfil-cautelosa'); // Marcador cedo: não limita Documentos
    await clicar(wrapper, 'etapa-fase-documentos');
    expect(achar(wrapper, 'etapa-fase-documentos').text()).toContain(
      'On its own'
    );
    expect(permissao(wrapper, 'pedir_documentos').text()).toBe('On its own');

    await clicar(wrapper, 'gatilho-pediu_pessoa');
    await clicar(wrapper, 'salvar');
    await flushPromises();
    const gatilhos = corpo.gatilhos
      .map(g => g.chave)
      .filter(g => g !== 'pediu_pessoa');
    expect(RamonIaAtendimentoAPI.salvar).toHaveBeenCalledWith({
      padrao: { base: 'cautelosa', gatilhos: { 'fase-documentos': gatilhos } },
    });
  });

  it('gatilho só de Documentos aparece só nela, ligado pelo padrão da etapa', async () => {
    const corpo = dados();
    corpo.conduzidas = [
      {
        chave: 'fase-documentos',
        nome: 'Documentos',
        gatilhos_padrao: ['sem_documento', 'pediu_pessoa'],
      },
    ];
    corpo.gatilhos = [
      ...corpo.gatilhos,
      { chave: 'sem_documento', nome: 'sem_documento', so_documentos: true },
    ];
    RamonIaAtendimentoAPI.get.mockResolvedValue({ data: corpo });
    const wrapper = await montar();
    await clicar(wrapper, 'etapa-fase-novo');
    expect(achar(wrapper, 'gatilho-sem_documento').exists()).toBe(false);

    await clicar(wrapper, 'etapa-fase-documentos');
    expect(
      achar(wrapper, 'gatilho-sem_documento').attributes('aria-pressed')
    ).toBe('true');
    expect(achar(wrapper, 'gatilho-juridica').attributes('aria-pressed')).toBe(
      'false'
    );
    expect(achar(wrapper, 'selo').text()).toBe('Profile Balanced');
  });

  it('erro 422 do salvar vira alerta com a mensagem do servidor', async () => {
    RamonIaAtendimentoAPI.salvar.mockRejectedValue({
      response: { data: { error: 'marcador desconhecido: x' } },
    });
    const wrapper = await montar();
    await clicar(wrapper, 'perfil-acelerada');
    await clicar(wrapper, 'salvar');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith('marcador desconhecido: x');
    expect(achar(wrapper, 'nao-salvas').text()).toBe('1 unsaved change');
  });

  it('limites gerais só no Padrão; editar conta como alteração e salvar manda os limites sem o teto do agente', async () => {
    const resposta = dados();
    resposta.limites.atraso = { min: 10, max: 60 };
    RamonIaAtendimentoAPI.salvar.mockResolvedValue({ data: resposta });
    const wrapper = await montar();
    expect(achar(wrapper, 'limites-gerais').exists()).toBe(true);
    expect(achar(wrapper, 'agente-dia').text()).toBe('30');
    expect(achar(wrapper, 'limites-gerais').text()).toContain(
      'changes on the VPS runner (CAP_DIA)'
    );

    await clicar(wrapper, 'alvo-tese:1');
    expect(achar(wrapper, 'limites-gerais').exists()).toBe(false);
    await clicar(wrapper, 'alvo-padrao');

    await achar(wrapper, 'dia-6').trigger('click');
    await achar(wrapper, 'atraso-min').setValue('10');
    await achar(wrapper, 'atraso-max').setValue('60');
    await achar(wrapper, 'lim-teto_usd').setValue('2.5');
    await achar(wrapper, 'segunda-faixa').trigger('click');
    expect(achar(wrapper, 'faixa-1-ini').exists()).toBe(false);
    expect(achar(wrapper, 'nao-salvas').text()).toBe('1 unsaved change');

    await clicar(wrapper, 'salvar');
    await flushPromises();
    expect(RamonIaAtendimentoAPI.salvar).toHaveBeenCalledWith({
      limites: {
        horario: { dias: [1, 2, 3, 4, 5, 6], janelas: [['08:30', '12:00']] },
        atraso: { min: 10, max: 60 },
        fluxo_ia_dia: 200,
        retomadas_dia: 15,
        retomada_intervalo_dias: 5,
        teto_usd: '2.5',
      },
    });
    expect(achar(wrapper, 'nao-salvas').exists()).toBe(false);
  });

  it('"Quem atende nas etapas de ganho" entra no rascunho e vai no mesmo PATCH do Salvar (IA-06)', async () => {
    const recarregarEtapas = vi.fn();
    const store = createStore({
      modules: {
        leadConfig: { namespaced: true, actions: { get: recarregarEtapas } },
      },
    });
    RamonIaAtendimentoAPI.salvar.mockClear();
    RamonIaAtendimentoAPI.salvar.mockResolvedValue({ data: dados() });
    const wrapper = mount(ComoIaAtende, {
      global: {
        plugins: [store],
        stubs: {
          AssistentePorEtapa: {
            name: 'AssistentePorEtapa',
            props: ['modelValue'],
            emits: ['update:modelValue'],
            template: '<i />',
          },
          RouterLink: true,
        },
      },
    });
    await flushPromises();
    wrapper
      .findComponent({ name: 'AssistentePorEtapa' })
      .vm.$emit('update:modelValue', { 3: 5 });
    await flushPromises();
    expect(achar(wrapper, 'nao-salvas').text()).toBe('1 unsaved change');
    expect(RamonIaAtendimentoAPI.salvar).not.toHaveBeenCalled();

    await clicar(wrapper, 'salvar');
    await flushPromises();
    expect(RamonIaAtendimentoAPI.salvar).toHaveBeenCalledWith({
      etapas: { 3: 5 },
    });
    expect(recarregarEtapas).toHaveBeenCalled();
    expect(achar(wrapper, 'nao-salvas').exists()).toBe(false);
  });

  it('Salvar recusado: a etapa continua no rascunho (nada ficou pela metade)', async () => {
    const store = createStore({
      modules: { leadConfig: { namespaced: true, actions: { get: vi.fn() } } },
    });
    RamonIaAtendimentoAPI.salvar.mockRejectedValueOnce({
      response: { data: { error: 'etapa recusada' } },
    });
    const wrapper = mount(ComoIaAtende, {
      global: {
        plugins: [store],
        stubs: {
          AssistentePorEtapa: {
            name: 'AssistentePorEtapa',
            props: ['modelValue'],
            emits: ['update:modelValue'],
            template: '<i />',
          },
          RouterLink: true,
        },
      },
    });
    await flushPromises();
    wrapper
      .findComponent({ name: 'AssistentePorEtapa' })
      .vm.$emit('update:modelValue', { 3: 5 });
    await flushPromises();
    await clicar(wrapper, 'salvar');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith('etapa recusada');
    expect(achar(wrapper, 'nao-salvas').text()).toBe('1 unsaved change');
  });

  it('religar um dia ou redigitar o mesmo valor não conta como alteração não salva', async () => {
    const wrapper = await montar();
    await achar(wrapper, 'dia-3').trigger('click');
    expect(achar(wrapper, 'nao-salvas').exists()).toBe(true);
    await achar(wrapper, 'dia-3').trigger('click'); // volta com [1,2,4,5,3]
    await achar(wrapper, 'lim-retomadas_dia').setValue('15'); // número digitado = o salvo
    await achar(wrapper, 'atraso-min').setValue('30');
    expect(achar(wrapper, 'nao-salvas').exists()).toBe(false);
    expect(achar(wrapper, 'salvar').attributes('disabled')).toBeDefined();
  });

  it('avisa em "Retomadas por dia" quando o fluxo de cadência está no comando', async () => {
    let wrapper = await montar();
    expect(achar(wrapper, 'retomadas-no-fluxo').exists()).toBe(false);

    const corpo = dados();
    corpo.limites.retomadas_no_fluxo = true;
    RamonIaAtendimentoAPI.get.mockResolvedValue({ data: corpo });
    wrapper = await montar();
    expect(achar(wrapper, 'retomadas-no-fluxo').text()).toContain(
      'cadence flow decides'
    );
    expect(achar(wrapper, 'nao-salvas').exists()).toBe(false);
  });

  it('alvo que segue o padrão: os números dizem onde estão, em vez de "sem dados"', async () => {
    const wrapper = await montar();
    expect(achar(wrapper, 'numeros-vazio').text()).toBe('No data yet.');
    await clicar(wrapper, 'alvo-tese:1');
    expect(achar(wrapper, 'numeros-vazio').text()).toContain(
      'Follows the default'
    );
  });

  it('"Histórico" abre o Registro de ações filtrado no tipo ia', async () => {
    const wrapper = await montar();
    await clicar(wrapper, 'historico');
    expect(useRouter().push).toHaveBeenLastCalledWith({
      name: 'ramon_registro_acoes',
      params: {},
      query: { tipo: 'ia' },
    });
  });

  it('avisos de dependência: o da ação na linha dela, o do alvo no topo, com o link', async () => {
    const corpo = dados();
    corpo.avisos = {
      'tese:1': [
        { acao: 'marcar_reuniao', tipo: 'sem_google', link: 'agenda' },
        { acao: null, tipo: 'sem_qualificado', link: 'roteiro' },
      ],
    };
    RamonIaAtendimentoAPI.get.mockResolvedValue({ data: corpo });
    useRoute().query = { alvo: 'tese:1' };
    const wrapper = await montar();

    const doAlvo = achar(wrapper, 'aviso-alvo');
    expect(doAlvo.text()).toContain('Qualified');
    expect(JSON.parse(doAlvo.find('a').attributes('data-to'))).toEqual({
      name: 'ramon_playbooks',
      query: { tese: '1', aba: 'roteiro' },
      params: {},
    });
    await clicar(wrapper, 'etapa-fase-qualificacao');
    const daAcao = wrapper.find(
      '[data-testid="limite-marcar_reuniao"] [data-testid="aviso-acao"]'
    );
    expect(daAcao.text()).toContain('Google');
    expect(wrapper.findAll('[data-testid="aviso-acao"]')).toHaveLength(1);

    await clicar(wrapper, 'alvo-padrao');
    expect(achar(wrapper, 'aviso-alvo').exists()).toBe(false);
  });

  it('?alvo= abre o alvo pedido', async () => {
    useRoute().query = { alvo: 'tese:2' };
    const wrapper = await montar();
    expect(achar(wrapper, 'alvo-nome').text()).toBe('Auxílio-acidente');
    expect(achar(wrapper, 'selo').text()).toBe('Profile Fast');
  });

  it('números da Etapa: sem dados ainda; "Passar pra Sozinha" move o Marcador para depois dela (ajuste não salvo)', async () => {
    const corpo = dados();
    corpo.numeros = {
      padrao: {
        'fase-assinatura': {
          enviadas: 2,
          rascunhos: { igual: 19, editado: 1, descartado: 0 },
          chamou_equipe: 3,
          sugerir_sozinha: true,
        },
      },
    };
    RamonIaAtendimentoAPI.get.mockResolvedValue({ data: corpo });
    const wrapper = await montar();
    expect(achar(wrapper, 'numeros-vazio').exists()).toBe(true);

    await clicar(wrapper, 'etapa-fase-assinatura');
    expect(achar(wrapper, 'numeros-linha').text()).toContain(
      '19 unchanged · 1 edited · 0 discarded'
    );
    expect(achar(wrapper, 'etapa-fase-assinatura').text()).toContain('Draft');
    await clicar(wrapper, 'passar-sozinha');
    expect(achar(wrapper, 'etapa-fase-assinatura').text()).toContain(
      'On its own'
    );
    expect(achar(wrapper, 'etapa-fase-ultima-chance').text()).toContain(
      'Draft'
    );
    expect(achar(wrapper, 'sugestao-sozinha').exists()).toBe(false);
    expect(achar(wrapper, 'nao-salvas').exists()).toBe(true);
  });

  it('"Testar este perfil": sem IA fica desligado; com IA abre o Testar com o cfg da tela (não salvo) e a tese', async () => {
    let wrapper = await montar();
    await abrirMais(wrapper);
    // desligado, mas focável (aria-disabled): o teclado chega ao item e lê o motivo, escrito nele
    const desligado = achar(wrapper, 'testar-perfil');
    expect(desligado.attributes('disabled')).toBeUndefined();
    expect(desligado.attributes('aria-disabled')).toBe('true');
    expect(achar(wrapper, 'testar-perfil-motivo').exists()).toBe(true);
    expect(desligado.attributes('aria-describedby')).toBe(
      achar(wrapper, 'testar-perfil-motivo').attributes('id')
    );
    await desligado.trigger('click');
    expect(useRouter().push).not.toHaveBeenCalled();

    // tese → o assistente da caixa dela (o servidor já cai no global); padrão → o global
    const corpo = { ...dados(), assistente_id: 7 };
    corpo.teses[1].assistente_id = 9;
    RamonIaAtendimentoAPI.get.mockResolvedValue({ data: corpo });
    useRoute().query = { alvo: 'tese:2' };
    wrapper = await montar();
    await clicar(wrapper, 'perfil-cautelosa');
    await clicar(wrapper, 'testar-perfil');
    expect(useRouter().push).toHaveBeenLastCalledWith({
      name: 'captain_assistants_playground_index',
      params: { assistantId: 9 },
      state: { perfilTeste: { base: 'cautelosa' }, thesisId: 2 },
    });

    // volta do Testar: o não salvo reaparece (no alvo em que estava)
    useRoute().query = {};
    wrapper = await montar();
    expect(achar(wrapper, 'alvo-nome').text()).toBe('Auxílio-acidente');
    expect(achar(wrapper, 'selo').text()).toBe('Profile Cautious');
    expect(achar(wrapper, 'nao-salvas').exists()).toBe(true);

    await clicar(wrapper, 'alvo-padrao');
    await clicar(wrapper, 'testar-perfil');
    expect(useRouter().push.mock.lastCall[0].params.assistantId).toBe(7);
  });

  it('"Testar este perfil" abortado: o guard de saída volta a perguntar e nada fica guardado', async () => {
    RamonIaAtendimentoAPI.get.mockResolvedValue({
      data: { ...dados(), assistente_id: 7 },
    });
    useRouter().push.mockResolvedValueOnce({ type: 4 }); // NavigationFailure (aborted)
    const confirmar = vi.spyOn(window, 'confirm');
    const wrapper = await montar();
    const guard = onBeforeRouteLeave.mock.lastCall[0];
    await clicar(wrapper, 'perfil-cautelosa');
    await clicar(wrapper, 'testar-perfil');
    await flushPromises();

    // pergunta na janela do kit, não na caixa cinza do navegador
    const ficar = guard();
    await flushPromises();
    expect(achar(wrapper, 'sair-sem-salvar').exists()).toBe(true);
    await clicar(wrapper, 'confirm-modal-cancel');
    await expect(ficar).resolves.toBe(false);
    expect(achar(wrapper, 'sair-sem-salvar').exists()).toBe(false);
    expect(confirmar).not.toHaveBeenCalled();
    expect(retomarTela()).toBeNull();

    // segunda navegação com a janela aberta: a primeira fica (false)
    const primeira = guard();
    const sair = guard();
    await expect(primeira).resolves.toBe(false);
    await flushPromises();
    await clicar(wrapper, 'confirm-modal-confirm');
    await expect(sair).resolves.toBe(true);
    confirmar.mockRestore();
  });

  // IA-12 (7.2): carregando com esqueleto da lista + detalhe; erro no aviso do kit.
  it('carregando: esqueleto, não o texto "Carregando…"', async () => {
    RamonIaAtendimentoAPI.get.mockReturnValueOnce(new Promise(() => {}));
    const wrapper = await montar();
    expect(achar(wrapper, 'como-ia-carregando').exists()).toBe(true);
  });

  it('erro: aviso do kit, e Tentar de novo carrega', async () => {
    RamonIaAtendimentoAPI.get.mockRejectedValueOnce(new Error('x'));
    const wrapper = await montar();
    await achar(wrapper, 'aviso-falha-tentar').trigger('click');
    await flushPromises();
    expect(achar(wrapper, 'aviso-falha').exists()).toBe(false);
    expect(achar(wrapper, 'alvo-nome').exists()).toBe(true);
  });
});
