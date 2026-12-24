import { withFullI18n } from 'test-i18n';
import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import RamonLeadImportsAPI from 'dashboard/api/ramonLeadImports';
import FunilConfig from '../FunilConfig.vue';

withFullI18n();

vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('dashboard/api/ramonLeadImports', () => ({
  default: { create: vi.fn(), show: vi.fn() },
}));

const STAGES = [
  { id: 1, name: 'Novo', stalled_after_days: 3, probability: 20 },
  {
    id: 2,
    name: 'Qualificação',
    stalled_after_days: null,
    probability: null,
  },
];

const buildStore = ({
  updateStage = vi.fn(),
  stages = STAGES,
  etapaDocumentos = true,
} = {}) =>
  createStore({
    modules: {
      leadConfig: {
        namespaced: true,
        getters: {
          getStages: () => stages,
          getEtapaDocumentos: () => etapaDocumentos,
        },
        actions: {
          updateStage,
        },
      },
    },
  });

const mountPage = ({ updateStage, stages, etapaDocumentos } = {}) => {
  const store = buildStore({ updateStage, stages, etapaDocumentos });
  return mount(FunilConfig, {
    global: {
      plugins: [store],
      mocks: { $t: k => k },
      stubs: { RouterLink: true },
    },
  });
};

it('não mostra a lista de prioridades (a lista é fixa)', () => {
  const wrapper = mountPage();
  expect(wrapper.find('[data-testid="priority-new-input"]').exists()).toBe(
    false
  );
  expect(wrapper.find('[data-testid="priority-remove"]').exists()).toBe(false);
});

it('aponta as teses para Playbooks (sem tipos de benefício)', () => {
  const wrapper = mountPage();
  expect(wrapper.text()).toContain('RAMON.FUNIL_CONFIG.THESES_HINT');
  expect(wrapper.find('[data-testid="benefit-new-input"]').exists()).toBe(
    false
  );
});

it('renders one cadence input per stage and saves on change', async () => {
  const updateStage = vi.fn();
  const wrapper = mountPage({ updateStage });
  const inputs = wrapper.findAll('[data-testid="stage-stalled-days"]');
  expect(inputs).toHaveLength(2);
  expect(inputs[0].element.value).toBe('3');

  await inputs[1].setValue('5');
  expect(updateStage).toHaveBeenCalledWith(expect.anything(), {
    id: 2,
    stalled_after_days: 5,
  });
});

it('truncates decimals before saving', async () => {
  const updateStage = vi.fn();
  const wrapper = mountPage({ updateStage });
  const first = wrapper.findAll('[data-testid="stage-stalled-days"]')[0];
  await first.setValue('2.5');
  expect(updateStage).toHaveBeenCalledWith(expect.anything(), {
    id: 1,
    stalled_after_days: 2,
  });
});

it('dias até parado: 0 vira 1 (o servidor exige > 0)', async () => {
  const updateStage = vi.fn();
  const wrapper = mountPage({ updateStage });
  const first = wrapper.findAll('[data-testid="stage-stalled-days"]')[0];
  expect(first.attributes('min')).toBe('1');
  await first.setValue('0');
  expect(updateStage).toHaveBeenCalledWith(expect.anything(), {
    id: 1,
    stalled_after_days: 1,
  });
});

it('does not save when the value is unchanged', async () => {
  const updateStage = vi.fn();
  const wrapper = mountPage({ updateStage });
  const first = wrapper.findAll('[data-testid="stage-stalled-days"]')[0];
  await first.setValue('3');
  expect(updateStage).not.toHaveBeenCalled();
});

it('clears the limit when the input is emptied', async () => {
  const updateStage = vi.fn();
  const wrapper = mountPage({ updateStage });
  const first = wrapper.findAll('[data-testid="stage-stalled-days"]')[0];
  await first.setValue('');
  expect(updateStage).toHaveBeenCalledWith(expect.anything(), {
    id: 1,
    stalled_after_days: null,
  });
});

it('renders one probability input per stage and saves on change', async () => {
  const updateStage = vi.fn();
  const wrapper = mountPage({ updateStage });
  const inputs = wrapper.findAll('[data-testid="stage-probability"]');
  expect(inputs).toHaveLength(2);
  expect(inputs[0].element.value).toBe('20');

  await inputs[1].setValue('50');
  expect(updateStage).toHaveBeenCalledWith(expect.anything(), {
    id: 2,
    probability: 50,
  });
});

it('clamps probability above 100 before saving', async () => {
  const updateStage = vi.fn();
  const wrapper = mountPage({ updateStage });
  const first = wrapper.findAll('[data-testid="stage-probability"]')[0];
  await first.setValue('150');
  expect(updateStage).toHaveBeenCalledWith(expect.anything(), {
    id: 1,
    probability: 100,
  });
});

it('does not save probability when the value is unchanged', async () => {
  const updateStage = vi.fn();
  const wrapper = mountPage({ updateStage });
  const first = wrapper.findAll('[data-testid="stage-probability"]')[0];
  await first.setValue('20');
  expect(updateStage).not.toHaveBeenCalled();
});

it('clears probability when the input is emptied', async () => {
  const updateStage = vi.fn();
  const wrapper = mountPage({ updateStage });
  const first = wrapper.findAll('[data-testid="stage-probability"]')[0];
  await first.setValue('');
  expect(updateStage).toHaveBeenCalledWith(expect.anything(), {
    id: 1,
    probability: null,
  });
});

