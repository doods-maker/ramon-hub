import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import FilaValidacao from '../FilaValidacao.vue';
import { TEXTO_TOM } from '../../../helpers/ui';
import pt from 'dashboard/i18n/locale/pt_BR/ramon.json';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k) }),
}));
const alerta = vi.hoisted(() => vi.fn());
vi.mock('dashboard/composables', () => ({ useAlert: alerta }));

const aptos = vi.hoisted(() => ({
  get: vi.fn(),
  validarLote: vi.fn(() =>
    Promise.resolve({ data: { validados: [1], recusados: [] } })
  ),
}));
vi.mock('dashboard/api/leadAptos', () => ({ default: aptos }));
const leads = vi.hoisted(() => ({ apto: vi.fn(() => Promise.resolve({})) }));
vi.mock('dashboard/api/leads', () => ({ default: leads }));

const fila = [
  {
    id: 1,
    name: 'Maria',
    tese: 'Auxílio-acidente (B36)',
    closer: 'Caio',
    apto_situacao: 'aguardando',
    apto_prazo: '2026-11-23T23:59:59-03:00',
    apto_dias_restantes: 3,
    sem_validador: true,
  },
  {
    id: 2,
    name: 'João',
    tese: 'BPC/LOAS',
    closer: 'Caio',
    apto_situacao: 'devolvido',
    devolvido_motivo: 'Falta o laudo',
  },
];

const montar = (role = 'agent') =>
  mount(FilaValidacao, {
    global: {
      plugins: [
        createStore({
          getters: { getCurrentRole: () => role },
          modules: {
            agents: {
              namespaced: true,
              getters: { getAgents: () => [{ id: 9, name: 'Dra. Rafaela' }] },
              actions: { get: vi.fn() },
            },
          },
        }),
      ],
      mocks: { $t: k => k },
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        ConfirmModal: { name: 'ConfirmModal', template: '<div />' },
      },
    },
  });

const janela = wrapper => wrapper.findComponent({ name: 'ConfirmModal' });
const validarLote = async wrapper => {
  await wrapper.find('[data-testid="validacao-lote"]').trigger('click');
  janela(wrapper).vm.$emit('confirm');
};

