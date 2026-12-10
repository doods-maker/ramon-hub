import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils';
import { reactive } from 'vue';
import Calculos from '../Calculos.vue';
import ContactAPI from 'dashboard/api/contacts';
import LeadsAPI from 'dashboard/api/leads';
import RamonCalculosAPI from 'dashboard/api/ramonCalculos';
import CalculosAPI from 'dashboard/api/calculos';

// Rota simulada: reativa pra que router.push (mockado) dispare o watch do
// componente, do mesmo jeito que a navegação real faria.
const routeParams = reactive({});
const routeQuery = reactive({});
const navegar = ({ params = {}, query = {} }) => {
  Object.keys(routeParams).forEach(key => delete routeParams[key]);
  Object.assign(routeParams, params);
  Object.keys(routeQuery).forEach(key => delete routeQuery[key]);
  Object.assign(routeQuery, query);
};
const push = vi.fn(navegar);
const replace = vi.fn(navegar);

const alertSpy = vi.fn();
vi.mock('dashboard/composables', () => ({
  useAlert: (...a) => alertSpy(...a),
}));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k) }),
}));
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: routeParams, query: routeQuery }),
  useRouter: () => ({ push, replace }),
}));
vi.mock('dashboard/api/contacts', () => ({
  default: { search: vi.fn() },
}));
vi.mock('dashboard/api/leads', () => ({
  default: { get: vi.fn(), show: vi.fn() },
}));
vi.mock('dashboard/api/ramonCalculos', () => ({
  default: { advboxCustomers: vi.fn(), criarCaso: vi.fn(), rascunho: vi.fn() },
}));
vi.mock('dashboard/api/calculos', () => ({
  default: {
    historico: vi.fn(),
    reabrir: vi.fn(),
    delete: vi.fn(),
    vincular: vi.fn(),
  },
}));
const abrirLeadNoFunil = vi.fn();
vi.mock('../../composables/useAbrirNoFunil', () => ({
  useAbrirNoFunil: () => ({ abrirLead: abrirLeadNoFunil }),
}));
// LeadSimulador tem specs próprios — aqui só confirmamos que recebeu o lead certo.
vi.mock('../../components/conversation/LeadSimulador.vue', () => ({
  default: {
    name: 'LeadSimulador',
    props: ['lead', 'inicial', 'seguradoNome', 'ultimaSimulacao'],
    emits: ['calculou'],
    template: '<div data-testid="stub-simulador">{{ lead.id }}</div>',
  },
}));

const mountOptions = {
  global: {
    mocks: {
      $t: (key, params) => (params ? `${key} ${JSON.stringify(params)}` : key),
    },
    // o destino fica no data-to; atributos e classes passam para o <a>
    stubs: {
      RouterLink: {
        props: ['to'],
        template: '<a :data-to="JSON.stringify(to)"><slot /></a>',
      },
    },
  },
};

// A tela abre na calculadora (cálculo rápido); a busca de pessoa é o outro modo.
const mountBusca = async () => {
  const wrapper = mount(Calculos, mountOptions);
  await flushPromises();
  await wrapper.find('[data-testid="calculos-modo-busca"]').trigger('click');
  return wrapper;
};

const search = async (wrapper, term) => {
  await wrapper.find('[data-testid="pessoa-search"]').setValue(term);
  await new Promise(resolve => {
    setTimeout(resolve, 320); // debounce de 300ms
  });
  await flushPromises();
};

// A rota simulada é compartilhada: tela de um teste não pode reagir no outro.
enableAutoUnmount(afterEach);

beforeEach(() => {
  Object.keys(routeParams).forEach(key => delete routeParams[key]);
  Object.keys(routeQuery).forEach(key => delete routeQuery[key]);
  push.mockReset();
  push.mockImplementation(navegar);
  replace.mockClear();
  ContactAPI.search.mockReset();
  LeadsAPI.get.mockReset();
  LeadsAPI.show.mockReset();
  RamonCalculosAPI.advboxCustomers.mockReset();
  RamonCalculosAPI.criarCaso.mockReset();
  RamonCalculosAPI.rascunho.mockReset();
  RamonCalculosAPI.rascunho.mockResolvedValue({
    data: { id: 77, name: 'Cálculo rápido' },
  });
  CalculosAPI.historico.mockReset();
  CalculosAPI.reabrir.mockReset();
  CalculosAPI.delete.mockReset();
  CalculosAPI.historico.mockResolvedValue({ data: { payload: [] } });
});

// Histórico liga e desliga pelo "⋯" da página (7.1): abre o menu e clica no item.
const ligarHistorico = async wrapper => {
  await wrapper.find('[data-testid="pagina-mais-acoes"]').trigger('click');
  await wrapper
    .find('[data-testid="calculos-historico-toggle"]')
    .trigger('click');
};

