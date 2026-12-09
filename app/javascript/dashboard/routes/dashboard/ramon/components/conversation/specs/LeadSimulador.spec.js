import { shallowMount, mount, flushPromises } from '@vue/test-utils';
import LeadsAPI from 'dashboard/api/leads';
import LeadSimulador from '../LeadSimulador.vue';
import LeadPensao from '../LeadPensao.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
const alertSpy = vi.fn();
vi.mock('dashboard/composables', () => ({
  useAlert: (...a) => alertSpy(...a),
}));
vi.mock('dashboard/api/theses', () => ({
  default: {
    get: vi.fn(() =>
      Promise.resolve({
        data: [
          { id: 3, name: 'Auxílio-acidente', active: true },
          { id: 4, name: 'Tese arquivada', active: false },
        ],
      })
    ),
  },
}));
vi.mock('dashboard/api/leads', () => ({
  default: {
    simulate: vi.fn(),
    update: vi.fn(),
    uploadCnis: vi.fn(),
    getCnis: vi.fn(),
    deleteCnis: vi.fn(),
    trocarSexoCnis: vi.fn(),
    painel: vi.fn(),
  },
}));

const resultado = {
  mensal: '1700.00',
  perda_mensal: '1700.00',
  atrasados: '17000.00',
  atrasados_estimativa: { estimado: true, meses: 10 },
  honorario: {
    valor: '10200.00',
    percentual: 30,
    n_mensalidades: 3,
    descricao: '30% dos atrasados + 3 benefícios',
    tese: 'Auxílio-acidente (B36)',
  },
  avisos: ['qualidade de segurado não é aferida pelo motor'],
};

const lead = {
  id: 7,
  thesis_name: 'Auxílio-acidente (B36)',
  contact_data_nascimento: '1980-05-10',
  contact_sexo: 'F',
};

const mountSim = (props = {}) =>
  shallowMount(LeadSimulador, {
    props: { lead, ...props },
    // Button/Checkbox reais: os testes leem disabled/checked do elemento
    global: {
      mocks: { $t: k => k },
      stubs: { Button: false, Checkbox: false },
    },
  });

const fillForm = async wrapper => {
  await wrapper.find('[data-testid="sim-der"]').setValue('2025-09-01');
  await wrapper.find('[data-testid="sim-salario"]').setValue('3000');
};

const cnisResumo = {
  filename: 'cnis.pdf',
  uploaded_at: '2026-07-10T10:00:00Z',
  nascimento: '1980-05-10',
  competencias: 110,
  vinculos: 9,
  avisos: ['03/2013: indicador pendente'],
};

// mount (não shallowMount) porque este fluxo precisa do LeadLiquidacao real,
// não do stub, para checar o valor pré-preenchido no campo liq-rmi.
const montarComPainelCalculado = async () => {
  LeadsAPI.painel.mockResolvedValue({
    data: {
      resumo: {
        idade: '51a, 3m e 5d',
        tempo_contribuicao: '30a',
        tempo_na_reforma: '25a',
        carencia: 400,
        media: '3651.92',
      },
      cartoes: [
        {
          id: 'idade_pre',
          titulo: 'Aposentadoria por idade',
          subtitulo: 'Pré-reforma. Aposentadoria. Idade.',
          elegivel: false,
          rmi: '3396.58',
          rmi_com_descartes: '3500.00',
          requisitos: [],
        },
      ],
      avisos: [],
    },
  });
  const wrapper = mount(LeadSimulador, {
    props: { lead: { ...lead, cnis_resumo: cnisResumo } },
    global: { mocks: { $t: k => k } },
  });
  await wrapper.find('[data-testid="sim-der"]').setValue('2026-06-30');
  await wrapper.find('[data-testid="sim-painel-run"]').trigger('click');
  await flushPromises();
  return wrapper;
};

