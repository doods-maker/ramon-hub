import { mount, flushPromises } from '@vue/test-utils';
import Dossie from '../Dossie.vue';
import LeadApto from '../../components/lead/LeadApto.vue';
import LeadsAPI from 'dashboard/api/leads';
import { copyTextToClipboard } from 'shared/helpers/clipboard';

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { accountId: '1', leadId: '5' } }),
  useRouter: () => ({ push: vi.fn() }),
}));
const dispatch = vi.hoisted(() => vi.fn());
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({
    dispatch,
    getters: {
      getCurrentRole: 'agent',
      getCurrentUserID: 1,
      'agents/getAgents': [],
    },
  }),
  useMapGetter: () => ({ value: () => ({}) }),
}));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: key => key, te: () => false }),
}));
vi.mock('dashboard/api/leads', () => ({
  default: { getDossie: vi.fn(), dossieEntregue: vi.fn() },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('shared/helpers/clipboard', () => ({
  copyTextToClipboard: vi.fn().mockResolvedValue(),
}));

const payload = {
  pessoa: {
    lead_id: 5,
    lead_name: 'Maria das Dores',
    contact_name: 'Maria das Dores',
    phone_number: '+5548999990000',
    idade: 42,
    cidade: 'Tubarão',
    stage_name: 'Negociação',
    stage_color: '#aa8844',
    value: 25000,
    consent_marketing: true,
  },
  origem: {
    source: 'anuncio-meta-auxilio',
    channel: 'meta_ads',
    channel_label: 'Meta Ads',
    utm: { utm_campaign: 'aux-acidente' },
    indicacao: false,
  },
  triagem: {
    id: 9,
    status: 'done',
    viability: null,
    result: 'Caso com indícios de nexo.',
  },
  tese: {
    id: 1,
    name: 'Auxílio-acidente',
    honorario_text: '30% dos atrasados + 3 mensalidades',
    objecoes: [{ title: 'É caro', content: 'Só paga se ganhar.' }],
  },
  timeline: [
    {
      type: 'note',
      body: 'Cliente vai pensar',
      author_name: 'Eduardo',
      created_at: '2026-07-08T10:00:00Z',
    },
  ],
  pendencias: {
    tasks: [
      { id: 1, title: 'Confirmar reunião', due_at: '2026-07-10T10:00:00Z' },
    ],
    docs_missing: [{ title: 'Laudo', status: 'pendente' }],
  },
  passagem: {
    nome: 'Maria das Dores',
    cpf: '52998224725',
    contrato: { status: 'signed', assinado_em: '2026-10-04T15:00:00Z' },
    advbox: null,
    drive_url: null,
    cnis: null,
    simulacao: null,
    reuniao: null,
    prescription: { lost_installments: 0, months_to_cliff: 20 },
  },
  passagem_texto: 'DOSSIÊ DE PASSAGEM — Maria das Dores',
};

const mountDossie = async (extra = {}) => {
  LeadsAPI.getDossie.mockResolvedValue({ data: { ...payload, ...extra } });
  const wrapper = mount(Dossie, {
    global: { mocks: { $t: key => key }, stubs: { RouterLink: true } },
  });
  await flushPromises();
  return wrapper;
};

describe('Dossie.vue', () => {
  it('busca o dossiê do lead da rota e renderiza os blocos', async () => {
    const wrapper = await mountDossie();
    expect(LeadsAPI.getDossie).toHaveBeenCalledWith('5');
    expect(wrapper.find('[data-testid="dossie-pessoa"]').text()).toContain(
      'Tubarão'
    );
    expect(wrapper.find('[data-testid="dossie-origem"]').text()).toContain(
      'Meta Ads'
    );
    expect(wrapper.find('[data-testid="dossie-honorario"]').text()).toContain(
      '30% dos atrasados + 3 mensalidades'
    );
    expect(wrapper.findAll('[data-testid="dossie-objecao"]')).toHaveLength(1);
    expect(wrapper.findAll('[data-testid="dossie-doc"]')).toHaveLength(1);
  });

  it('copia o texto único de passagem gerado no servidor', async () => {
    const wrapper = await mountDossie();
    // "Copiar dossiê" mora no "⋯" da página (7.1); "Abrir conversa" é a ação
    await wrapper.find('[data-testid="pagina-mais-acoes"]').trigger('click');
    await wrapper.find('[data-testid="dossie-copy"]').trigger('click');
    expect(copyTextToClipboard).toHaveBeenCalledWith(
      'DOSSIÊ DE PASSAGEM — Maria das Dores'
    );
  });

  it('mostra a passagem ao jurídico e o que falta sem quebrar', async () => {
    const wrapper = await mountDossie();
    const bloco = wrapper.find('[data-testid="ficha-passagem"]');
    expect(bloco.find('[data-testid="passagem-cpf"]').text()).toBe(
      '529.982.247-25'
    );
    expect(bloco.find('[data-testid="passagem-contrato"]').text()).toBe(
      'RAMON.FICHA.PASSAGEM.CONTRACT_SIGNED'
    );
    expect(bloco.find('[data-testid="passagem-advbox"]').text()).toBe(
      'RAMON.FICHA.PASSAGEM.ADVBOX_NONE'
    );
    expect(bloco.find('[data-testid="passagem-prescricao"]').text()).toBe(
      'RAMON.KANBAN.CARD.PRESCRIPTION_SOON'
    );
  });

  it('esconde a triagem quando não há registro concluído', async () => {
    const wrapper = await mountDossie({ triagem: null });
    expect(wrapper.find('[data-testid="dossie-triagem"]').exists()).toBe(false);
  });

  it('mostra o histórico completo aos poucos (ver mais)', async () => {
    const timeline = Array.from({ length: 25 }, (_, i) => ({
      type: 'activity',
      kind: 'stage_changed',
      to_value: `Etapa ${i}`,
      created_at: '2026-07-08T10:00:00Z',
    }));
    const wrapper = await mountDossie({ timeline });
    expect(wrapper.findAll('[data-testid="activity-row"]')).toHaveLength(20);
    await wrapper.find('[data-testid="dossie-timeline-more"]').trigger('click');
    expect(wrapper.findAll('[data-testid="activity-row"]')).toHaveLength(25);
    expect(wrapper.find('[data-testid="dossie-timeline-more"]').exists()).toBe(
      false
    );
  });

  it('Dossiê entregue: botão no lead ganho grava e vira o selo com a data', async () => {
    const ganho = {
      passagem: {
        ...payload.passagem,
        entrega: { ganho_em: '2026-10-05T12:00:00Z', entregue_em: null },
      },
    };
    const wrapper = await mountDossie(ganho);
    LeadsAPI.dossieEntregue.mockResolvedValue({
      data: {
        ...payload,
        passagem: {
          ...payload.passagem,
          entrega: {
            ganho_em: '2026-10-05T12:00:00Z',
            entregue_em: '2026-10-05T15:00:00Z',
            por: 'Bruno',
          },
        },
      },
    });
    await wrapper.find('[data-testid="passagem-entregar"]').trigger('click');
    await flushPromises();
    expect(LeadsAPI.dossieEntregue).toHaveBeenCalledWith('5');
    expect(wrapper.find('[data-testid="passagem-entregar"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="passagem-entregue"]').exists()).toBe(
      true
    );
  });

  it('sem ganho não mostra o botão de entrega', async () => {
    const wrapper = await mountDossie();
    expect(wrapper.find('[data-testid="passagem-entregar"]').exists()).toBe(
      false
    );
  });

  it('a linha do cartão Cálculos abre aquele cálculo (CL-03)', async () => {
    LeadsAPI.getDossie.mockResolvedValue({
      data: {
        ...payload,
        calculos: [
          { id: 31, tipo: 'elegibilidade', created_at: '2026-12-02T10:00:00Z' },
        ],
      },
    });
    const wrapper = mount(Dossie, {
      global: {
        mocks: { $t: key => key },
        stubs: {
          RouterLink: {
            props: ['to'],
            template:
              '<div data-testid="link" :data-to="JSON.stringify(to)"><slot :navigate="() => {}" /></div>',
          },
        },
      },
    });
    await flushPromises();

    const link = wrapper
      .find('[data-testid="dossie-calculo"]')
      .element.closest('[data-testid="link"]');
    expect(JSON.parse(link.dataset.to)).toEqual({
      name: 'ramon_calculos_lead',
      params: { leadId: 5 },
      query: { calculo: 31 },
    });
  });

  it('cartão Cálculos vazio leva aos cálculos do lead, não só "Nenhum cálculo" (CL-03)', async () => {
    LeadsAPI.getDossie.mockResolvedValue({
      data: { ...payload, calculos: [] },
    });
    const wrapper = mount(Dossie, {
      global: {
        mocks: { $t: key => key },
        stubs: {
          RouterLink: {
            props: ['to'],
            template:
              '<a data-testid="link" :data-to="JSON.stringify(to)"><slot /></a>',
          },
        },
      },
    });
    await flushPromises();

    const abrir = wrapper.find('[data-testid="dossie-calculos-abrir"]');
    expect(abrir.text()).toBe('RAMON.FICHA.CALCULOS_ABRIR');
    // link do kit: cor, sublinhado e anel de foco
    expect(abrir.classes()).toEqual(
      expect.arrayContaining([
        'text-n-blue-11',
        'underline',
        'focus-visible:outline-2',
      ])
    );
    expect(JSON.parse(abrir.attributes('data-to'))).toEqual({
      name: 'ramon_calculos_lead',
      params: { leadId: 5 },
    });
  });

  // CL-10: a advogada confere o contrato e valida o apto no próprio Dossiê.
  it('valida o contrato apto dentro da passagem ao jurídico', async () => {
    const apto = {
      id: 5,
      apto_situacao: 'aguardando',
      apto_pode_validar: true,
      assinatura_conferida: true,
    };
    dispatch.mockResolvedValueOnce({
      ...apto,
      apto_situacao: 'apto',
      name: 'Lead completo da resposta',
      custom_attributes: {},
    });
    const wrapper = await mountDossie({ apto });

    const bloco = wrapper.find('[data-testid="ficha-passagem"]');
    await bloco.find('[data-testid="apto-validar"]').trigger('click');
    await flushPromises();

    expect(dispatch).toHaveBeenCalledWith('leads/apto', {
      id: 5,
      acao: 'validar',
    });
    expect(bloco.text()).toContain('RAMON.APTO.SITUACAO.apto');
    // o bloco apto mantém o formato do servidor: o lead inteiro da resposta não entra
    expect(
      Object.keys(wrapper.findComponent(LeadApto).props('lead')).sort()
    ).toEqual(Object.keys(apto).sort());
  });

  it('sem contrato no jurídico não mostra o bloco do apto', async () => {
    const wrapper = await mountDossie({ apto: { id: 5, apto_situacao: null } });
    expect(wrapper.find('[data-testid="lead-apto"]').exists()).toBe(false);
  });

  // CL-15: erro é aviso do kit (com tentar de novo) dentro da coluna da ficha.
  it('falha ao carregar mostra o aviso com tentar de novo', async () => {
    LeadsAPI.getDossie.mockRejectedValueOnce(new Error('rede'));
    const wrapper = mount(Dossie, {
      global: { mocks: { $t: key => key }, stubs: { RouterLink: true } },
    });
    await flushPromises();

    const aviso = wrapper.find('[data-testid="dossie-error"]');
    expect(aviso.attributes('role')).toBe('alert');
    // título de reserva: a página não fica sem título quando a carga falha
    expect(wrapper.find('h1').text()).toBe('RAMON.FICHA.TITLE');
    // a coluna da ficha agora é o miolo da PaginaIntranet (7.1)
    expect(
      wrapper
        .find('[data-testid="pagina-miolo"] [data-testid="dossie-error"]')
        .exists()
    ).toBe(true);
    LeadsAPI.getDossie.mockResolvedValueOnce({ data: payload });
    await aviso.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="ficha-header"]').exists()).toBe(true);
  });

  // CL-16 (7.5): menos azul no cabeçalho; metadado em texto, não em etiqueta; telefone é link.
  it('cabeçalho: tese, canal e cidade em texto; telefone como link; valor sem azul', async () => {
    const wrapper = await mountDossie({
      pessoa: {
        ...payload.pessoa,
        thesis_name: 'Auxílio-acidente',
        valor_estimado_origem: 'auto',
      },
    });
    const cab = wrapper.find('[data-testid="ficha-header"]');
    const apoio = cab.find('[data-testid="ficha-apoio"]');
    expect(apoio.text()).toContain('Tubarão');
    expect(apoio.text()).toContain('Meta Ads');
    // nada de etiqueta colorida de metadado (a etapa, que é status, pode vir como pílula)
    expect(apoio.html()).not.toMatch(/bg-n-(blue|slate)-9/);
    const fone = apoio.find('a');
    expect(fone.classes()).toContain('underline');
    expect(cab.find('[data-testid="ficha-valor"]').html()).not.toMatch(/blue/);
  });
});