describe('Calculos.vue', () => {
  it('abre na calculadora, sem pedir nome', async () => {
    const wrapper = mount(Calculos, mountOptions);
    await flushPromises();

    expect(RamonCalculosAPI.rascunho).toHaveBeenCalledTimes(1);
    expect(wrapper.find('[data-testid="pessoa-search"]').exists()).toBe(false);
    const stub = wrapper.findComponent({ name: 'LeadSimulador' });
    expect(stub.props('lead').id).toBe(77);
  });

  it('histórico lista cálculo com data/hora e filtra por cliente', async () => {
    CalculosAPI.historico.mockResolvedValue({
      data: {
        payload: [
          {
            id: 5,
            tipo: 'painel',
            lead_id: 77,
            segurado_nome: 'Maria das Dores',
            der: '2026-03-10',
            created_at: '2026-07-27T14:32:00.000Z',
          },
        ],
      },
    });
    const wrapper = mount(Calculos, mountOptions);
    await flushPromises();

    await ligarHistorico(wrapper);
    await flushPromises();

    expect(CalculosAPI.historico).toHaveBeenCalledWith('');
    const item = wrapper.find('[data-testid="calculos-historico-item"]');
    expect(item.text()).toContain('Maria das Dores');
    expect(item.text()).toContain('HIST_LINHA_DER');

    await wrapper
      .find('[data-testid="calculos-historico-busca"]')
      .setValue('Maria');
    await new Promise(resolve => {
      setTimeout(resolve, 320); // debounce de 300ms
    });
    await flushPromises();
    expect(CalculosAPI.historico).toHaveBeenLastCalledWith('Maria');
  });

  it('reabrir cálculo do rascunho remonta o simulador com o estado salvo', async () => {
    CalculosAPI.historico.mockResolvedValue({
      data: {
        payload: [
          {
            id: 5,
            tipo: 'pensao',
            lead_id: 77,
            segurado_nome: 'Maria das Dores',
            created_at: '2026-07-27T14:32:00.000Z',
          },
        ],
      },
    });
    CalculosAPI.reabrir.mockResolvedValue({
      data: {
        lead_id: 77,
        tipo: 'pensao',
        params: { der: '2026-03-10' },
        cnis: { filename: 'cnis.pdf' },
      },
    });
    const wrapper = mount(Calculos, mountOptions);
    await flushPromises();
    await ligarHistorico(wrapper);
    await flushPromises();

    await wrapper
      .find('[data-testid="calculos-historico-item"]')
      .trigger('click');
    await flushPromises();

    expect(CalculosAPI.reabrir).toHaveBeenCalledWith(5, undefined, false);
    // mesmo lead do rascunho: fica na tela, sem navegar
    expect(push).not.toHaveBeenCalled();
    const stub = wrapper.findComponent({ name: 'LeadSimulador' });
    expect(stub.props('inicial').tipo).toBe('pensao');
    expect(stub.props('inicial').cnis.filename).toBe('cnis.pdf');
  });

  it('nome digitado vai pro simulador e some ao reentrar na calculadora', async () => {
    const wrapper = mount(Calculos, mountOptions);
    await flushPromises();

    await wrapper
      .find('[data-testid="calculos-segurado-nome"]')
      .setValue('Dona Zilda');
    const stub = wrapper.findComponent({ name: 'LeadSimulador' });
    expect(stub.props('seguradoNome')).toBe('Dona Zilda');

    // sair pra busca e voltar = entrada limpa, como o CNIS
    await wrapper.find('[data-testid="calculos-modo-busca"]').trigger('click');
    await wrapper
      .find('[data-testid="calculos-modo-calculadora"]')
      .trigger('click');
    await flushPromises();

    expect(
      wrapper.find('[data-testid="calculos-segurado-nome"]').element.value
    ).toBe('');
  });

  it('reabrir cálculo do rascunho repõe o nome do histórico', async () => {
    CalculosAPI.historico.mockResolvedValue({
      data: {
        payload: [
          {
            id: 5,
            tipo: 'painel',
            lead_id: 77,
            segurado_nome: 'Dona Zilda',
            created_at: '2026-07-27T14:32:00.000Z',
          },
        ],
      },
    });
    CalculosAPI.reabrir.mockResolvedValue({
      data: { lead_id: 77, tipo: 'painel', params: {}, cnis: null },
    });
    const wrapper = mount(Calculos, mountOptions);
    await flushPromises();
    await ligarHistorico(wrapper);
    await flushPromises();
    await wrapper
      .find('[data-testid="calculos-historico-item"]')
      .trigger('click');
    await flushPromises();

    expect(
      wrapper.find('[data-testid="calculos-segurado-nome"]').element.value
    ).toBe('Dona Zilda');
  });

  describe('reabrir com segurança (K2)', () => {
    const abrirHistorico = async item => {
      CalculosAPI.historico.mockResolvedValue({ data: { payload: [item] } });
      const wrapper = mount(Calculos, mountOptions);
      await flushPromises();
      await ligarHistorico(wrapper);
      await flushPromises();
      await wrapper
        .find('[data-testid="calculos-historico-item"]')
        .trigger('click');
      await flushPromises();
      return wrapper;
    };
    const itemLead = {
      id: 9,
      tipo: 'painel',
      lead_id: 40,
      segurado_nome: 'João Carlos Pereira',
      created_at: '2026-09-28T14:32:00.000Z',
      substitui_cnis: true,
    };

    it('lead com outro CNIS: pergunta antes e "Abrir no meu rascunho" não toca o lead', async () => {
      CalculosAPI.reabrir.mockResolvedValue({
        data: { lead_id: 77, tipo: 'painel', params: {}, cnis: null },
      });
      const wrapper = await abrirHistorico(itemLead);

      expect(CalculosAPI.reabrir).not.toHaveBeenCalled();
      expect(wrapper.find('[data-testid="confirm-modal-alt"]').exists()).toBe(
        true
      );
      await wrapper.find('[data-testid="confirm-modal-alt"]').trigger('click');
      await flushPromises();

      expect(CalculosAPI.reabrir).toHaveBeenCalledWith(9, 'rascunho', false);
      expect(push).not.toHaveBeenCalled();
      expect(
        wrapper.find('[data-testid="calculos-segurado-nome"]').element.value
      ).toBe('João Carlos Pereira');
    });

    it('"Substituir" reabre no próprio lead e navega pra ele', async () => {
      CalculosAPI.reabrir.mockResolvedValue({
        data: { lead_id: 40, tipo: 'painel', params: {}, cnis: null },
      });
      const wrapper = await abrirHistorico(itemLead);
      await wrapper
        .find('[data-testid="confirm-modal-confirm"]')
        .trigger('click');
      await flushPromises();

      expect(CalculosAPI.reabrir).toHaveBeenCalledWith(9, undefined, true);
      expect(push).toHaveBeenCalledWith({
        name: 'ramon_calculos_lead',
        params: { leadId: 40 },
      });
    });

    it('erro ao reabrir vira aviso e a lista continua', async () => {
      CalculosAPI.reabrir.mockRejectedValue(new Error('x'));
      const wrapper = await abrirHistorico({
        ...itemLead,
        substitui_cnis: false,
      });
      expect(alertSpy).toHaveBeenCalledWith('RAMON.CALCULOS.REABRIR_ERRO');
      expect(
        wrapper.find('[data-testid="calculos-historico-item"]').exists()
      ).toBe(true);
    });
  });

  it('"Vincular a cliente" abre a janela de escolha do caso (K3)', async () => {
    CalculosAPI.historico.mockResolvedValue({
      data: {
        payload: [
          {
            id: 5,
            tipo: 'painel',
            lead_id: 77,
            rascunho: true,
            created_at: '2026-07-27T14:32:00.000Z',
          },
        ],
      },
    });
    const wrapper = mount(Calculos, mountOptions);
    await flushPromises();
    await ligarHistorico(wrapper);
    await flushPromises();
    await wrapper
      .find('[data-testid="calculos-historico-vincular-5"]')
      .trigger('click');
    expect(wrapper.find('[data-testid="vincular-calculo"]').exists()).toBe(
      true
    );
  });

  describe('histórico com autor, valor e apagar seguro (K7)', () => {
    const abrir = async item => {
      CalculosAPI.historico.mockResolvedValue({ data: { payload: [item] } });
      const wrapper = mount(Calculos, mountOptions);
      await flushPromises();
      await ligarHistorico(wrapper);
      await flushPromises();
      return wrapper;
    };
    const item = {
      id: 31,
      tipo: 'painel',
      lead_id: 77,
      segurado_nome: 'João Carlos Pereira',
      created_at: '2026-10-05T09:40:00Z',
      user_name: 'Eduardo Schlata',
      valor: '3651.92',
      pode_apagar: true,
    };

    it('mostra quem calculou e o valor principal', async () => {
      const wrapper = await abrir(item);
      const linha = wrapper.find('[data-testid="calculos-historico-item"]');
      expect(linha.text()).toContain('RAMON.CALCULOS.HIST_POR');
      expect(linha.text()).toContain('Eduardo Schlata');
      expect(
        wrapper.find('[data-testid="calculos-historico-valor"]').text()
      ).toContain('3.651,92');
    });

    it('apagar pergunta antes e só aparece pra quem pode', async () => {
      CalculosAPI.delete.mockResolvedValue({});
      const wrapper = await abrir(item);
      await wrapper
        .find('[data-testid="calculos-historico-apagar-31"]')
        .trigger('click');
      expect(CalculosAPI.delete).not.toHaveBeenCalled();
      await wrapper
        .find('[data-testid="confirm-modal-confirm"]')
        .trigger('click');
      await flushPromises();
      expect(CalculosAPI.delete).toHaveBeenCalledWith(31);
      expect(
        wrapper.find('[data-testid="calculos-historico-item"]').exists()
      ).toBe(false);

      const alheio = await abrir({ ...item, pode_apagar: false });
      expect(
        alheio.find('[data-testid="calculos-historico-apagar-31"]').exists()
      ).toBe(false);
    });

    it('erro ao apagar vira aviso e a lista continua', async () => {
      CalculosAPI.delete.mockRejectedValue(new Error('x'));
      const wrapper = await abrir(item);
      await wrapper
        .find('[data-testid="calculos-historico-apagar-31"]')
        .trigger('click');
      await wrapper
        .find('[data-testid="confirm-modal-confirm"]')
        .trigger('click');
      await flushPromises();
      expect(alertSpy).toHaveBeenCalledWith('RAMON.CALCULOS.APAGAR_ERRO');
      expect(
        wrapper.find('[data-testid="calculos-historico-item"]').exists()
      ).toBe(true);
    });
  });

  it('erro ao abrir a calculadora permite tentar de novo', async () => {
    RamonCalculosAPI.rascunho.mockRejectedValueOnce(new Error('down'));
    const wrapper = mount(Calculos, mountOptions);
    await flushPromises();

    expect(
      wrapper.find('[data-testid="calculos-rascunho-error"]').attributes('role')
    ).toBe('alert');
    await wrapper
      .find(
        '[data-testid="calculos-rascunho-error"] [data-testid="aviso-falha-tentar"]'
      )
      .trigger('click');
    await flushPromises();

    expect(
      wrapper.findComponent({ name: 'LeadSimulador' }).props('lead').id
    ).toBe(77);
  });

  it('busca pessoa e, com 1 lead só, navega e renderiza o Simulador direto', async () => {
    ContactAPI.search.mockResolvedValue({
      data: {
        payload: [
          { id: 1, name: 'Maria das Dores', phone_number: '+5548999990000' },
        ],
      },
    });
    LeadsAPI.get.mockResolvedValue({
      data: { payload: [{ id: 9, name: 'Lead único' }] },
    });
    LeadsAPI.show.mockResolvedValue({
      data: {
        id: 9,
        name: 'Lead único',
        contact_name: 'Maria das Dores',
        thesis_name: 'Auxílio-acidente',
      },
    });

    const wrapper = await mountBusca();
    await search(wrapper, 'Maria');

    expect(wrapper.find('[data-testid="pessoa-result"]').text()).toContain(
      'Maria das Dores'
    );

    await wrapper.find('[data-testid="pessoa-result"]').trigger('click');
    await flushPromises();

    expect(LeadsAPI.get).toHaveBeenCalledWith({ contact_id: 1 });
    expect(push).toHaveBeenCalledWith({
      name: 'ramon_calculos_lead',
      params: { leadId: 9 },
    });

    await flushPromises();
    expect(LeadsAPI.show).toHaveBeenCalledWith(9);
    const stub = wrapper.findComponent({ name: 'LeadSimulador' });
    expect(stub.exists()).toBe(true);
    expect(stub.props('lead').id).toBe(9);
  });

  it('com mais de um lead, lista tese/data pra escolher antes de simular', async () => {
    ContactAPI.search.mockResolvedValue({
      data: { payload: [{ id: 2, name: 'João Pedro' }] },
    });
    LeadsAPI.get.mockResolvedValue({
      data: {
        payload: [
          {
            id: 10,
            thesis_name: 'Auxílio-doença',
            stage_entered_at: '2026-01-05',
          },
          {
            id: 11,
            thesis_name: 'Aposentadoria',
            stage_entered_at: '2026-03-10',
          },
        ],
      },
    });
    LeadsAPI.show.mockResolvedValue({
      data: { id: 11, name: 'Lead 11', contact_name: 'João Pedro' },
    });

    const wrapper = await mountBusca();
    await search(wrapper, 'João');
    await wrapper.find('[data-testid="pessoa-result"]').trigger('click');
    await flushPromises();

    expect(push).not.toHaveBeenCalled();
    const items = wrapper.findAll('[data-testid="calculos-lead-item"]');
    expect(items).toHaveLength(2);
    expect(items[1].text()).toContain('Aposentadoria');

    await items[1].trigger('click');
    expect(push).toHaveBeenCalledWith({
      name: 'ramon_calculos_lead',
      params: { leadId: 11 },
    });

    await flushPromises();
    const stub = wrapper.findComponent({ name: 'LeadSimulador' });
    expect(stub.props('lead').id).toBe(11);
  });

  it('sem lead pro contato, mostra estado vazio com orientação', async () => {
    ContactAPI.search.mockResolvedValue({
      data: { payload: [{ id: 3, name: 'Ana Beatriz' }] },
    });
    LeadsAPI.get.mockResolvedValue({ data: { payload: [] } });

    const wrapper = await mountBusca();
    await search(wrapper, 'Ana');
    await wrapper.find('[data-testid="pessoa-result"]').trigger('click');
    await flushPromises();

    expect(push).not.toHaveBeenCalled();
    const empty = wrapper.find('[data-testid="calculos-empty"]');
    expect(empty.exists()).toBe(true);
    expect(empty.text()).toContain('RAMON.CALCULOS.EMPTY_NO_LEAD');
    expect(empty.text()).toContain('Ana Beatriz');
  });

  it('busca no AdvBox só sob demanda e lista cadastros', async () => {
    ContactAPI.search.mockResolvedValue({ data: { payload: [] } });
    RamonCalculosAPI.advboxCustomers.mockResolvedValue({
      data: {
        payload: [
          { id: 7, name: 'José do AdvBox', identification: '52998224725' },
        ],
      },
    });

    const wrapper = await mountBusca();
    await search(wrapper, 'José');

    // Digitar não chama o AdvBox — só o clique no botão.
    expect(RamonCalculosAPI.advboxCustomers).not.toHaveBeenCalled();

    await wrapper.find('[data-testid="advbox-search"]').trigger('click');
    await flushPromises();

    expect(RamonCalculosAPI.advboxCustomers).toHaveBeenCalledTimes(1);
    expect(RamonCalculosAPI.advboxCustomers).toHaveBeenCalledWith('José');
    const result = wrapper.find('[data-testid="advbox-result"]');
    expect(result.text()).toContain('José do AdvBox');
    expect(result.text()).toContain('52998224725');
  });

  it('escolher cadastro do AdvBox cria caso e navega pro lead', async () => {
    ContactAPI.search.mockResolvedValue({ data: { payload: [] } });
    RamonCalculosAPI.advboxCustomers.mockResolvedValue({
      data: {
        payload: [
          {
            id: 7,
            name: 'José do AdvBox',
            identification: '52998224725',
            cellphone: '48999887766',
            birthdate: '1980-05-10',
            email: null,
          },
        ],
      },
    });
    RamonCalculosAPI.criarCaso.mockResolvedValue({
      data: { contact: { id: 4, name: 'José do AdvBox' }, leads: [{ id: 33 }] },
    });
    LeadsAPI.show.mockResolvedValue({
      data: { id: 33, name: 'José do AdvBox', contact_name: 'José do AdvBox' },
    });

    const wrapper = await mountBusca();
    await search(wrapper, 'José');
    await wrapper.find('[data-testid="advbox-search"]').trigger('click');
    await flushPromises();
    await wrapper.find('[data-testid="advbox-result"]').trigger('click');
    await flushPromises();

    expect(RamonCalculosAPI.criarCaso).toHaveBeenCalledWith({
      nome: 'José do AdvBox',
      cpf: '52998224725',
      telefone: '48999887766',
      nascimento: '1980-05-10',
      email: null,
    });
    expect(push).toHaveBeenCalledWith({
      name: 'ramon_calculos_lead',
      params: { leadId: 33 },
    });
  });

  it('lead aberto direto passa a última simulação pro simulador (K4)', async () => {
    const ultima = { mensal: '1825.96', atrasados: '23737.48' };
    LeadsAPI.show.mockResolvedValue({
      data: {
        id: 42,
        name: 'João',
        custom_attributes: { ultima_simulacao: ultima },
      },
    });
    routeParams.leadId = 42;
    const wrapper = mount(Calculos, mountOptions);
    await flushPromises();
    expect(
      wrapper.findComponent({ name: 'LeadSimulador' }).props('ultimaSimulacao')
    ).toEqual(ultima);
  });

  it('contato do hub sem lead ganha botão de criar caso de cálculo', async () => {
    ContactAPI.search.mockResolvedValue({
      data: { payload: [{ id: 3, name: 'Ana Beatriz' }] },
    });
    LeadsAPI.get.mockResolvedValue({ data: { payload: [] } });
    RamonCalculosAPI.criarCaso.mockResolvedValue({
      data: { contact: { id: 3, name: 'Ana Beatriz' }, leads: [{ id: 44 }] },
    });
    LeadsAPI.show.mockResolvedValue({
      data: { id: 44, name: 'Ana Beatriz', contact_name: 'Ana Beatriz' },
    });

    const wrapper = await mountBusca();
    await search(wrapper, 'Ana');
    await wrapper.find('[data-testid="pessoa-result"]').trigger('click');
    await flushPromises();

    await wrapper.find('[data-testid="create-case"]').trigger('click');
    await flushPromises();

    expect(RamonCalculosAPI.criarCaso).toHaveBeenCalledWith({ contact_id: 3 });
    expect(push).toHaveBeenCalledWith({
      name: 'ramon_calculos_lead',
      params: { leadId: 44 },
    });
  });

  it('erro do AdvBox mostra mensagem e permite tentar de novo', async () => {
    ContactAPI.search.mockResolvedValue({ data: { payload: [] } });
    RamonCalculosAPI.advboxCustomers.mockRejectedValueOnce(new Error('down'));

    const wrapper = await mountBusca();
    await search(wrapper, 'José');
    await wrapper.find('[data-testid="advbox-search"]').trigger('click');
    await flushPromises();

    expect(wrapper.find('[data-testid="advbox-error"]').exists()).toBe(true);

    RamonCalculosAPI.advboxCustomers.mockResolvedValueOnce({
      data: { payload: [] },
    });
    await wrapper.find('[data-testid="advbox-search"]').trigger('click');
    await flushPromises();

    expect(wrapper.find('[data-testid="advbox-error"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="advbox-empty"]').exists()).toBe(true);
  });

  // CL-15 (7.2): o erro do ADVBOX é o aviso do kit, com "Tentar de novo" ali mesmo.
  it('erro do AdvBox é o aviso do kit, e o Tentar de novo busca de novo', async () => {
    ContactAPI.search.mockResolvedValue({ data: { payload: [] } });
    RamonCalculosAPI.advboxCustomers.mockRejectedValueOnce(new Error('down'));
    const wrapper = await mountBusca();
    await search(wrapper, 'José');
    await wrapper.find('[data-testid="advbox-search"]').trigger('click');
    await flushPromises();
    RamonCalculosAPI.advboxCustomers.mockResolvedValueOnce({
      data: { payload: [] },
    });
    await wrapper
      .find('[data-testid="advbox-error"] [data-testid="aviso-falha-tentar"]')
      .trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="advbox-empty"]').exists()).toBe(true);
  });

  // CL-01: o cálculo reaberto de uma pessoa não pode nascer no lead de outra.
  describe('trocar de lead não leva o cálculo reaberto (CL-01)', () => {
    const reabrirDoRascunho = async () => {
      CalculosAPI.historico.mockResolvedValue({
        data: {
          payload: [
            {
              id: 5,
              tipo: 'painel',
              lead_id: 77,
              segurado_nome: 'Fulana de Teste',
              created_at: '2026-07-27T14:32:00.000Z',
            },
          ],
        },
      });
      CalculosAPI.reabrir.mockResolvedValue({
        data: {
          lead_id: 77,
          tipo: 'painel',
          params: { nascimento: '1970-01-01' },
          cnis: { filename: 'cnis-da-fulana.pdf' },
        },
      });
      LeadsAPI.show.mockResolvedValue({
        data: { id: 9, name: 'Lead do Beltrano', contact_name: 'Beltrano' },
      });
      const wrapper = mount(Calculos, mountOptions);
      await flushPromises();
      await ligarHistorico(wrapper);
      await flushPromises();
      await wrapper
        .find('[data-testid="calculos-historico-item"]')
        .trigger('click');
      await flushPromises();
      const stub = wrapper.findComponent({ name: 'LeadSimulador' });
      expect(stub.props('inicial').cnis.filename).toBe('cnis-da-fulana.pdf');
      return wrapper;
    };

    it('Histórico → "Calcular para um cliente" → outra pessoa: simulador limpo', async () => {
      ContactAPI.search.mockResolvedValue({
        data: { payload: [{ id: 1, name: 'Beltrano' }] },
      });
      LeadsAPI.get.mockResolvedValue({ data: { payload: [{ id: 9 }] } });
      const wrapper = await reabrirDoRascunho();

      await wrapper
        .find('[data-testid="calculos-modo-busca"]')
        .trigger('click');
      await search(wrapper, 'Beltrano');
      await wrapper.find('[data-testid="pessoa-result"]').trigger('click');
      await flushPromises();

      const stub = wrapper.findComponent({ name: 'LeadSimulador' });
      expect(stub.props('lead').id).toBe(9);
      expect(stub.props('inicial')).toBeNull();
    });

    it('cálculo na tela → Ctrl+K em outro lead: simulador limpo', async () => {
      const wrapper = await reabrirDoRascunho();

      // o atalho (useRamonLeadHotKeys) faz push pra ramon_calculos_lead
      push({ name: 'ramon_calculos_lead', params: { leadId: '9' } });
      await flushPromises();

      const stub = wrapper.findComponent({ name: 'LeadSimulador' });
      expect(stub.props('lead').id).toBe(9);
      expect(stub.props('inicial')).toBeNull();
    });

    it('respostas fora de ordem: vale o último lead pedido', async () => {
      const pendentes = {};
      LeadsAPI.show.mockImplementation(
        id =>
          new Promise(resolve => {
            pendentes[id] = () =>
              resolve({ data: { id: Number(id), name: `Lead ${id}` } });
          })
      );
      const wrapper = mount(Calculos, mountOptions);
      await flushPromises();

      push({ name: 'ramon_calculos_lead', params: { leadId: '9' } }); // B, lento
      await flushPromises();
      push({ name: 'ramon_calculos_lead', params: { leadId: '42' } }); // C, rápido
      await flushPromises();
      pendentes['42']();
      await flushPromises();
      pendentes['9'](); // B responde por último
      await flushPromises();

      const stub = wrapper.findComponent({ name: 'LeadSimulador' });
      expect(stub.props('lead').id).toBe(42);
      expect(wrapper.find('[data-testid="calculos-skeleton"]').exists()).toBe(
        false
      );
    });

    it('reabrir no próprio lead continua abrindo o cálculo dele', async () => {
      CalculosAPI.historico.mockResolvedValue({
        data: {
          payload: [
            {
              id: 9,
              tipo: 'painel',
              lead_id: 40,
              created_at: '2026-09-28T14:32:00.000Z',
            },
          ],
        },
      });
      CalculosAPI.reabrir.mockResolvedValue({
        data: { lead_id: 40, tipo: 'painel', params: {}, cnis: null },
      });
      LeadsAPI.show.mockResolvedValue({ data: { id: 40, name: 'Lead 40' } });
      const wrapper = mount(Calculos, mountOptions);
      await flushPromises();
      await ligarHistorico(wrapper);
      await flushPromises();
      await wrapper
        .find('[data-testid="calculos-historico-item"]')
        .trigger('click');
      await flushPromises();

      const stub = wrapper.findComponent({ name: 'LeadSimulador' });
      expect(stub.props('lead').id).toBe(40);
      expect(stub.props('inicial').lead_id).toBe(40);
    });
  });

  // CL-03: a linha do Dossiê chega com ?calculo=<id> e abre aquele cálculo.
  describe('abrir um cálculo pelo Dossiê (CL-03)', () => {
    const abrirPeloDossie = async () => {
      alertSpy.mockClear();
      LeadsAPI.show.mockResolvedValue({ data: { id: 40, name: 'Lead 40' } });
      routeParams.leadId = '40';
      routeQuery.calculo = '9';
      const wrapper = mount(Calculos, mountOptions);
      await flushPromises();
      return wrapper;
    };

    it('reabre o cálculo da linha no simulador do lead', async () => {
      CalculosAPI.reabrir.mockResolvedValue({
        data: { lead_id: 40, tipo: 'elegibilidade', params: {}, cnis: null },
      });
      const wrapper = await abrirPeloDossie();

      expect(CalculosAPI.reabrir).toHaveBeenCalledWith('9', undefined, false);
      const stub = wrapper.findComponent({ name: 'LeadSimulador' });
      expect(stub.props('inicial').tipo).toBe('elegibilidade');
      // replace tira o ?calculo sem nova entrada: "voltar" vai ao Dossiê
      expect(replace).toHaveBeenCalledWith({
        name: 'ramon_calculos_lead',
        params: { leadId: 40 },
      });
      expect(push).not.toHaveBeenCalled();
    });

    it('lead sem CNIS: a pergunta fala em colocar o CNIS, não em substituir', async () => {
      CalculosAPI.reabrir.mockRejectedValueOnce({
        response: {
          status: 409,
          data: {
            error: 'LEAD_SEM_CNIS',
            lead_tem_cnis: false,
            created_at: '2026-12-02T10:00:00.000Z',
          },
        },
      });
      const wrapper = await abrirPeloDossie();

      expect(wrapper.text()).toContain(
        'RAMON.CALCULOS.REABRIR_TITULO_SEM_CNIS'
      );
      expect(wrapper.text()).not.toContain('RAMON.CALCULOS.REABRIR_TITULO ');
      expect(
        wrapper.find('[data-testid="confirm-modal-confirm"]').text()
      ).toContain('RAMON.CALCULOS.REABRIR_USAR');
    });

    it('trocar de lead com a pergunta aberta fecha a pergunta', async () => {
      CalculosAPI.reabrir.mockRejectedValueOnce({
        response: {
          status: 409,
          data: { lead_tem_cnis: true, created_at: '2026-12-02T10:00:00.000Z' },
        },
      });
      const wrapper = await abrirPeloDossie();
      expect(
        wrapper.find('[data-testid="confirm-modal-confirm"]').exists()
      ).toBe(true);

      LeadsAPI.show.mockResolvedValue({ data: { id: 42, name: 'Lead 42' } });
      push({ name: 'ramon_calculos_lead', params: { leadId: '42' } });
      await flushPromises();

      expect(
        wrapper.find('[data-testid="confirm-modal-confirm"]').exists()
      ).toBe(false);
    });

    it('lead que falha ao carregar não reabre o cálculo com o lead anterior', async () => {
      LeadsAPI.show.mockResolvedValueOnce({
        data: { id: 30, name: 'Lead 30' },
      });
      routeParams.leadId = '30';
      const wrapper = mount(Calculos, mountOptions);
      await flushPromises();

      LeadsAPI.show.mockRejectedValueOnce(new Error('rede'));
      push({
        name: 'ramon_calculos_lead',
        params: { leadId: '40' },
        query: { calculo: '9' },
      });
      await flushPromises();

      expect(CalculosAPI.reabrir).not.toHaveBeenCalled();
      expect(
        wrapper.find('[data-testid="calculos-error"]').attributes('role')
      ).toBe('alert');
      // título de reserva (7.1): a página não fica sem título
      expect(wrapper.find('h1').text()).toBe('RAMON.CALCULOS.TITLE');
    });

    it('trocou de lead antes do reabrir responder: a resposta é descartada', async () => {
      let responder;
      CalculosAPI.reabrir.mockReturnValueOnce(
        new Promise(resolve => {
          responder = resolve;
        })
      );
      const wrapper = await abrirPeloDossie();

      LeadsAPI.show.mockResolvedValue({ data: { id: 42, name: 'Lead 42' } });
      push({ name: 'ramon_calculos_lead', params: { leadId: '42' } });
      await flushPromises();
      responder({
        data: { lead_id: 40, tipo: 'elegibilidade', params: {}, cnis: null },
      });
      await flushPromises();

      const stub = wrapper.findComponent({ name: 'LeadSimulador' });
      expect(stub.props('lead').id).toBe(42);
      expect(stub.props('inicial')).toBeNull();
      expect(replace).not.toHaveBeenCalled();
      expect(routeParams.leadId).toBe('42');
    });

    it('lead com outro CNIS: pergunta antes de substituir', async () => {
      CalculosAPI.reabrir
        .mockRejectedValueOnce({
          response: {
            status: 409,
            data: { created_at: '2026-12-02T10:00:00.000Z' },
          },
        })
        .mockResolvedValueOnce({
          data: { lead_id: 40, tipo: 'elegibilidade', params: {}, cnis: null },
        });
      const wrapper = await abrirPeloDossie();

      expect(alertSpy).not.toHaveBeenCalled();
      expect(
        wrapper.findComponent({ name: 'LeadSimulador' }).props('inicial')
      ).toBeNull();
      // sem rascunho carregado, não há "Abrir no meu rascunho"
      expect(wrapper.find('[data-testid="confirm-modal-alt"]').exists()).toBe(
        false
      );
      await wrapper
        .find('[data-testid="confirm-modal-confirm"]')
        .trigger('click');
      await flushPromises();

      expect(CalculosAPI.reabrir).toHaveBeenLastCalledWith(
        '9',
        undefined,
        true
      );
      expect(
        wrapper.findComponent({ name: 'LeadSimulador' }).props('inicial').tipo
      ).toBe('elegibilidade');
    });
  });

  // CL-06: rede ruim não pode virar "Ninguém encontrado".
  it('busca de pessoa com erro mostra o erro com tentar de novo (CL-06)', async () => {
    ContactAPI.search.mockRejectedValueOnce(new Error('rede'));
    const wrapper = await mountBusca();
    await search(wrapper, 'Beltrano');

    expect(
      wrapper.find('[data-testid="pessoa-search-error"]').attributes('role')
    ).toBe('alert');
    expect(wrapper.text()).not.toContain('RAMON.CALCULOS.SEARCH_EMPTY');

    ContactAPI.search.mockResolvedValueOnce({
      data: { payload: [{ id: 1, name: 'Beltrano' }] },
    });
    await wrapper
      .find(
        '[data-testid="pessoa-search-error"] [data-testid="aviso-falha-tentar"]'
      )
      .trigger('click');
    await flushPromises();
    expect(wrapper.findAll('[data-testid="pessoa-result"]')).toHaveLength(1);
  });

  // CL-02: pelo lead, os cálculos anteriores dele na própria tela.
  describe('Cálculos deste cliente (CL-02)', () => {
    const item = {
      id: 5,
      tipo: 'elegibilidade',
      lead_id: 42,
      created_at: '2026-12-02T13:00:00.000Z',
      user_name: 'Fulana',
      valor: '1500',
    };
    const abrirLead = async () => {
      LeadsAPI.show.mockResolvedValue({
        data: { id: 42, name: 'Lead 42', conversation_id: 900, contact_id: 7 },
      });
      routeParams.leadId = '42';
      const wrapper = mount(Calculos, mountOptions);
      await flushPromises();
      return wrapper;
    };

    it('lista os cálculos do lead e reabre um em 1 clique', async () => {
      CalculosAPI.historico.mockResolvedValue({ data: { payload: [item] } });
      CalculosAPI.reabrir.mockResolvedValue({
        data: { lead_id: 42, tipo: 'elegibilidade', params: {}, cnis: null },
      });
      const wrapper = await abrirLead();

      expect(CalculosAPI.historico).toHaveBeenCalledWith('', '42');
      const linhas = wrapper.findAll(
        '[data-testid="calculos-do-cliente-item"]'
      );
      expect(linhas).toHaveLength(1);
      expect(linhas[0].text()).toContain('RAMON.SIMULADOR.ABA_ELEGIBILIDADE');
      expect(linhas[0].text()).toContain('Fulana');

      await linhas[0].trigger('click');
      await flushPromises();
      expect(CalculosAPI.reabrir).toHaveBeenCalledWith(5, undefined, false);
      expect(
        wrapper.findComponent({ name: 'LeadSimulador' }).props('inicial').tipo
      ).toBe('elegibilidade');
    });

    it('cálculo novo no simulador recarrega a lista, sem esqueleto', async () => {
      CalculosAPI.historico.mockResolvedValue({ data: { payload: [item] } });
      const wrapper = await abrirLead();
      CalculosAPI.historico.mockResolvedValueOnce({
        data: { payload: [{ ...item, id: 6 }, item] },
      });

      wrapper.findComponent({ name: 'LeadSimulador' }).vm.$emit('calculou');
      expect(
        wrapper.find('[data-testid="calculos-do-cliente-esqueleto"]').exists()
      ).toBe(false);
      await flushPromises();

      expect(CalculosAPI.historico).toHaveBeenLastCalledWith('', '42');
      expect(
        wrapper.findAll('[data-testid="calculos-do-cliente-item"]')
      ).toHaveLength(2);
    });

    it('sem cálculo anterior diz isso, só depois da resposta', async () => {
      const wrapper = await abrirLead();
      expect(
        wrapper.find('[data-testid="calculos-do-cliente-vazio"]').exists()
      ).toBe(true);
    });

    it('falha ao carregar não vira vazio e tem tentar de novo', async () => {
      CalculosAPI.historico.mockRejectedValueOnce(new Error('rede'));
      const wrapper = await abrirLead();

      expect(
        wrapper.find('[data-testid="calculos-do-cliente-vazio"]').exists()
      ).toBe(false);
      CalculosAPI.historico.mockResolvedValueOnce({
        data: { payload: [item] },
      });
      await wrapper
        .find(
          '[data-testid="calculos-do-cliente"] [data-testid="aviso-falha-tentar"]'
        )
        .trigger('click');
      await flushPromises();
      expect(
        wrapper.findAll('[data-testid="calculos-do-cliente-item"]')
      ).toHaveLength(1);
    });
  });

  // CL-04 + CL-12: de Cálculos volta à conversa do lead, ao Dossiê e à Linha da Vida.
  describe('caminhos a partir do lead (CL-04, CL-12)', () => {
    const abrirLead = async data => {
      LeadsAPI.show.mockResolvedValue({ data });
      routeParams.leadId = String(data.id);
      const wrapper = mount(Calculos, mountOptions);
      await flushPromises();
      return wrapper;
    };
    const destino = (wrapper, testid) =>
      JSON.parse(
        wrapper.find(`[data-testid="${testid}"]`).attributes('data-to')
      );

    it('"Voltar ao lead" é link (href, nova aba) para a conversa, não o botão primário', async () => {
      const wrapper = await abrirLead({
        id: 42,
        name: 'L',
        conversation_id: 900,
      });
      const voltar = wrapper.find('[data-testid="calculos-voltar-lead"]');
      expect(destino(wrapper, 'calculos-voltar-lead')).toEqual({
        name: 'inbox_conversation',
        params: { conversation_id: 900 },
      });
      expect(voltar.classes()).toEqual(
        expect.arrayContaining(['text-n-blue-11', 'underline'])
      );
    });

    it('sem conversa (caso do AdvBox), "Voltar ao lead" abre o painel do lead no Funil', async () => {
      abrirLeadNoFunil.mockClear();
      const wrapper = await abrirLead({ id: 42, name: 'L' });
      await wrapper
        .find('[data-testid="calculos-voltar-lead-funil"]')
        .trigger('click');
      expect(abrirLeadNoFunil).toHaveBeenCalledWith(42);
    });

    it('tem Dossiê e Linha da Vida, e o cálculo rápido diz que larga o cliente', async () => {
      const wrapper = await abrirLead({ id: 42, name: 'L', contact_id: 7 });
      expect(destino(wrapper, 'calculos-dossie')).toEqual({
        name: 'ramon_lead_dossie',
        params: { leadId: 42 },
      });
      expect(destino(wrapper, 'calculos-linha-da-vida')).toEqual({
        name: 'ramon_linha_da_vida',
        params: { contactId: 7 },
      });
      expect(
        wrapper.find('[data-testid="calculos-novo-calculo"]').text()
      ).toContain('RAMON.CALCULOS.CALCULO_RAPIDO_SEM_CLIENTE');
    });

    it('sem contato, não mostra a Linha da Vida', async () => {
      const wrapper = await abrirLead({ id: 42, name: 'L' });
      expect(
        wrapper.find('[data-testid="calculos-linha-da-vida"]').exists()
      ).toBe(false);
    });
  });
});

describe('campos com nome (CL-19)', () => {
  it('nome do segurado e as duas buscas têm nome para o leitor de tela', async () => {
    const calc = mount(Calculos, mountOptions);
    await flushPromises();
    // o nome do segurado tem rótulo visível (não só leitor de tela)
    const rotulo = calc.find('[data-testid="calculos-segurado-rotulo"]');
    expect(rotulo.element.tagName).toBe('LABEL');
    expect(rotulo.find('[data-testid="calculos-segurado-nome"]').exists()).toBe(
      true
    );
    const busca = await mountBusca();
    expect(
      busca.find('[data-testid="pessoa-search"]').attributes('aria-label')
    ).toBeTruthy();
  });
});
