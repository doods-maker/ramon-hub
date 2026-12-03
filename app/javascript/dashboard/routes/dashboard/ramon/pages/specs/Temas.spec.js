import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Temas from '../Temas.vue';
import ConfirmModal from '../../components/ConfirmModal.vue';
import RamonTemasAPI from 'dashboard/api/ramonTemas';

vi.mock('dashboard/api/ramonTemas', () => ({
  default: {
    lista: vi.fn(),
    criar: vi.fn(),
    atualizar: vi.fn(),
    remover: vi.fn(),
  },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: key => key }),
}));

const entregue = (extra = {}) => ({
  id: 1,
  tipo: 'entregue',
  data: '2026-12-01',
  formato: 'carrossel',
  tese: 'bpc',
  texto: 'Gancho do BPC',
  status: null,
  origem: 'notion',
  ...extra,
});
const fila = (extra = {}) => ({
  id: 5,
  tipo: 'fila',
  data: null,
  formato: null,
  tese: 'auxilio',
  texto: 'Sugestão A',
  status: 'aguardando-fato',
  origem: 'hub',
  ...extra,
});
const resposta = (extra = {}) => ({
  data: {
    entregues: [
      entregue(),
      entregue({ id: 2, tese: 'loas', texto: 'Outro assunto' }),
    ],
    fila: [fila()],
    pode_editar: true,
    ...extra,
  },
});

const montar = async extra => {
  RamonTemasAPI.lista.mockResolvedValue(resposta(extra));
  const w = mount(Temas, { global: { stubs: { RamonPageHeader: true } } });
  await flushPromises();
  return w;
};

describe('Temas', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lista as duas colunas e formata a data sem fuso', async () => {
    const w = await montar();
    expect(RamonTemasAPI.lista).toHaveBeenCalledWith(120);
    expect(w.findAll('[data-testid="entregue"]')).toHaveLength(2);
    expect(w.findAll('[data-testid="fila-item"]')).toHaveLength(1);
    expect(w.find('[data-testid="entregue"]').text()).toContain('01/12/2026');
  });

  it('busca filtra entregues por texto e por tese', async () => {
    const w = await montar();
    await w.find('[data-testid="busca"]').setValue('assunto');
    expect(w.findAll('[data-testid="entregue"]')).toHaveLength(1);
    await w.find('[data-testid="busca"]').setValue('BPC');
    expect(w.findAll('[data-testid="entregue"]')).toHaveLength(1);
    expect(w.find('[data-testid="entregue"]').text()).toContain(
      'Gancho do BPC'
    );
  });

  it.each([60, 365])('período %i chama a API com dias', async dias => {
    const w = await montar();
    await w.find('[data-testid="periodo"]').setValue(dias);
    await flushPromises();
    expect(RamonTemasAPI.lista).toHaveBeenLastCalledWith(dias);
  });

  it('editor adiciona item na fila', async () => {
    const w = await montar();
    RamonTemasAPI.criar.mockResolvedValue({ data: fila({ id: 6 }) });
    await w.find('[data-testid="novo-texto"]').setValue('Ideia nova');
    await w.find('[data-testid="novo-tese"]').setValue('bpc');
    await w.find('[data-testid="adicionar"]').trigger('click');
    await flushPromises();
    expect(RamonTemasAPI.criar).toHaveBeenCalledWith({
      texto: 'Ideia nova',
      tese: 'bpc',
      status: 'aguardando-fato',
    });
    expect(RamonTemasAPI.lista).toHaveBeenCalledTimes(2);
  });

  it('editor edita e remove, com selo de status', async () => {
    const w = await montar();
    expect(w.find('[data-testid="status-chip"]').classes().join(' ')).toContain(
      'amber'
    );
    RamonTemasAPI.atualizar.mockResolvedValue({ data: fila() });
    await w.find('[data-testid="fila-texto"]').setValue('Sugestão B');
    await w.find('[data-testid="fila-status"]').setValue('pronto-para-pauta');
    await w.find('[data-testid="salvar-item"]').trigger('click');
    await flushPromises();
    expect(RamonTemasAPI.atualizar).toHaveBeenCalledWith(5, {
      texto: 'Sugestão B',
      tese: 'auxilio',
      status: 'pronto-para-pauta',
    });
    RamonTemasAPI.remover.mockResolvedValue({});
    await w.find('[data-testid="remover-item"]').trigger('click');
    expect(RamonTemasAPI.remover).not.toHaveBeenCalled();
    w.findComponent(ConfirmModal).vm.$emit('confirm');
    await flushPromises();
    expect(RamonTemasAPI.remover).toHaveBeenCalledWith(5);
  });

  it('cancelar a confirmação não remove', async () => {
    const w = await montar();
    await w.find('[data-testid="remover-item"]').trigger('click');
    w.findComponent(ConfirmModal).vm.$emit('cancel');
    await flushPromises();
    expect(RamonTemasAPI.remover).not.toHaveBeenCalled();
    expect(w.findComponent(ConfirmModal).exists()).toBe(false);
  });

  it('salvar uma linha não descarta a edição em andamento de outra', async () => {
    const w = await montar({ fila: [fila(), fila({ id: 6, texto: 'B' })] });
    const textos = () => w.findAll('[data-testid="fila-texto"]');
    await textos()[1].setValue('B editado');
    RamonTemasAPI.atualizar.mockResolvedValue({ data: fila() });
    await w.findAll('[data-testid="salvar-item"]')[0].trigger('click');
    await flushPromises();
    expect(textos()[1].element.value).toBe('B editado');
  });

  it('status desconhecido aparece como opção de reserva', async () => {
    const w = await montar({ fila: [fila({ status: 'novo-status' })] });
    expect(w.find('[data-testid="fila-status"]').text()).toContain(
      'novo-status'
    );
  });

  it('selo verde para pronto-para-pauta', async () => {
    const w = await montar({ fila: [fila({ status: 'pronto-para-pauta' })] });
    expect(w.find('[data-testid="status-chip"]').classes().join(' ')).toContain(
      'teal'
    );
  });

  it('leitura esconde todos os controles', async () => {
    const w = await montar({ pode_editar: false });
    expect(w.findAll('[data-testid="fila-item"]')).toHaveLength(1);
    expect(w.find('[data-testid="adicionar"]').exists()).toBe(false);
    expect(w.find('[data-testid="salvar-item"]').exists()).toBe(false);
    expect(w.find('[data-testid="remover-item"]').exists()).toBe(false);
    expect(w.find('[data-testid="fila-texto"]').exists()).toBe(false);
  });
});