it('assistente das etapas de ganho saiu daqui: a tela aponta para Como atende', () => {
  const wrapper = mountPage();
  expect(
    wrapper.find('[data-testid="funil-config-assistente-moveu"]').exists()
  ).toBe(true);
  expect(wrapper.find('[data-testid="stage-assistente"]').exists()).toBe(false);
});

it('chave da etapa Documentos desligada: nem o aviso aparece', () => {
  const wrapper = mountPage({ etapaDocumentos: false });
  expect(
    wrapper.find('[data-testid="funil-config-assistente-moveu"]').exists()
  ).toBe(false);
});

// FU-22: quem importa 200 leads sabe se entraram 200 ou 20.
describe('importar leads acompanha o andamento', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const enviar = async wrapper => {
    const campo = wrapper.find('[data-testid="import-leads-file"]');
    Object.defineProperty(campo.element, 'files', {
      value: [new File(['nome'], 'leads.csv')],
    });
    await campo.trigger('change');
    await wrapper.find('[data-testid="import-leads-submit"]').trigger('click');
    await flushPromises();
  };
  const aviso = wrapper => wrapper.find('[data-testid="import-leads-status"]');

  it('consulta a cada 3 s e termina com "180 de 200 importados"', async () => {
    RamonLeadImportsAPI.create.mockResolvedValue({
      data: { id: 42, status: 'pending' },
    });
    RamonLeadImportsAPI.show
      .mockResolvedValueOnce({
        data: {
          status: 'processing',
          total_records: 200,
          processed_records: 50,
        },
      })
      .mockResolvedValueOnce({
        data: {
          status: 'completed',
          total_records: 200,
          processed_records: 180,
        },
      });
    const wrapper = mountPage();
    await enviar(wrapper);
    expect(aviso(wrapper).text()).toBe('Import queued. Follow it here.');
    await vi.advanceTimersByTimeAsync(3000);
    expect(RamonLeadImportsAPI.show).toHaveBeenCalledWith(42);
    expect(aviso(wrapper).text()).toBe('Importing: 50 of 200 rows.');
    await vi.advanceTimersByTimeAsync(3000);
    expect(aviso(wrapper).text()).toBe('180 of 200 imported.');
    await vi.advanceTimersByTimeAsync(9000);
    expect(RamonLeadImportsAPI.show).toHaveBeenCalledTimes(2);
  });

  it('com teto: depois de 10 min rodando, avisa que está demorando e para', async () => {
    RamonLeadImportsAPI.create.mockResolvedValue({
      data: { id: 44, status: 'pending' },
    });
    RamonLeadImportsAPI.show.mockReset().mockResolvedValue({
      data: { status: 'processing', total_records: 200, processed_records: 9 },
    });
    const wrapper = mountPage();
    await enviar(wrapper);
    await vi.advanceTimersByTimeAsync(200 * 3000);
    expect(RamonLeadImportsAPI.show).toHaveBeenCalledTimes(200);
    expect(aviso(wrapper).text()).toBe(
      'The import is taking a while. Check back later.'
    );
    await vi.advanceTimersByTimeAsync(30000);
    expect(RamonLeadImportsAPI.show).toHaveBeenCalledTimes(200);
  });

  it('sair da tela para a consulta, mesmo com uma volta no ar', async () => {
    RamonLeadImportsAPI.create.mockResolvedValue({
      data: { id: 45, status: 'pending' },
    });
    let responder;
    RamonLeadImportsAPI.show.mockReset().mockImplementation(
      () =>
        new Promise(r => {
          responder = r;
        })
    );
    const wrapper = mountPage();
    await enviar(wrapper);
    await vi.advanceTimersByTimeAsync(3000);
    wrapper.unmount();
    responder({
      data: { status: 'processing', total_records: 200, processed_records: 9 },
    });
    await vi.advanceTimersByTimeAsync(30000);
    expect(RamonLeadImportsAPI.show).toHaveBeenCalledTimes(1);
  });

  it('falhou: diz que falhou e para de consultar', async () => {
    RamonLeadImportsAPI.create.mockResolvedValue({
      data: { id: 43, status: 'pending' },
    });
    RamonLeadImportsAPI.show.mockReset().mockResolvedValue({
      data: { status: 'failed', total_records: 0, processed_records: 0 },
    });
    const wrapper = mountPage();
    await enviar(wrapper);
    await vi.advanceTimersByTimeAsync(3000);
    expect(aviso(wrapper).text()).toContain('The import failed.');
    await vi.advanceTimersByTimeAsync(9000);
    expect(RamonLeadImportsAPI.show).toHaveBeenCalledTimes(1);
  });
});

it('FU-20: cada caixa numérica tem nome (etapa + o que é)', () => {
  const wrapper = mountPage();
  wrapper
    .findAll('[data-testid="stage-stalled-days"]')
    .forEach(i =>
      expect(i.attributes('aria-label')).toBe('RAMON.FUNIL_CONFIG.ROTULO_DIAS')
    );
  wrapper
    .findAll('[data-testid="stage-probability"]')
    .forEach(i =>
      expect(i.attributes('aria-label')).toBe(
        'RAMON.FUNIL_CONFIG.ROTULO_PROBABILIDADE'
      )
    );
});
