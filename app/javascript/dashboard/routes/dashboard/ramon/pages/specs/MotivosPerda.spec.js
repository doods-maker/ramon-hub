import { mount, flushPromises } from '@vue/test-utils';
import MotivosPerda from '../MotivosPerda.vue';
import LostReasonsAPI from 'dashboard/api/lostReasons';
import { oferecerDesfazer } from '../../components/AvisoDesfazer.vue';

const t = (key, params) =>
  params ? `${key} ${Object.values(params).join(' ')}` : key;
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t }) }));
const dispatch = vi.fn();
vi.mock('vuex', () => ({ useStore: () => ({ dispatch }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('../../components/AvisoDesfazer.vue', () => ({
  oferecerDesfazer: vi.fn(),
}));
vi.mock('dashboard/api/lostReasons', () => ({
  default: {
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    reorder: vi.fn(),
    fundir: vi.fn(),
  },
}));

const motivo = (id, name, extra = {}) => ({
  id,
  name,
  position: id,
  archived: false,
  do_sistema: false,
  leads_count: 0,
  em_uso: false,
  ...extra,
});
const LISTA = [
  motivo(1, 'Honorário', { leads_count: 3, em_uso: true }),
  motivo(2, 'Já tem advogado'),
  motivo(3, 'Sem viabilidade', { do_sistema: true, em_uso: true }),
];

const montar = async (lista = LISTA) => {
  LostReasonsAPI.get.mockResolvedValue({ data: lista });
  const wrapper = mount(MotivosPerda, {
    attachTo: document.body,
    global: { mocks: { $t: t } },
  });
  await flushPromises();
  return wrapper;
};
const linha = (wrapper, nome) =>
  wrapper
    .findAll('[data-testid="motivo-linha"]')
    .find(l => l.text().includes(nome));
const abrirMenu = async (wrapper, nome) => {
  await linha(wrapper, nome)
    .find('[data-testid="motivo-opcoes"]')
    .trigger('click');
};

describe('MotivosPerda.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
  });

  it('lista os motivos com a contagem de leads', async () => {
    const wrapper = await montar();
    expect(wrapper.findAll('[data-testid="motivo-linha"]')).toHaveLength(3);
    expect(linha(wrapper, 'Honorário').text()).toContain('3');
  });

  it('erro na busca mostra o aviso com "Tentar de novo", nunca o vazio', async () => {
    LostReasonsAPI.get.mockRejectedValueOnce(new Error('x'));
    const wrapper = mount(MotivosPerda, { global: { mocks: { $t: t } } });
    await flushPromises();
    expect(wrapper.find('[data-testid="motivos-vazio"]').exists()).toBe(false);
    LostReasonsAPI.get.mockResolvedValue({ data: LISTA });
    await wrapper.find('[data-testid="motivos-tentar"]').trigger('click');
    await flushPromises();
    expect(wrapper.findAll('[data-testid="motivo-linha"]')).toHaveLength(3);
  });

  it('lista vazia mostra o vazio com a ação de criar', async () => {
    const wrapper = await montar([]);
    expect(wrapper.find('[data-testid="motivos-vazio"]').exists()).toBe(true);
  });

  it('renomear diz quantos leads passam a mostrar o nome novo e grava no botão', async () => {
    LostReasonsAPI.update.mockResolvedValue({ data: {} });
    const wrapper = await montar();
    await linha(wrapper, 'Honorário')
      .find('[data-testid="motivo-renomear"]')
      .trigger('click');
    expect(wrapper.find('[data-testid="renomear-aviso"]').text()).toContain(
      'RAMON.MOTIVOS_PERDA.RENOMEAR.AVISO 3'
    );
    await wrapper
      .find('[data-testid="renomear-campo"]')
      .setValue('Valor do honorário');
    expect(LostReasonsAPI.update).not.toHaveBeenCalled();
    await wrapper.find('[data-testid="renomear-confirmar"]').trigger('click');
    await flushPromises();
    expect(LostReasonsAPI.update).toHaveBeenCalledWith(1, {
      name: 'Valor do honorário',
    });
    expect(dispatch).toHaveBeenCalledWith('leadConfig/get');
  });

  it('motivo do sistema não renomeia', async () => {
    const wrapper = await montar();
    expect(
      linha(wrapper, 'Sem viabilidade')
        .find('[data-testid="motivo-renomear"]')
        .attributes('disabled')
    ).toBeDefined();
  });

  it('excluir só aparece sem uso e confirma antes', async () => {
    LostReasonsAPI.delete.mockResolvedValue({
      data: { resultado: 'excluido' },
    });
    const wrapper = await montar();
    await abrirMenu(wrapper, 'Honorário');
    expect(wrapper.find('[data-testid="motivo-excluir"]').exists()).toBe(false);
    await abrirMenu(wrapper, 'Honorário');
    await abrirMenu(wrapper, 'Já tem advogado');
    await wrapper.find('[data-testid="motivo-excluir"]').trigger('click');
    expect(LostReasonsAPI.delete).not.toHaveBeenCalled();
    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    await flushPromises();
    expect(LostReasonsAPI.delete).toHaveBeenCalledWith(2);
  });

  it('arquivar faz na hora e oferece "Desfazer", que reativa', async () => {
    LostReasonsAPI.update.mockResolvedValue({ data: {} });
    const wrapper = await montar();
    await abrirMenu(wrapper, 'Honorário');
    await wrapper.find('[data-testid="motivo-arquivar"]').trigger('click');
    await flushPromises();
    expect(LostReasonsAPI.update).toHaveBeenCalledWith(1, { archived: true });
    const [, volta] = oferecerDesfazer.mock.calls[0];
    await volta();
    expect(LostReasonsAPI.update).toHaveBeenLastCalledWith(1, {
      archived: false,
    });
  });

  it('descer troca a ordem e grava a lista inteira', async () => {
    LostReasonsAPI.reorder.mockResolvedValue({});
    const wrapper = await montar();
    await linha(wrapper, 'Honorário')
      .find('[data-testid="motivo-descer"]')
      .trigger('click');
    await flushPromises();
    expect(LostReasonsAPI.reorder).toHaveBeenCalledWith([2, 1, 3]);
    expect(wrapper.findAll('[data-testid="motivo-linha"]')[0].text()).toContain(
      'Já tem advogado'
    );
  });

  it('arquivados ficam numa seção recolhida "Arquivados (N)", abaixo dos ativos', async () => {
    const wrapper = await montar([
      ...LISTA,
      motivo(4, 'Automação: Esfriou', { archived: true, leads_count: 2 }),
    ]);
    expect(linha(wrapper, 'Automação: Esfriou')).toBeUndefined();
    const abre = wrapper.find('[data-testid="motivos-arquivados"]');
    expect(abre.text()).toContain('RAMON.MOTIVOS_PERDA.ARQUIVADOS 1');
    expect(abre.attributes('aria-expanded')).toBe('false');
    await abre.trigger('click');
    expect(linha(wrapper, 'Automação: Esfriou')).toBeDefined();
  });

  it('o filtro acha o motivo pelo nome, sem acento, inclusive entre os arquivados', async () => {
    const wrapper = await montar([
      ...LISTA,
      motivo(4, 'Já é aposentado', { archived: true }),
    ]);
    await wrapper.find('[data-testid="motivos-busca"]').setValue('ja ');
    const nomes = wrapper
      .findAll('[data-testid="motivo-linha"]')
      .map(l => l.text());
    expect(nomes).toHaveLength(2);
    expect(nomes.join()).toContain('Já tem advogado');
    expect(nomes.join()).toContain('Já é aposentado');
  });

  it('renomear para um nome que já existe vira "Fundir com X" e diz quantos leads passam', async () => {
    LostReasonsAPI.fundir.mockResolvedValue({});
    const wrapper = await montar();
    await linha(wrapper, 'Honorário')
      .find('[data-testid="motivo-renomear"]')
      .trigger('click');
    await wrapper
      .find('[data-testid="renomear-campo"]')
      .setValue('Já tem advogado ');
    expect(wrapper.find('[data-testid="renomear-aviso"]').text()).toContain(
      'RAMON.MOTIVOS_PERDA.FUNDIR.AVISO 3 Honorário Já tem advogado'
    );
    const botao = wrapper.find('[data-testid="renomear-confirmar"]');
    expect(botao.text()).toContain(
      'RAMON.MOTIVOS_PERDA.FUNDIR.BOTAO Já tem advogado'
    );
    await botao.trigger('click');
    await flushPromises();
    expect(LostReasonsAPI.fundir).toHaveBeenCalledWith(1, 2);
    expect(LostReasonsAPI.update).not.toHaveBeenCalled();
  });
});