describe('FilaValidacao.vue', () => {
  beforeEach(() => {
    aptos.get.mockClear();
    aptos.get.mockResolvedValue({ data: fila });
    aptos.validarLote.mockClear();
    leads.apto.mockClear();
  });

  it('lista os casos com tese, prazo e o motivo do devolvido', async () => {
    const wrapper = montar();
    await flushPromises();

    const linhas = wrapper.findAll('[data-testid="validacao-linha"]');
    expect(linhas).toHaveLength(2);
    expect(linhas[0].text()).toContain('Auxílio-acidente (B36)');
    expect(linhas[1].text()).toContain('Falta o laudo');
    // devolvido não entra na seleção do lote
    expect(linhas[1].find('[data-testid="validacao-marcar"]').exists()).toBe(
      false
    );
  });

  it('sem assinatura conferida no ZapSign avisa e mostra o prazo igual', async () => {
    aptos.get.mockResolvedValue({
      data: [
        { ...fila[0], assinatura_conferida: false },
        { ...fila[0], id: 3, assinatura_conferida: true },
        { ...fila[1], assinatura_conferida: false },
      ],
    });
    const wrapper = montar();
    await flushPromises();

    const avisos = wrapper
      .findAll('[data-testid="validacao-linha"]')
      .map(linha =>
        linha.find('[data-testid="validacao-sem-assinatura"]').exists()
      );
    expect(avisos).toEqual([true, false, false]);
    expect(wrapper.text()).toContain('RAMON.APTO.SEM_ASSINATURA');
    expect(
      wrapper
        .find('[data-testid="validacao-linha"] [data-testid="validacao-prazo"]')
        .text()
    ).toContain('RAMON.VALIDACAO_APTO.DIAS_RESTANTES {"count":3}');
  });

  it('valida em lote os marcados e recarrega', async () => {
    const wrapper = montar();
    await flushPromises();

    await wrapper.find('[data-testid="validacao-marcar"]').setValue(true);
    await validarLote(wrapper);
    await flushPromises();

    expect(aptos.validarLote).toHaveBeenCalledWith([1]);
    expect(aptos.get).toHaveBeenCalledTimes(2);
    expect(wrapper.emitted('mudou')).toHaveLength(1);
  });

  it('o apto não volta atrás: sem confirmar, nada é validado', async () => {
    const wrapper = montar();
    await flushPromises();

    await wrapper.find('[data-testid="validacao-marcar"]').setValue(true);
    await wrapper.find('[data-testid="validacao-lote"]').trigger('click');
    expect(janela(wrapper).exists()).toBe(true);
    await janela(wrapper).vm.$emit('cancel');

    expect(janela(wrapper).exists()).toBe(false);
    expect(aptos.validarLote).not.toHaveBeenCalled();
  });

  it('devolve um caso com motivo obrigatório', async () => {
    const wrapper = montar();
    await flushPromises();
    const linha = wrapper.findAll('[data-testid="validacao-linha"]')[0];

    await linha.find('[data-testid="validacao-devolver"]').trigger('click');
    expect(
      linha.find('[data-testid="validacao-devolver-confirmar"]').attributes()
    ).toHaveProperty('disabled');
    await linha.find('[data-testid="validacao-motivo"]').setValue('Sem CAT');
    await linha
      .find('[data-testid="validacao-devolver-confirmar"]')
      .trigger('click');
    await flushPromises();

    expect(leads.apto).toHaveBeenCalledWith(1, {
      acao: 'devolver',
      motivo: 'Sem CAT',
    });
    expect(wrapper.emitted('mudou')).toHaveLength(1);
  });

  it('mostra os dias úteis que faltam e marca o caso sem advogado', async () => {
    const wrapper = montar();
    await flushPromises();
    const linha = wrapper.findAll('[data-testid="validacao-linha"]')[0];

    expect(linha.text()).toContain('"count":3');
    expect(linha.find('[data-testid="validacao-sem-validador"]').exists()).toBe(
      true
    );
    // só o admin designa
    expect(linha.find('[data-testid="validacao-designar"]').exists()).toBe(
      false
    );
  });

  it('admin designa o advogado direto na lista', async () => {
    const wrapper = montar('administrator');
    await flushPromises();

    await wrapper.find('[data-testid="validacao-designar"]').setValue('9');
    await flushPromises();

    expect(leads.apto).toHaveBeenCalledWith(1, {
      acao: 'designar',
      userId: 9,
    });
  });

  it('atrasado diz há quantos dias úteis, em vermelho', async () => {
    aptos.get.mockResolvedValue({
      data: [{ ...fila[0], apto_dias_restantes: -2 }],
    });
    const wrapper = montar();
    await flushPromises();
    const prazo = wrapper.find('[data-testid="validacao-prazo"]');
    expect(prazo.text()).toContain('RAMON.VALIDACAO_APTO.ATRASADO {"count":2}');
    expect(prazo.classes()).toContain(TEXTO_TOM.ruby);
    expect(pt.RAMON.VALIDACAO_APTO.ATRASADO.split(' | ')[1]).toBe(
      'atrasado há {count} dias úteis'
    );
  });

  it('ação que falha não emite mudou', async () => {
    leads.apto.mockRejectedValueOnce(new Error('x'));
    const wrapper = montar('administrator');
    await flushPromises();
    await wrapper.find('[data-testid="validacao-designar"]').setValue('9');
    await flushPromises();
    expect(wrapper.emitted('mudou')).toBeUndefined();
  });

  it('fila vazia mostra o aviso', async () => {
    aptos.get.mockResolvedValue({ data: [] });
    const wrapper = montar();
    await flushPromises();

    expect(wrapper.find('[data-testid="validacao-vazia"]').exists()).toBe(true);
  });

  // Decisão 1b (09/12/2026): sem assinatura conferida não entra no lote.
  describe('assinatura não conferida (CL-10, decisão 1b)', () => {
    const comSemAssinatura = () =>
      aptos.get.mockResolvedValue({
        data: [
          { ...fila[0], assinatura_conferida: false },
          { ...fila[0], id: 3, name: 'Ana', assinatura_conferida: true },
        ],
      });

    it('a caixa fica desabilitada, com a dica do motivo', async () => {
      comSemAssinatura();
      const wrapper = montar();
      await flushPromises();

      const [semAssinatura, assinado] = wrapper.findAll(
        '[data-testid="validacao-marcar"]'
      );
      expect(semAssinatura.attributes()).toHaveProperty('disabled');
      expect(semAssinatura.attributes('title')).toBe(
        'RAMON.VALIDACAO_APTO.SEM_ASSINATURA_CAIXA'
      );
      expect(assinado.attributes()).not.toHaveProperty('disabled');
    });

    it('"Marcar todos" pula o sem assinatura e diz quantos pulou', async () => {
      comSemAssinatura();
      const wrapper = montar();
      await flushPromises();

      await wrapper
        .find('[data-testid="validacao-marcar-todos"]')
        .trigger('click');
      expect(
        wrapper.find('[data-testid="validacao-pulados"]').text()
      ).toContain('"count":1');
      await validarLote(wrapper);
      await flushPromises();
      expect(aptos.validarLote).toHaveBeenCalledWith([3]);
    });

    it('o que o servidor recusou aparece no aviso', async () => {
      aptos.validarLote.mockResolvedValueOnce({
        data: { validados: [1], recusados: [3] },
      });
      alerta.mockClear();
      const wrapper = montar();
      await flushPromises();
      await wrapper.find('[data-testid="validacao-marcar"]').setValue(true);
      await validarLote(wrapper);
      await flushPromises();

      expect(alerta).toHaveBeenCalledWith(
        expect.stringContaining('RAMON.VALIDACAO_APTO.RECUSADOS')
      );
    });
  });

  // CL-10: o contrato à vista na linha.
  it('mostra o selo do contrato (o mesmo da Passagem) e o link da pasta no Drive', async () => {
    aptos.get.mockResolvedValue({
      data: [
        {
          ...fila[0],
          contrato: { status: 'signed', assinado_em: '2026-11-11' },
          drive_url: 'https://drive.google.com/drive/folders/pasta-ficticia',
        },
        { ...fila[0], id: 3, contrato: { status: 'refused' } },
      ],
    });
    const wrapper = montar();
    await flushPromises();

    const pasta = wrapper.find('[data-testid="validacao-pasta"]');
    expect(pasta.attributes('href')).toBe(
      'https://drive.google.com/drive/folders/pasta-ficticia'
    );
    const selos = wrapper.findAll('[data-testid="validacao-contrato"]');
    expect(selos[0].text()).toContain('RAMON.FICHA.PASSAGEM.CONTRACT_SIGNED');
    expect(selos[1].text()).toContain(
      'RAMON.FICHA.PASSAGEM.CONTRACT_REFUSED_NO_DATE'
    );
  });

  it('devolver tem Cancelar e o motivo não passa de uma linha para outra', async () => {
    aptos.get.mockResolvedValue({
      data: [fila[0], { ...fila[0], id: 3, name: 'Ana' }],
    });
    const wrapper = montar();
    await flushPromises();
    const [primeira, segunda] = wrapper.findAll(
      '[data-testid="validacao-linha"]'
    );

    await primeira.find('[data-testid="validacao-devolver"]').trigger('click');
    await primeira.find('[data-testid="validacao-motivo"]').setValue('Sem CAT');
    await primeira
      .find('[data-testid="validacao-devolver-cancelar"]')
      .trigger('click');
    expect(primeira.find('[data-testid="validacao-motivo"]').exists()).toBe(
      false
    );
    await segunda.find('[data-testid="validacao-devolver"]').trigger('click');
    expect(segunda.find('[data-testid="validacao-motivo"]').element.value).toBe(
      ''
    );
  });
});
