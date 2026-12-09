import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Temas from '../Temas.vue';
import ConfirmModal from '../../components/ConfirmModal.vue';
import RamonTemasAPI from 'dashboard/api/ramonTemas';
import RamonConteudoTesesAPI from 'dashboard/api/ramonConteudoTeses';

vi.mock('dashboard/api/ramonTemas', () => ({
  default: {
    lista: vi.fn(),
    criar: vi.fn(),
    atualizar: vi.fn(),
    remover: vi.fn(),
  },
}));
vi.mock('dashboard/api/ramonConteudoTeses', () => ({
  default: {
    lista: vi.fn(),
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
  beforeEach(() => {
    vi.clearAllMocks();
    RamonConteudoTesesAPI.lista.mockResolvedValue({
      data: {
        payload: [
          { id: 1, nome: 'BPC', ativa: true },
          { id: 2, nome: 'Auxílio-acidente', ativa: true },
        ],
        pode_editar: false,
      },
    });
  });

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
    await w.find('[data-testid="novo-tese"]').setValue('BPC');
    await w.find('[data-testid="adicionar"]').trigger('click');
    await flushPromises();
    expect(RamonTemasAPI.criar).toHaveBeenCalledWith({
      texto: 'Ideia nova',
      tese: 'BPC',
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

  it('carregando: esqueleto, sem "nenhuma sugestão" nem "nada entregue" (CL-14)', async () => {
    let soltar;
    RamonTemasAPI.lista.mockReturnValue(
      new Promise(r => {
        soltar = () => r(resposta());
      })
    );
    const w = mount(Temas, { global: { stubs: { RamonPageHeader: true } } });
    await flushPromises();
    expect(w.findAll('[data-testid="temas-carregando"]')).toHaveLength(2);
    expect(w.text()).not.toContain('RAMON.TEMAS.VAZIO_FILA');
    expect(w.text()).not.toContain('RAMON.TEMAS.VAZIO_ENTREGUES');
    soltar();
    await flushPromises();
    expect(w.find('[data-testid="temas-carregando"]').exists()).toBe(false);
    expect(w.findAll('[data-testid="entregue"]')).toHaveLength(2);
  });

  it('falha: aviso com Tentar de novo e nada de vazio (CL-14)', async () => {
    RamonTemasAPI.lista.mockRejectedValueOnce(new Error('rede'));
    const w = mount(Temas, { global: { stubs: { RamonPageHeader: true } } });
    await flushPromises();
    expect(w.find('[data-testid="aviso-falha"]').text()).toContain(
      'RAMON.TEMAS.LOAD_ERROR'
    );
    expect(w.text()).not.toContain('RAMON.TEMAS.VAZIO_FILA');
    expect(w.text()).not.toContain('RAMON.TEMAS.VAZIO_ENTREGUES');
    RamonTemasAPI.lista.mockResolvedValue(resposta());
    await w.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(w.find('[data-testid="aviso-falha"]').exists()).toBe(false);
    expect(w.findAll('[data-testid="fila-item"]')).toHaveLength(1);
  });

  it('trocar o período mantém os entregues na tela, esmaecidos, até a resposta', async () => {
    const w = await montar();
    let soltar;
    RamonTemasAPI.lista.mockReturnValue(
      new Promise(r => {
        soltar = () => r(resposta());
      })
    );
    await w.find('[data-testid="periodo"]').setValue('365');
    expect(w.findAll('[data-testid="entregue"]')).toHaveLength(2);
    expect(
      w.find('[data-testid="entregues-lista"]').attributes('aria-busy')
    ).toBe('true');
    soltar();
    await flushPromises();
    expect(
      w.find('[data-testid="entregues-lista"]').attributes('aria-busy')
    ).toBe('false');
  });

  it('a tese é escolhida da lista das teses do conteúdo; a antiga digitada fica como opção', async () => {
    const w = await montar();
    const opcoes = sel =>
      w
        .find(sel)
        .findAll('option')
        .map(o => o.element.value);
    expect(opcoes('[data-testid="novo-tese"]')).toEqual([
      '',
      'BPC',
      'Auxílio-acidente',
    ]);
    expect(opcoes('[data-testid="fila-tese"]')).toEqual([
      '',
      'BPC',
      'Auxílio-acidente',
      'auxilio',
    ]);
    expect(w.find('[data-testid="fila-tese"]').element.value).toBe('auxilio');
  });

  it('linha editada e não salva ganha o selo "não salvo"; salvar tira', async () => {
    const w = await montar();
    expect(w.find('[data-testid="fila-nao-salvo"]').exists()).toBe(false);
    await w.find('[data-testid="fila-texto"]').setValue('Sugestão B');
    expect(w.find('[data-testid="fila-nao-salvo"]').exists()).toBe(true);
    RamonTemasAPI.atualizar.mockResolvedValue({ data: fila() });
    RamonTemasAPI.lista.mockResolvedValue(
      resposta({ fila: [fila({ texto: 'Sugestão B' })] })
    );
    await w.find('[data-testid="salvar-item"]').trigger('click');
    await flushPromises();
    expect(w.find('[data-testid="fila-nao-salvo"]').exists()).toBe(false);
  });

  it('tema antigo sem tese mostra "Sem tese" e não nasce "não salvo"', async () => {
    const w = await montar({ fila: [fila({ tese: null })] });
    const select = w.find('[data-testid="fila-tese"]');
    expect(select.element.value).toBe('');
    expect(select.element.selectedOptions[0].text).toBe('RAMON.TEMAS.SEM_TESE');
    expect(w.find('[data-testid="fila-nao-salvo"]').exists()).toBe(false);
  });
});