describe('LeadSimulador.vue', () => {
  beforeEach(() => {
    LeadsAPI.simulate.mockReset();
    LeadsAPI.update.mockReset();
    LeadsAPI.update.mockResolvedValue({ data: {} });
    LeadsAPI.uploadCnis.mockReset();
    LeadsAPI.getCnis.mockReset();
    LeadsAPI.deleteCnis.mockReset();
    LeadsAPI.painel.mockReset();
  });

  it('pré-preenche nascimento/sexo do contato e benefício pela tese', () => {
    const wrapper = mountSim();
    expect(wrapper.find('[data-testid="sim-nascimento"]').element.value).toBe(
      '1980-05-10'
    );
    expect(wrapper.find('[data-testid="sim-sexo"]').element.value).toBe('F');
    expect(wrapper.find('[data-testid="sim-beneficio"]').element.value).toBe(
      'acidente'
    );
  });

  it('mostra o disclaimer sempre, mesmo sem resultado', () => {
    const wrapper = mountSim();
    expect(wrapper.find('[data-testid="sim-disclaimer"]').exists()).toBe(true);
  });

  it('simula e renderiza atrasados, perda mensal e honorário', async () => {
    LeadsAPI.simulate.mockResolvedValue({ data: resultado });
    const wrapper = mountSim();
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    expect(LeadsAPI.simulate).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ beneficio: 'acidente', salario: 3000 })
    );
    expect(wrapper.find('[data-testid="sim-atrasados"]').text()).toContain(
      '17.000,00'
    );
    expect(wrapper.find('[data-testid="sim-honorario"]').text()).toContain(
      '10.200,00'
    );
    expect(wrapper.find('[data-testid="sim-honorario"]').text()).toContain(
      '30% dos atrasados + 3 benefícios'
    );
    expect(
      wrapper.find('[data-testid="sim-aviso-qualidade"]').text()
    ).toContain('qualidade de segurado');
    // K5: valor mensal com um nome só e "~" de estimativa
    const mensal = wrapper.find('[data-testid="sim-mensal"]').text();
    expect(mensal).toContain('RAMON.SIMULADOR.MENSAL_ESTIMADO');
    expect(mensal).toContain('~R$');
    expect(mensal).toContain('1.700,00');
  });

  it('tese fora da tabela mostra o aviso próprio em vez de "sem honorário configurado"', async () => {
    LeadsAPI.simulate.mockResolvedValue({
      data: {
        ...resultado,
        honorario: { valor: null, motivo: 'tese fora da tabela de honorários' },
      },
    });
    const wrapper = mountSim();
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="sim-sem-honorario"]').text()).toContain(
      'RAMON.SIMULADOR.FEE_OFF_TABLE'
    );
  });

  it('mostra o banner de qualidade em risco quando o aviso cita o art. 27-A', async () => {
    LeadsAPI.simulate.mockResolvedValue({
      data: { ...resultado, avisos: ['risco pelo art. 27-A da Lei 8.213/91'] },
    });
    const wrapper = mountSim();
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    expect(
      wrapper.find('[data-testid="sim-aviso-qualidade"]').text()
    ).toContain('art. 27-A');
  });

  it('pina dedup banner x lista de avisos no Honorario', async () => {
    LeadsAPI.simulate.mockResolvedValue({
      data: {
        ...resultado,
        avisos: [
          'risco pelo art. 27-A da Lei 8.213/91',
          'tabelas atualizadas até 2026-06',
        ],
      },
    });
    const wrapper = mountSim();
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    // quality banner renderiza com art. 27-A
    expect(
      wrapper.find('[data-testid="sim-aviso-qualidade"]').text()
    ).toContain('art. 27-A');
    // generic list renderiza e contém o aviso não-quality
    const avisosList = wrapper.find('[data-testid="sim-avisos"]');
    expect(avisosList.exists()).toBe(true);
    expect(avisosList.text()).toContain('tabelas atualizadas até 2026-06');
    // generic list NÃO contém art. 27-A (quality aviso only em banner)
    expect(avisosList.text()).not.toContain('27-A');
  });

  it('não mostra o banner de qualidade quando não há aviso de risco', async () => {
    LeadsAPI.simulate.mockResolvedValue({ data: { ...resultado, avisos: [] } });
    const wrapper = mountSim();
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="sim-aviso-qualidade"]').exists()).toBe(
      false
    );
  });

  it('simular NÃO grava no lead; "Salvar como valor deste lead" grava a última simulação (K4)', async () => {
    LeadsAPI.simulate.mockResolvedValue({ data: resultado });
    const wrapper = mountSim();
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    expect(LeadsAPI.update).not.toHaveBeenCalled();
    // o cálculo entrou no histórico: quem mostra a lista recarrega
    expect(wrapper.emitted('calculou')).toHaveLength(1);

    // mexer no form depois do resultado não muda o que é salvo
    await wrapper.find('[data-testid="sim-der"]').setValue('2026-01-01');
    await wrapper.find('[data-testid="sim-salvar-valor"]').trigger('click');
    await flushPromises();
    expect(alertSpy).toHaveBeenCalledWith('RAMON.SIMULADOR.VALOR_SALVO');
    expect(LeadsAPI.update).toHaveBeenCalledWith(7, {
      custom_attributes: {
        ultima_simulacao: expect.objectContaining({
          mensal: '1700.00',
          atrasados: '17000.00',
          honorario_valor: '10200.00',
          tese: 'Auxílio-acidente (B36)',
          em: expect.any(String),
          parametros: expect.objectContaining({
            der: '2025-09-01',
            usar_cnis: false,
          }),
        }),
      },
    });
  });

  it('falha ao salvar o valor vira aviso e não esconde o resultado', async () => {
    LeadsAPI.simulate.mockResolvedValue({ data: resultado });
    LeadsAPI.update.mockRejectedValue(new Error('offline'));
    const wrapper = mountSim();
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    await wrapper.find('[data-testid="sim-salvar-valor"]').trigger('click');
    await flushPromises();
    expect(alertSpy).toHaveBeenCalledWith('RAMON.SIMULADOR.SALVAR_VALOR_ERRO');
    expect(wrapper.find('[data-testid="sim-resultado"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="sim-error"]').exists()).toBe(false);
  });

  it('caso de cálculo (rascunho/oculto) não oferece salvar valor', async () => {
    LeadsAPI.simulate.mockResolvedValue({ data: resultado });
    const wrapper = mountSim({ lead: { ...lead, source: 'calculo-advbox' } });
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="sim-salvar-valor"]').exists()).toBe(
      false
    );
  });

  it('mostra estado explicativo quando o motor está fora do ar (503)', async () => {
    LeadsAPI.simulate.mockRejectedValue({
      response: { status: 503, data: { error: 'motor indisponível' } },
    });
    const wrapper = mountSim();
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="sim-motor-down"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="sim-resultado"]').exists()).toBe(false);
  });

  it('com CNIS no caso, esconde os campos manuais e simula com usar_cnis', async () => {
    LeadsAPI.simulate.mockResolvedValue({ data: resultado });
    const wrapper = mountSim({ lead: { ...lead, cnis_resumo: cnisResumo } });
    expect(wrapper.find('[data-testid="sim-cnis-chip"]').text()).toContain(
      'cnis.pdf'
    );
    expect(wrapper.find('[data-testid="sim-salario"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="sim-nascimento"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="sim-cnis-avisos"]').text()).toContain(
      'indicador pendente'
    );
    await wrapper.find('[data-testid="sim-der"]').setValue('2025-09-01');
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    expect(LeadsAPI.simulate).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ usar_cnis: true, der: '2025-09-01' })
    );
  });

  it('faz upload do CNIS e mostra o chip com o resumo', async () => {
    LeadsAPI.uploadCnis.mockResolvedValue({ data: cnisResumo });
    const wrapper = mountSim();
    const input = wrapper.find('[data-testid="sim-cnis-file"]');
    const file = new File(['%PDF'], 'cnis.pdf', { type: 'application/pdf' });
    Object.defineProperty(input.element, 'files', { value: [file] });
    await input.trigger('change');
    await flushPromises();
    expect(LeadsAPI.uploadCnis).toHaveBeenCalledWith(7, file, 'F', {});
    expect(wrapper.find('[data-testid="sim-cnis-chip"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="sim-salario"]').exists()).toBe(false);
  });

  it('abre os ajustes de vínculos, busca o detalhe e reaplica com o PDF em memória', async () => {
    LeadsAPI.uploadCnis.mockResolvedValue({
      data: {
        ...cnisResumo,
        vinculos_detalhe: [
          { seq: 1, tipo: 'EMPREGO', origem: 'ACME' },
          { seq: 2, tipo: 'BENEFICIO', origem: 'Benefício 31' },
        ],
        parametros: {},
      },
    });
    const wrapper = mountSim();
    const input = wrapper.find('[data-testid="sim-cnis-file"]');
    const file = new File(['%PDF'], 'cnis.pdf', { type: 'application/pdf' });
    Object.defineProperty(input.element, 'files', { value: [file] });
    await input.trigger('change');
    await flushPromises();

    await wrapper
      .find('[data-testid="sim-cnis-ajustes-toggle"]')
      .trigger('click');
    expect(LeadsAPI.getCnis).not.toHaveBeenCalled(); // detalhe veio no upload
    await wrapper
      .find('[data-testid="sim-vinculo-excluir-2"] input')
      .setValue(true);
    await wrapper
      .find('[data-testid="sim-vinculo-mensalidade-2"]')
      .setValue('1286.57');
    await wrapper.find('[data-testid="sim-cnis-reaplicar"]').trigger('click');
    await flushPromises();
    expect(LeadsAPI.uploadCnis).toHaveBeenLastCalledWith(7, file, 'F', {
      excluirSeqs: '2',
      mensalidades: '{"2":"1286.57"}',
    });
  });

  it('depois de F5 busca o detalhe via GET e desabilita reaplicar sem o PDF', async () => {
    LeadsAPI.getCnis.mockResolvedValue({
      data: {
        ...cnisResumo,
        vinculos_detalhe: [{ seq: 1, tipo: 'EMPREGO', origem: 'ACME' }],
        parametros: { excluir_seqs: '1' },
      },
    });
    const wrapper = mountSim({ lead: { ...lead, cnis_resumo: cnisResumo } });
    await wrapper
      .find('[data-testid="sim-cnis-ajustes-toggle"]')
      .trigger('click');
    await flushPromises();
    expect(LeadsAPI.getCnis).toHaveBeenCalledWith(7);
    expect(
      wrapper.find('[data-testid="sim-vinculo-excluir-1"] input').element
        .checked
    ).toBe(true);
    expect(
      wrapper.find('[data-testid="sim-cnis-reaplicar"]').element.disabled
    ).toBe(true);
    expect(wrapper.find('[data-testid="sim-cnis-refile"]').exists()).toBe(true);
  });

  it('pede a memória de cálculo sob demanda e renderiza a tabela', async () => {
    const comMemoria = {
      ...resultado,
      motor: {
        rmi: '1600.00',
        rmi_com_descartes: '1800.00',
        memoria_calculo: {
          salarios: [
            {
              competencia: '01/2024',
              salario: '3000.00',
              indice: '1.088517',
              corrigido: '3265.55',
            },
          ],
          soma: '3265.55',
          divisor: 1,
          media: '3265.55',
        },
      },
    };
    LeadsAPI.simulate.mockResolvedValue({ data: comMemoria });
    const wrapper = mountSim();
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="sim-duas-medias"]').text()).toContain(
      'DUAS_MEDIAS'
    );
    await wrapper.find('[data-testid="sim-memoria-toggle"]').trigger('click');
    await flushPromises();
    expect(LeadsAPI.simulate).toHaveBeenLastCalledWith(
      7,
      expect.objectContaining({ memoria_calculo: true })
    );
    expect(wrapper.find('[data-testid="sim-memoria"]').text()).toContain(
      '01/2024'
    );
    expect(wrapper.find('[data-testid="sim-memoria-resumo"]').exists()).toBe(
      true
    );
  });

  it('remove o CNIS só depois de confirmar na janela e volta pros campos manuais', async () => {
    LeadsAPI.deleteCnis.mockResolvedValue({});
    const wrapper = shallowMount(LeadSimulador, {
      props: { lead: { ...lead, cnis_resumo: cnisResumo } },
      global: {
        mocks: { $t: k => k },
        stubs: {
          Button: false,
          Checkbox: false,
          ConfirmModal: false,
          Janela: false,
        },
      },
    });
    await wrapper.find('[data-testid="sim-cnis-remove"]').trigger('click');
    await flushPromises();
    expect(LeadsAPI.deleteCnis).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="sim-cnis-chip"]').exists()).toBe(true);

    await wrapper.find('[data-testid="confirm-modal-cancel"]').trigger('click');
    expect(wrapper.find('[data-testid="confirm-modal-confirm"]').exists()).toBe(
      false
    );

    await wrapper.find('[data-testid="sim-cnis-remove"]').trigger('click');
    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    await flushPromises();
    expect(LeadsAPI.deleteCnis).toHaveBeenCalledWith(7);
    expect(wrapper.find('[data-testid="sim-cnis-chip"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="sim-salario"]').exists()).toBe(true);
  });

  it('calcula o painel com vínculo manual e renderiza os cartões', async () => {
    LeadsAPI.painel.mockResolvedValue({
      data: {
        resumo: {
          idade: '57a, 10m e 23d',
          tempo_contribuicao: '34a, 11m e 3d',
          tempo_na_reforma: '28a, 7m e 15d',
          carencia: 425,
          media: '3651.92',
        },
        cartoes: [
          {
            id: 'idade_pre',
            titulo: 'Aposentadoria por idade',
            subtitulo: 'Pré-reforma. Aposentadoria. Idade.',
            elegivel: false,
            rmi: '3396.58',
            requisitos: [
              {
                nome: 'idade',
                atual: '51a, 3m e 5d',
                exigido: '65a',
                faltou: '13a, 8m e 25d',
              },
            ],
            previsao: '2033-08-08',
          },
          {
            id: 'invalidez_pre',
            titulo: 'Aposentadoria por invalidez',
            subtitulo: 'Pré-reforma.',
            elegivel: null,
            depende_de: 'incapacidade laborativa permanente',
            rmi: '4207.99',
            rmi_com_descartes: '4300.00',
            requisitos: [],
          },
        ],
        avisos: [],
      },
    });
    const wrapper = mountSim();
    await wrapper.find('[data-testid="sim-der"]').setValue('2026-06-30');
    await wrapper
      .find('[data-testid="sim-vinculo-extra-add"]')
      .trigger('click');
    const extra = wrapper.find('[data-testid="sim-vinculo-extra-0"]');
    await extra.find('input[type="date"]').setValue('1980-08-07');
    await extra.findAll('input[type="date"]')[1].setValue('1988-04-30');
    await wrapper.find('[data-testid="sim-painel-run"]').trigger('click');
    await flushPromises();
    expect(LeadsAPI.painel).toHaveBeenCalledWith(
      7,
      expect.objectContaining({
        der: '2026-06-30',
        vinculos_extras: [
          expect.objectContaining({ inicio: '1980-08-07', fim: '1988-04-30' }),
        ],
      })
    );
    expect(wrapper.find('[data-testid="sim-painel-resumo"]').exists()).toBe(
      true
    );
    const cartao = wrapper.find('[data-testid="sim-cartao-idade_pre"]');
    expect(cartao.text()).toContain('3.396,58');
    // $t mockado devolve a chave — presença = requisito faltante e previsão renderizados
    expect(cartao.text()).toContain('RAMON.SIMULADOR.PAINEL_FALTOU');
    expect(cartao.text()).toContain('RAMON.SIMULADOR.PAINEL_PREVISAO');
    expect(
      wrapper.find('[data-testid="sim-cartao-invalidez_pre"]').text()
    ).toContain('4.207,99');
  });

  it('com CNIS no caso, o painel calcula só com a DER', async () => {
    LeadsAPI.painel.mockResolvedValue({
      data: { resumo: { media: '1.00' }, cartoes: [], avisos: [] },
    });
    const wrapper = mountSim({ lead: { ...lead, cnis_resumo: cnisResumo } });
    expect(
      wrapper.find('[data-testid="sim-painel-run"]').element.disabled
    ).toBe(true);
    await wrapper.find('[data-testid="sim-der"]').setValue('2026-06-30');
    expect(
      wrapper.find('[data-testid="sim-painel-run"]').element.disabled
    ).toBe(false);
  });

  it('marca vínculo como especial e envia especiais no payload do painel', async () => {
    LeadsAPI.uploadCnis.mockResolvedValue({
      data: {
        ...cnisResumo,
        vinculos_detalhe: [{ seq: 3, tipo: 'EMPREGO', origem: 'ACME' }],
        parametros: {},
      },
    });
    LeadsAPI.painel.mockResolvedValue({
      data: { resumo: { media: '1.00' }, cartoes: [], avisos: [] },
    });
    const wrapper = mountSim();
    const input = wrapper.find('[data-testid="sim-cnis-file"]');
    const file = new File(['%PDF'], 'cnis.pdf', { type: 'application/pdf' });
    Object.defineProperty(input.element, 'files', { value: [file] });
    await input.trigger('change');
    await flushPromises();
    await wrapper
      .find('[data-testid="sim-cnis-ajustes-toggle"]')
      .trigger('click');
    await wrapper.find('[data-testid="sim-especial-grau-3"]').setValue('25');
    await wrapper.find('[data-testid="sim-der"]').setValue('2026-06-30');
    await wrapper.find('[data-testid="sim-painel-run"]').trigger('click');
    await flushPromises();
    expect(LeadsAPI.painel).toHaveBeenCalledWith(
      7,
      expect.objectContaining({
        especiais: JSON.stringify({ 3: { grau: 25, inicio: null, fim: null } }),
      })
    );
  });

  it('trecho parcial vai junto quando preenchido', async () => {
    LeadsAPI.uploadCnis.mockResolvedValue({
      data: {
        ...cnisResumo,
        vinculos_detalhe: [{ seq: 3, tipo: 'EMPREGO', origem: 'ACME' }],
        parametros: {},
      },
    });
    LeadsAPI.painel.mockResolvedValue({
      data: { resumo: { media: '1.00' }, cartoes: [], avisos: [] },
    });
    const wrapper = mountSim();
    const input = wrapper.find('[data-testid="sim-cnis-file"]');
    const file = new File(['%PDF'], 'cnis.pdf', { type: 'application/pdf' });
    Object.defineProperty(input.element, 'files', { value: [file] });
    await input.trigger('change');
    await flushPromises();
    await wrapper
      .find('[data-testid="sim-cnis-ajustes-toggle"]')
      .trigger('click');
    await wrapper.find('[data-testid="sim-especial-grau-3"]').setValue('20');
    await wrapper
      .find('[data-testid="sim-especial-inicio-3"]')
      .setValue('2010-01-01');
    await wrapper
      .find('[data-testid="sim-especial-fim-3"]')
      .setValue('2015-06-30');
    await wrapper.find('[data-testid="sim-der"]').setValue('2026-06-30');
    await wrapper.find('[data-testid="sim-painel-run"]').trigger('click');
    await flushPromises();
    expect(LeadsAPI.painel).toHaveBeenCalledWith(
      7,
      expect.objectContaining({
        especiais: JSON.stringify({
          3: { grau: 20, inicio: '2010-01-01', fim: '2015-06-30' },
        }),
      })
    );
  });

  it('parametros.especiais persistidos pré-populam os selects', async () => {
    LeadsAPI.getCnis.mockResolvedValue({
      data: {
        ...cnisResumo,
        vinculos_detalhe: [{ seq: 3, tipo: 'EMPREGO', origem: 'ACME' }],
        parametros: { especiais: '{"3":{"grau":15}}' },
      },
    });
    const wrapper = mountSim({ lead: { ...lead, cnis_resumo: cnisResumo } });
    await wrapper
      .find('[data-testid="sim-cnis-ajustes-toggle"]')
      .trigger('click');
    await flushPromises();
    expect(
      wrapper.find('[data-testid="sim-especial-grau-3"]').element.value
    ).toBe('15');
  });

  it('mostra o erro do motor em entrada inválida (422)', async () => {
    LeadsAPI.simulate.mockRejectedValue({
      response: { status: 422, data: { error: 'benefício inválido' } },
    });
    const wrapper = mountSim();
    await fillForm(wrapper);
    await wrapper.find('[data-testid="sim-run"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="sim-error"]').text()).toContain(
      'benefício inválido'
    );
  });

  it('"Usar esta RMI na liquidação" abre a aba Liquidação com a RMI do cartão (com descartes quando houver) (K8)', async () => {
    const wrapper = await montarComPainelCalculado();
    const liq = () =>
      wrapper
        .find('[data-testid="sim-liquidacao-secao"]')
        .attributes('style') || '';
    expect(liq()).toContain('display: none');
    await wrapper
      .find('[data-testid="sim-cartao-liquidar-idade_pre"]')
      .trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="liq-rmi"]').element.value).toBe(
      '3500,00'
    );
    expect(liq()).not.toContain('display: none');
    expect(
      wrapper
        .find('[data-testid="sim-aba-liquidacao"]')
        .attributes('aria-selected')
    ).toBe('true');
    // a liquidação não fica mais escondida no fim de Possibilidades
    expect(
      wrapper
        .find('[data-testid="sim-painel-secao"]')
        .find('[data-testid="liq-form"]')
        .exists()
    ).toBe(false);
  });

  describe('abas', () => {
    it('abre na aba Possibilidades com o fluxo de honorário oculto', () => {
      const wrapper = mountSim();
      expect(wrapper.find('[data-testid="sim-painel-secao"]').isVisible()).toBe(
        true
      );
      expect(
        wrapper.find('[data-testid="sim-secao-honorario"]').isVisible()
      ).toBe(false);
    });

    it('troca pra aba Honorário mantendo o painel montado', async () => {
      const wrapper = mountSim();
      await wrapper.find('[data-testid="sim-aba-honorario"]').trigger('click');
      expect(
        wrapper.find('[data-testid="sim-secao-honorario"]').isVisible()
      ).toBe(true);
      expect(wrapper.find('[data-testid="sim-painel-secao"]').exists()).toBe(
        true
      );
    });
  });

  describe('cálculo reaberto do histórico', () => {
    it('semeia DER, CNIS e aba sem reanexar o PDF', () => {
      const wrapper = mount(LeadSimulador, {
        props: {
          lead,
          inicial: {
            tipo: 'elegibilidade',
            params: { der: '2026-03-10', sexo: 'M' },
            cnis: { ...cnisResumo, vinculos_detalhe: [], parametros: {} },
          },
        },
        global: { mocks: { $t: k => k } },
      });

      expect(wrapper.find('[data-testid="sim-der"]').element.value).toBe(
        '2026-03-10'
      );
      expect(wrapper.find('[data-testid="sim-cnis-chip"]').text()).toContain(
        'cnis.pdf'
      );
      // volta na aba em que o cálculo foi feito
      expect(
        wrapper.find('[data-testid="sim-elegibilidade-secao"]').isVisible()
      ).toBe(true);
    });
  });

  describe('última simulação do lead', () => {
    const ultimaSimulacao = {
      mensal: 706,
      atrasados: 25416,
      honorario_valor: 9742.8,
      em: '2026-10-02T15:00:00Z',
      parametros: {
        der: '2021-12-11',
        salario: '2824',
        beneficio: 'acidente',
        origem: 'acidentaria',
        acrescimo_25: false,
      },
    };

    it('abre no Honorário com os parâmetros e o resultado salvo rotulado', () => {
      const wrapper = mountSim({ ultimaSimulacao });
      expect(
        wrapper.find('[data-testid="sim-secao-honorario"]').isVisible()
      ).toBe(true);
      expect(wrapper.find('[data-testid="sim-der"]').element.value).toBe(
        '2021-12-11'
      );
      expect(wrapper.find('[data-testid="sim-salario"]').element.value).toBe(
        '2824'
      );
      expect(wrapper.find('[data-testid="sim-beneficio"]').element.value).toBe(
        'acidente'
      );
      const card = wrapper.find('[data-testid="sim-ultima"]');
      expect(card.text()).toContain('RAMON.SIMULADOR.ULTIMA_TITULO');
      expect(card.text()).toContain('25.416,00');
      expect(card.text()).toContain('706,00');
      expect(card.text()).toContain('RAMON.SIMULADOR.MENSAL_ESTIMADO');
      expect(card.text()).not.toContain('RMI');
    });

    it('resultado novo substitui o cartão da última simulação', async () => {
      LeadsAPI.simulate.mockResolvedValue({ data: resultado });
      LeadsAPI.update.mockResolvedValue({});
      const wrapper = mountSim({ ultimaSimulacao });
      await wrapper.find('[data-testid="sim-run"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="sim-ultima"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="sim-resultado"]').exists()).toBe(true);
    });

    it('sem última simulação, nada de cartão e abre em Possibilidades', () => {
      const wrapper = mountSim();
      expect(wrapper.find('[data-testid="sim-ultima"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="sim-painel-secao"]').isVisible()).toBe(
        true
      );
    });
  });

  describe('tese no caso de cálculo (K3)', () => {
    const caso = {
      ...lead,
      source: 'calculo-advbox',
      thesis_id: null,
      thesis_name: null,
    };

    it('caso de cálculo sem tese: escolhe na aba Honorário, grava e calcula', async () => {
      LeadsAPI.update.mockResolvedValue({ data: {} });
      LeadsAPI.simulate.mockResolvedValue({ data: resultado });
      const wrapper = mountSim({ lead: { ...caso, cnis_resumo: cnisResumo } });
      await flushPromises();
      await wrapper.find('[data-testid="sim-der"]').setValue('2025-09-01');

      const select = wrapper.find('[data-testid="sim-tese"]');
      expect(select.findAll('option').map(o => o.text())).toEqual([
        'RAMON.SIMULADOR.TESE_SELECIONE',
        'Auxílio-acidente',
      ]);
      await select.setValue(3);
      await flushPromises();

      expect(LeadsAPI.update).toHaveBeenCalledWith(7, { thesis_id: 3 });
      expect(LeadsAPI.simulate).toHaveBeenCalled();
    });

    it('lead do funil não ganha seletor de tese', () => {
      const wrapper = mountSim();
      expect(wrapper.find('[data-testid="sim-tese"]').exists()).toBe(false);
    });
  });

  describe('reabrir do histórico (K7)', () => {
    it('restaura vínculos manuais e recalcula o painel sem gravar histórico', async () => {
      LeadsAPI.painel.mockResolvedValue({
        data: { resumo: { media: '1.00' }, cartoes: [], avisos: [] },
      });
      const wrapper = mountSim({
        inicial: {
          tipo: 'painel',
          params: {
            der: '2026-06-30',
            nascimento: '1980-05-10',
            sexo: 'F',
            vinculos_extras: [
              {
                inicio: '1980-08-07',
                fim: '1988-04-30',
                tipo: 'EMPREGO',
                especial: { grau: 25 },
              },
            ],
          },
        },
      });
      await flushPromises();
      expect(wrapper.find('[data-testid="sim-vinculo-extra-0"]').exists()).toBe(
        true
      );
      expect(LeadsAPI.painel).toHaveBeenCalledWith(
        7,
        expect.objectContaining({
          sem_historico: true,
          vinculos_extras: [
            expect.objectContaining({
              inicio: '1980-08-07',
              especial: { grau: 25, inicio: null, fim: null },
            }),
          ],
        })
      );
      expect(
        wrapper.find('[data-testid="sim-painel-resultado"]').exists()
      ).toBe(true);
    });

    it('ver memória de cálculo não grava outra linha no histórico', async () => {
      LeadsAPI.simulate.mockResolvedValue({ data: resultado });
      const wrapper = mountSim();
      await fillForm(wrapper);
      await wrapper.find('[data-testid="sim-run"]').trigger('click');
      await flushPromises();
      expect(LeadsAPI.simulate).toHaveBeenLastCalledWith(
        7,
        expect.not.objectContaining({ sem_historico: true })
      );
      await wrapper.find('[data-testid="sim-memoria-toggle"]').trigger('click');
      await flushPromises();
      expect(LeadsAPI.simulate).toHaveBeenLastCalledWith(
        7,
        expect.objectContaining({ memoria_calculo: true, sem_historico: true })
      );
    });
  });

  describe('sexo do segurado (K1)', () => {
    it('sem sexo conhecido: campo vazio e CNIS travado até escolher', async () => {
      const wrapper = mountSim({ lead: { ...lead, contact_sexo: null } });
      expect(wrapper.find('[data-testid="sim-sexo"]').element.value).toBe('');
      const input = wrapper.find('[data-testid="sim-cnis-file"]');
      expect(input.element.disabled).toBe(true);
      expect(wrapper.find('[data-testid="sim-sexo-antes-cnis"]').exists()).toBe(
        true
      );
      await wrapper.find('[data-testid="sim-sexo"]').setValue('F');
      expect(input.element.disabled).toBe(false);
      expect(wrapper.find('[data-testid="sim-sexo-antes-cnis"]').exists()).toBe(
        false
      );
    });

    it('cartão do CNIS mostra o sexo usado e troca sem reanexar', async () => {
      LeadsAPI.trocarSexoCnis.mockResolvedValue({
        data: { ...cnisResumo, sexo: 'F' },
      });
      const wrapper = mountSim({
        lead: { ...lead, cnis_resumo: { ...cnisResumo, sexo: 'M' } },
      });
      const linha = wrapper.find('[data-testid="sim-cnis-sexo"]');
      expect(linha.text()).toContain('RAMON.SIMULADOR.CNIS_SEXO_USADO');
      await wrapper
        .find('[data-testid="sim-cnis-sexo-trocar"]')
        .trigger('click');
      await flushPromises();
      expect(LeadsAPI.trocarSexoCnis).toHaveBeenCalledWith(7, 'F');
      expect(LeadsAPI.uploadCnis).not.toHaveBeenCalled();
    });
  });

  it('o painel calculado avisa quem mostra a lista', async () => {
    const wrapper = await montarComPainelCalculado();
    expect(wrapper.emitted('calculou')).toHaveLength(1);
  });

  it('repassa o aviso de cálculo novo das abas (Pensão, Elegibilidade…)', async () => {
    const wrapper = await montarComPainelCalculado();
    wrapper.findComponent(LeadPensao).vm.$emit('calculou');
    expect(wrapper.emitted('calculou')).toHaveLength(2);
  });
});
