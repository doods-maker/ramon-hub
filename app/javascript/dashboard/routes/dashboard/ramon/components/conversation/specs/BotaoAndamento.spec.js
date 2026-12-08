import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import AndamentoAPI from 'dashboard/api/ramonAndamento';
import { useAlert } from 'dashboard/composables';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import BotaoAndamento from '../BotaoAndamento.vue';

const portaria = ref(true);

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('shared/helpers/mitt', () => ({ emitter: { emit: vi.fn() } }));
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: name =>
    name === 'getSelectedChat'
      ? ref({ id: 101, inbox_id: 6 })
      : ref(() => ({ portaria_enabled: portaria.value })),
}));
vi.mock('dashboard/api/ramonAndamento', () => ({
  default: { get: vi.fn(), clientes: vi.fn() },
}));

const DialogStub = {
  template: '<div><slot /></div>',
  methods: { open() {}, close() {} },
};
const mountBotao = (props = {}) =>
  mount(BotaoAndamento, {
    props,
    global: {
      mocks: { $t: k => k },
      stubs: { Dialog: DialogStub, NextButton: false },
    },
  });

describe('BotaoAndamento', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    portaria.value = true;
  });

  it('não aparece fora da caixa do escritório', () => {
    portaria.value = false;
    expect(mountBotao().find('[data-testid="botao-andamento"]').exists()).toBe(
      false
    );
  });

  it('comRotulo: "Andamento" com file-search, depois do divisor', () => {
    const w = mountBotao({ comRotulo: true });
    const botao = w.find('[data-testid="botao-andamento"]');
    expect(botao.text()).toContain('RAMON.CAIXA.ANDAMENTO');
    expect(botao.find('.i-lucide-file-search').exists()).toBe(true);
    expect(w.html().indexOf('caixa-divisor')).toBeLessThan(
      w.html().indexOf('botao-andamento')
    );
  });

  it('sem comRotulo: só o ícone', () => {
    expect(mountBotao().find('[data-testid="botao-andamento"]').text()).toBe(
      ''
    );
  });

  it('fora da caixa do escritório: nem divisor', () => {
    portaria.value = false;
    expect(mountBotao().find('[data-testid="caixa-divisor"]').exists()).toBe(
      false
    );
  });

  it('ok: põe o texto no editor', async () => {
    AndamentoAPI.get.mockResolvedValue({
      data: { situacao: 'ok', texto: 'Oi, Maria!' },
    });
    const wrapper = mountBotao();
    await wrapper.find('[data-testid="botao-andamento"]').trigger('click');
    await flushPromises();
    expect(AndamentoAPI.get).toHaveBeenCalledWith(101, undefined);
    expect(emitter.emit).toHaveBeenCalledWith(
      BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR,
      'Oi, Maria!'
    );
  });

  it.each([
    ['sem_processo', 'RAMON.ANDAMENTO.SEM_PROCESSO'],
    ['advbox_fora', 'RAMON.ANDAMENTO.ADVBOX_FORA'],
  ])('%s: aviso e nada no editor', async (situacao, chave) => {
    AndamentoAPI.get.mockResolvedValue({ data: { situacao, texto: null } });
    const wrapper = mountBotao();
    await wrapper.find('[data-testid="botao-andamento"]').trigger('click');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith(chave);
    expect(emitter.emit).not.toHaveBeenCalled();
  });

  it('escolher: busca e o texto é do cliente escolhido', async () => {
    vi.useFakeTimers();
    AndamentoAPI.get
      .mockResolvedValueOnce({ data: { situacao: 'escolher' } })
      .mockResolvedValueOnce({ data: { situacao: 'ok', texto: 'Oi, Maria!' } });
    AndamentoAPI.clientes.mockResolvedValue({
      data: { clientes: [{ id: 1, nome: 'Maria', cidade: 'Tubarão' }] },
    });
    const wrapper = mountBotao();
    await wrapper.find('[data-testid="botao-andamento"]').trigger('click');
    await flushPromises();
    expect(emitter.emit).not.toHaveBeenCalled();
    await wrapper.find('[data-testid="andamento-busca"]').setValue('maria');
    await vi.advanceTimersByTimeAsync(400);
    await flushPromises();
    expect(AndamentoAPI.clientes).toHaveBeenCalledWith(101, 'maria');
    const item = wrapper.find('[data-testid="andamento-cliente"]');
    expect(item.text()).toBe('Maria — Tubarão');
    await item.trigger('click');
    await flushPromises();
    expect(AndamentoAPI.get).toHaveBeenLastCalledWith(101, 1);
    expect(emitter.emit).toHaveBeenCalledWith(
      BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR,
      'Oi, Maria!'
    );
    vi.useRealTimers();
  });

  it('busca com ADVBOX fora: avisa e não lista', async () => {
    vi.useFakeTimers();
    AndamentoAPI.get.mockResolvedValue({ data: { situacao: 'escolher' } });
    AndamentoAPI.clientes.mockResolvedValue({
      data: { situacao: 'advbox_fora', clientes: [] },
    });
    const wrapper = mountBotao();
    await wrapper.find('[data-testid="botao-andamento"]').trigger('click');
    await flushPromises();
    await wrapper.find('[data-testid="andamento-busca"]').setValue('maria');
    await vi.advanceTimersByTimeAsync(400);
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith('RAMON.ANDAMENTO.ADVBOX_FORA');
    expect(wrapper.find('[data-testid="andamento-cliente"]').exists()).toBe(
      false
    );
    vi.useRealTimers();
  });

  it('não repete enquanto carrega', async () => {
    AndamentoAPI.get.mockReturnValue(new Promise(() => {}));
    const wrapper = mountBotao();
    const botao = wrapper.find('[data-testid="botao-andamento"]');
    await botao.trigger('click');
    await botao.trigger('click');
    expect(AndamentoAPI.get).toHaveBeenCalledTimes(1);
  });
});
