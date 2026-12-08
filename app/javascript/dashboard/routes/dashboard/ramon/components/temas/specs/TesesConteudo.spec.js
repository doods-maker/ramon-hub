import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import TesesConteudo from '../TesesConteudo.vue';
import ConfirmModal from '../../ConfirmModal.vue';
import RamonConteudoTesesAPI from 'dashboard/api/ramonConteudoTeses';
import { useAlert } from 'dashboard/composables';

vi.mock('dashboard/api/ramonConteudoTeses', () => ({
  default: {
    lista: vi.fn(),
    criar: vi.fn(),
    atualizar: vi.fn(),
    remover: vi.fn(),
  },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (key, p) => (p ? `${key} ${JSON.stringify(p)}` : key) }),
}));

const tese = (extra = {}) => ({
  id: 1,
  nome: 'BPC',
  foco: 'idoso',
  peso: 60,
  ativa: true,
  position: 0,
  ...extra,
});
const resposta = (payload, podeEditar = true) => ({
  data: { payload, pode_editar: podeEditar },
});
const montar = async (payload, podeEditar = true) => {
  RamonConteudoTesesAPI.lista.mockResolvedValue(resposta(payload, podeEditar));
  const w = mount(TesesConteudo, {
    global: { stubs: { ConfirmModal: false } },
  });
  await flushPromises();
  return w;
};
const dois = () => [
  tese(),
  tese({ id: 2, nome: 'Auxílio', peso: 40 }),
  tese({ id: 3, nome: 'Off', peso: 50, ativa: false }),
];

describe('TesesConteudo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    RamonConteudoTesesAPI.atualizar.mockResolvedValue({ data: {} });
    RamonConteudoTesesAPI.criar.mockResolvedValue({ data: {} });
    RamonConteudoTesesAPI.remover.mockResolvedValue({});
  });

  it('lista as teses e soma só os pesos ativos', async () => {
    const w = await montar(dois());
    expect(w.findAll('[data-testid="tese-item"]')).toHaveLength(3);
    expect(w.find('[data-testid="tese-nome"]').element.value).toBe('BPC');
    expect(w.find('[data-testid="teses-soma"]').text()).toContain('"soma":100');
  });

  it('aviso só quando a soma não é 100, e acompanha a edição do peso', async () => {
    const w = await montar(dois());
    expect(w.find('[data-testid="teses-soma-aviso"]').exists()).toBe(false);
    const peso = w.find('[data-testid="tese-peso"]');
    await peso.setValue(50);
    await peso.trigger('change');
    expect(w.find('[data-testid="teses-soma-aviso"]').exists()).toBe(true);
    expect(w.find('[data-testid="teses-soma"]').text()).toContain('"soma":90');
    expect(RamonConteudoTesesAPI.atualizar).toHaveBeenCalledWith(1, {
      peso: 50,
    });
    await peso.setValue(60);
    await peso.trigger('change');
    expect(w.find('[data-testid="teses-soma-aviso"]').exists()).toBe(false);
  });

  it('sem permissão: sem adicionar e campos desabilitados', async () => {
    const w = await montar(dois(), false);
    expect(w.find('[data-testid="tese-adicionar"]').exists()).toBe(false);
    expect(
      w.find('[data-testid="tese-peso"]').attributes('disabled')
    ).toBeDefined();
  });

  it('adiciona com nome, foco e peso e recarrega', async () => {
    const w = await montar(dois());
    await w.find('[data-testid="nova-nome"]').setValue('Nova');
    await w.find('[data-testid="nova-foco"]').setValue('foco x');
    await w.find('[data-testid="nova-peso"]').setValue(5);
    await w.find('[data-testid="tese-adicionar"]').trigger('click');
    await flushPromises();
    expect(RamonConteudoTesesAPI.criar).toHaveBeenCalledWith({
      nome: 'Nova',
      foco: 'foco x',
      peso: 5,
    });
    expect(RamonConteudoTesesAPI.lista).toHaveBeenCalledTimes(2);
  });

  it('desligar chama atualizar com ativa false', async () => {
    const w = await montar(dois());
    const box = w.find('[data-testid="tese-ativa"]');
    await box.setValue(false);
    expect(RamonConteudoTesesAPI.atualizar).toHaveBeenCalledWith(1, {
      ativa: false,
    });
  });

  it('remover pede confirmação', async () => {
    const w = await montar(dois());
    await w.find('[data-testid="tese-remover"]').trigger('click');
    expect(RamonConteudoTesesAPI.remover).not.toHaveBeenCalled();
    w.findComponent(ConfirmModal).vm.$emit('confirm');
    await flushPromises();
    expect(RamonConteudoTesesAPI.remover).toHaveBeenCalledWith(1);
  });

  it('lista vazia mostra o aviso de vazio', async () => {
    const w = await montar([]);
    expect(w.text()).toContain('RAMON.TEMAS.TESES.VAZIO');
  });

  it('erro da API mostra a mensagem do servidor', async () => {
    RamonConteudoTesesAPI.criar.mockRejectedValue({
      response: { data: { error: 'já existe uma tese com esse nome' } },
    });
    const w = await montar(dois());
    await w.find('[data-testid="nova-nome"]').setValue('BPC');
    await w.find('[data-testid="tese-adicionar"]').trigger('click');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith('já existe uma tese com esse nome');
  });
});
