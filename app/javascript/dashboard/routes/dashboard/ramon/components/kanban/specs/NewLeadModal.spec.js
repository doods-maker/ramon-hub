import { mount, flushPromises } from '@vue/test-utils';
import NewLeadModal from '../NewLeadModal.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));

const mountModal = ({ theses, props = {}, stages } = {}) => {
  const dispatch = vi.fn().mockResolvedValue({ id: 99 });
  const store = {
    getters: {
      'leadConfig/getStages': stages ?? [
        { id: 1, name: 'Novo' },
        { id: 2, name: 'Proposta' },
      ],
      'leadConfig/getSources': [],
      'leadConfig/getChannels': [],
      'theses/getTheses': theses ?? [
        { id: 5, name: 'Auxílio-acidente (B36)', active: true },
        { id: 6, name: 'Tese antiga', active: false },
      ],
    },
    dispatch,
  };
  const wrapper = mount(NewLeadModal, {
    props,
    global: {
      mocks: { $t: k => k },
      plugins: [
        {
          install: app => {
            app.config.globalProperties.$store = store;
          },
        },
      ],
    },
  });
  return { wrapper, dispatch };
};

describe('NewLeadModal — tese', () => {
  it('lista as teses ativas com "Sem tese" por padrão', () => {
    const { wrapper } = mountModal();
    const options = wrapper.findAll('[data-testid="new-lead-thesis"] option');
    expect(options.map(o => o.text())).toEqual([
      'RAMON.FUNIL.NEW.NO_THESIS',
      'Auxílio-acidente (B36)',
    ]);
  });

  it('busca as teses quando a lista está vazia', () => {
    const { dispatch } = mountModal({ theses: [] });
    expect(dispatch).toHaveBeenCalledWith('theses/get');
  });

  it('envia thesis_id ao criar', async () => {
    const { wrapper, dispatch } = mountModal();
    await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
    await wrapper.find('[data-testid="new-lead-thesis"]').setValue(5);
    await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
    await flushPromises();
    expect(dispatch).toHaveBeenCalledWith(
      'leads/create',
      expect.objectContaining({ name: 'Maria', thesis_id: 5 })
    );
  });

  it('sem tese escolhida manda thesis_id null', async () => {
    const { wrapper, dispatch } = mountModal();
    await wrapper.find('[data-testid="new-lead-name"]').setValue('João');
    await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
    await flushPromises();
    expect(dispatch).toHaveBeenCalledWith(
      'leads/create',
      expect.objectContaining({ thesis_id: null })
    );
  });
});

describe('NewLeadModal — etapa', () => {
  it('cria na etapa recebida por stageId', async () => {
    const { wrapper, dispatch } = mountModal({ props: { stageId: 2 } });
    await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
    await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
    await flushPromises();
    expect(dispatch).toHaveBeenCalledWith(
      'leads/create',
      expect.objectContaining({ lead_stage_id: 2 })
    );
  });

  it('sem stageId cria na 1ª etapa, como o botão do topo', async () => {
    const { wrapper, dispatch } = mountModal();
    await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
    await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
    await flushPromises();
    expect(dispatch).toHaveBeenCalledWith(
      'leads/create',
      expect.objectContaining({ lead_stage_id: 1 })
    );
  });
});

describe('NewLeadModal — trava de ganho/perda (A1)', () => {
  const stages = [
    { id: 7, name: 'Fechado', is_won: true },
    { id: 1, name: 'Novo' },
    { id: 2, name: 'Proposta' },
    { id: 9, name: 'Perdido', is_lost: true },
  ];
  const criarCom = async stageId => {
    const { wrapper, dispatch } = mountModal({ props: { stageId }, stages });
    await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
    await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
    await flushPromises();
    return dispatch.mock.calls.find(([tipo]) => tipo === 'leads/create')[1];
  };

  it('stageId de ganho ou de perda cai na 1ª etapa aberta', async () => {
    expect((await criarCom(7)).lead_stage_id).toBe(1);
    expect((await criarCom(9)).lead_stage_id).toBe(1);
  });

  it('sem stageId também pula a etapa de ganho', async () => {
    expect((await criarCom(null)).lead_stage_id).toBe(1);
  });

  it('etapa aberta recebida vale', async () => {
    expect((await criarCom(2)).lead_stage_id).toBe(2);
  });
});

describe('NewLeadModal — prioridade', () => {
  it('envia priority ao criar', async () => {
    const { wrapper, dispatch } = mountModal();
    await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
    await wrapper.find('[data-testid="new-lead-priority"]').setValue('urgent');
    await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
    await flushPromises();
    expect(dispatch).toHaveBeenCalledWith(
      'leads/create',
      expect.objectContaining({ name: 'Maria', priority: 'urgent' })
    );
  });

  it('sem escolher prioridade manda priority null', async () => {
    const { wrapper, dispatch } = mountModal();
    await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
    await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
    await flushPromises();
    expect(dispatch).toHaveBeenCalledWith(
      'leads/create',
      expect.objectContaining({ priority: null })
    );
  });
});

describe('NewLeadModal — valor', () => {
  it('valor que não é número: frase do campo de valor e Criar travado', async () => {
    const { wrapper } = mountModal();
    await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
    await wrapper.find('[data-testid="new-lead-value"]').setValue('mil');
    expect(wrapper.find('[data-testid="new-lead-value-erro"]').text()).toBe(
      'RAMON.CAMPO_VALOR.INVALIDO'
    );
    expect(
      wrapper.find('[data-testid="new-lead-save"]').attributes('disabled')
    ).toBeDefined();
  });
});

// FU-15: o Closer anota o relato na hora; o Salvar mostra que roda; o aviso de duplicado se lê.
describe('NewLeadModal — depois de criar', () => {
  it('abre a ficha do lead criado', async () => {
    const { wrapper, dispatch } = mountModal();
    await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
    await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
    await flushPromises();
    expect(dispatch).toHaveBeenCalledWith('leads/select', 99);
    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('o Salvar mostra que está rodando enquanto cria', async () => {
    const { wrapper, dispatch } = mountModal();
    let terminar;
    dispatch.mockImplementation(tipo =>
      tipo === 'leads/create'
        ? new Promise(r => {
            terminar = () => r({ id: 99 });
          })
        : Promise.resolve()
    );
    await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
    await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
    await flushPromises();
    const salvar = wrapper.findComponent('[data-testid="new-lead-save"]');
    expect(salvar.props('isLoading')).toBe(true);
    terminar();
    await flushPromises();
    expect(salvar.props('isLoading')).toBe(false);
  });

  it('"Abrir existente" é link azul do kit, legível sobre o aviso âmbar', async () => {
    const { wrapper, dispatch } = mountModal();
    dispatch.mockImplementation(tipo =>
      tipo === 'leads/create'
        ? Promise.reject(
            Object.assign(new Error('duplicado'), {
              response: {
                status: 409,
                data: {
                  existing: { id: 7, name: 'Lead Teste', stage_name: 'Novo' },
                },
              },
            })
          )
        : Promise.resolve()
    );
    await wrapper.find('[data-testid="new-lead-name"]').setValue('Maria');
    await wrapper.find('[data-testid="new-lead-save"]').trigger('click');
    await flushPromises();
    const abrir = wrapper.find('[data-testid="new-lead-open-existing"]');
    expect(abrir.element.tagName).toBe('BUTTON');
    expect(abrir.classes()).toContain('text-n-blue-11');
    expect(abrir.classes()).toContain('underline');
    expect(abrir.classes().join(' ')).not.toContain('amber');
    await abrir.trigger('click');
    expect(dispatch).toHaveBeenCalledWith('leads/select', 7);
  });
});
