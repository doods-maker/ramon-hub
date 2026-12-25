import { withFullI18n } from 'test-i18n';
import { mount, flushPromises } from '@vue/test-utils';
import IaCasosAPI from 'dashboard/api/captain/iaCasos';
import CaptainFerramentasAPI from 'dashboard/api/captain/ferramentas';
import { useAlert } from 'dashboard/composables';
import CasosTeste from '../CasosTeste.vue';
import CasoForm from '../CasoForm.vue';
import { oferecerDesfazer } from 'dashboard/routes/dashboard/ramon/components/AvisoDesfazer.vue';

withFullI18n();

// rota reativa: dá para trocar de assistente no meio do teste
const rota = vi.hoisted(() => ({ atual: null }));
vi.mock('vue-router', async () => {
  const { reactive } = await import('vue');
  rota.atual = reactive({ params: { accountId: '1', assistantId: '1' } });
  return { useRoute: () => rota.atual };
});
vi.mock('dashboard/components-next/captain/PageLayout.vue', () => ({
  default: {
    template:
      '<div><slot name="search" /><slot name="subHeader" /><slot name="body" /></div>',
  },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock(
  'dashboard/routes/dashboard/ramon/components/AvisoDesfazer.vue',
  () => ({
    default: {},
    oferecerDesfazer: vi.fn(),
  })
);
vi.mock('dashboard/api/captain/ferramentas', () => ({
  default: { get: vi.fn() },
}));
vi.mock('dashboard/api/captain/iaCasos', () => ({
  default: {
    casos: vi.fn(),
    rodadas: vi.fn(),
    rodada: vi.fn(),
    rodar: vi.fn(),
    criar: vi.fn(),
    atualizar: vi.fn(),
    remover: vi.fn(),
    restaurar: vi.fn(),
    noturno: vi.fn().mockResolvedValue({ data: { noturno: true } }),
  },
}));

const caso = (id, titulo, extra = {}) => ({
  id,
  titulo,
  grupo: 'auxilio-acidente',
  ativo: true,
  mensagens: [{ role: 'user', content: `fala ${titulo}` }],
  criterios: {},
  ...extra,
});
const CASOS = [
  caso(1, 'A3 · ainda trabalho'),
  caso(2, 'A5 · quanto cobram'),
  caso(3, 'A11 · quero o Dr. Ramon'),
  caso(4, 'B14 · aposentado', { ativo: false, grupo: 'acrescimo-25' }),
];
const RODADA = {
  id: 9,
  status: 'concluida',
  total: 3,
  passou: 2,
  falhou: 1,
  duracao_ms: 61000,
  created_at: '2026-10-06T15:00:00Z',
  resultados: [
    {
      caso_id: 1,
      passou: true,
      motivos: [],
      resposta: 'Pode continuar trabalhando.',
      ferramentas: [{ nome: 'faq_lookup', resultado: 'achei' }],
      handoff: false,
      duracao_ms: 9000,
    },
    {
      caso_id: 2,
      passou: false,
      motivos: ['Disse o proibido: desconto'],
      resposta: 'Te dou um desconto!',
      ferramentas: [
        {
          nome: 'mover_etapa',
          resultado: '[TESTE] faria mover_etapa(etapa: Ganho)',
        },
      ],
      handoff: false,
      duracao_ms: 8000,
    },
    { caso_id: 3, passou: true, motivos: [], resposta: 'ok', ferramentas: [] },
  ],
  comparacao: {
    rodada_id: 8,
    passou: 2,
    total: 3,
    pioraram: [2],
    melhoraram: [3],
  },
};

const montar = async () => {
  const wrapper = mount(CasosTeste);
  await flushPromises();
  return wrapper;
};

describe('Casos de teste da IA', () => {
  afterEach(() => {
    vi.useRealTimers();
    rota.atual.params.assistantId = '1';
  });
  beforeEach(() => {
    vi.useRealTimers();
    CaptainFerramentasAPI.get.mockResolvedValue({
      data: { payload: [{ id: 'faq_lookup', title: 'Buscar nas FAQs' }] },
    });
    IaCasosAPI.casos.mockResolvedValue({
      data: {
        payload: CASOS,
        estimativa: { casos: 3, custo_usd: 0.15, segundos: 60 },
      },
    });
    IaCasosAPI.rodadas.mockResolvedValue({
      data: { payload: [{ ...RODADA, resultados: undefined }], noturno: false },
    });
    IaCasosAPI.rodada.mockResolvedValue({ data: RODADA });
  });

  it('mostra o placar, a comparação e o caso que piorou primeiro', async () => {
    const wrapper = await montar();

    expect(wrapper.find('[data-testid="casos-placar"]').text()).toBe('2/3');
    expect(wrapper.find('[data-testid="casos-pioraram"]').text()).toBe(
      '1 got worse'
    );
    expect(wrapper.find('[data-testid="casos-melhoraram"]').exists()).toBe(
      true
    );
    const linhas = wrapper.findAll('[data-testid="caso-linha"]');
    expect(linhas).toHaveLength(4);
    expect(linhas[0].text()).toContain('A5');
    expect(linhas[0].find('[data-testid="caso-chip"]').text()).toBe(
      'Got worse'
    );
    expect(wrapper.find('[data-testid="casos-historico"]').text()).toContain(
      '2/3'
    );
  });

  it('liga a rodada da madrugada (I-X6)', async () => {
    const wrapper = await montar();
    wrapper
      .findComponent('[data-testid="casos-noturno-chave"]')
      .vm.$emit('update:modelValue', true);
    await flushPromises();
    expect(IaCasosAPI.noturno).toHaveBeenCalledWith(1, true);
  });

  it('busca e filtro de ativos', async () => {
    const wrapper = await montar();

    await wrapper.find('[data-testid="casos-busca"]').setValue('ramon');
    expect(wrapper.findAll('[data-testid="caso-linha"]')).toHaveLength(1);

    await wrapper.find('[data-testid="casos-busca"]').setValue('');
    await wrapper
      .find('[data-testid="casos-filtro-ativo"]')
      .setValue('inativos');
    const linhas = wrapper.findAll('[data-testid="caso-linha"]');
    expect(linhas).toHaveLength(1);
    expect(linhas[0].text()).toContain('B14');
  });

  it('abre o detalhe com resposta, ferramentas pedidas e motivo', async () => {
    const wrapper = await montar();

    await wrapper
      .findAll('[data-testid="caso-linha"] button')[0]
      .trigger('click');

    const detalhe = wrapper.find('[data-testid="caso-detalhe"]');
    expect(detalhe.text()).toContain('Disse o proibido: desconto');
    expect(detalhe.text()).toContain('Te dou um desconto!');
    expect(detalhe.text()).toContain('[TESTE] faria mover_etapa');
  });

  it('rodar todos mostra o custo, confirma e acompanha o progresso', async () => {
    vi.useFakeTimers();
    const rodando = {
      ...RODADA,
      id: 10,
      status: 'rodando',
      resultados: RODADA.resultados.slice(0, 1),
      comparacao: null,
    };
    IaCasosAPI.rodar.mockResolvedValue({
      data: { ...rodando, resultados: undefined },
    });
    const wrapper = await montar();
    IaCasosAPI.rodada.mockResolvedValue({ data: rodando });

    await wrapper.find('[data-testid="casos-rodar"]').trigger('click');
    const confirmar = wrapper.find('[data-testid="casos-confirmar"]');
    expect(confirmar.text()).toContain('US$ 0,15');
    expect(confirmar.text()).toContain('3');

    await wrapper
      .find('[data-testid="casos-confirmar-rodar"]')
      .trigger('click');
    await flushPromises();
    expect(IaCasosAPI.rodar).toHaveBeenCalledWith(1);
    expect(wrapper.find('[data-testid="casos-progresso"]').text()).toContain(
      '1 of 3'
    );

    IaCasosAPI.rodada.mockClear();
    vi.advanceTimersByTime(3000);
    await flushPromises();
    expect(IaCasosAPI.rodada).toHaveBeenCalledWith(1, 10);
    wrapper.unmount();
  });

  it('rede cai no meio da rodada: avisa que perdeu o contato e segue tentando (IA-18)', async () => {
    vi.useFakeTimers();
    const rodando = {
      ...RODADA,
      id: 10,
      status: 'rodando',
      resultados: RODADA.resultados.slice(0, 1),
      comparacao: null,
    };
    IaCasosAPI.rodar.mockResolvedValue({
      data: { ...rodando, resultados: undefined },
    });
    const wrapper = await montar();
    IaCasosAPI.rodada.mockResolvedValue({ data: rodando });
    await wrapper.find('[data-testid="casos-rodar"]').trigger('click');
    await wrapper
      .find('[data-testid="casos-confirmar-rodar"]')
      .trigger('click');
    await flushPromises();

    IaCasosAPI.rodada.mockRejectedValueOnce(new Error('rede'));
    vi.advanceTimersByTime(3000);
    await flushPromises();
    expect(wrapper.find('[data-testid="casos-sem-contato"]').exists()).toBe(
      true
    );

    IaCasosAPI.rodada.mockClear();
    vi.advanceTimersByTime(3000);
    await flushPromises();
    expect(IaCasosAPI.rodada).toHaveBeenCalledWith(1, 10);
    expect(wrapper.find('[data-testid="casos-sem-contato"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="casos-progresso"]').exists()).toBe(true);
    wrapper.unmount();
  });

  const RODANDO = {
    ...RODADA,
    id: 10,
    status: 'rodando',
    resultados: RODADA.resultados.slice(0, 1),
    comparacao: null,
  };
  // monta já acompanhando a rodada 10 (polling a cada 3 s)
  const montarRodando = async () => {
    vi.useFakeTimers();
    IaCasosAPI.rodadas.mockResolvedValue({
      data: { payload: [{ ...RODANDO, resultados: undefined }] },
    });
    IaCasosAPI.rodada.mockResolvedValue({ data: RODANDO });
    const wrapper = await montar();
    IaCasosAPI.rodada.mockClear();
    return wrapper;
  };
  const passar = async (ms = 3000) => {
    await vi.advanceTimersByTimeAsync(ms);
    await flushPromises();
  };
  const semContato = w => w.find('[data-testid="casos-sem-contato"]').exists();
  const perdida = w => w.find('[data-testid="casos-rodada-perdida"]');

  it('4xx no acompanhamento (rodada apagada): para e mostra o erro com Tentar de novo', async () => {
    const wrapper = await montarRodando();
    IaCasosAPI.rodada.mockRejectedValueOnce({ response: { status: 404 } });
    await passar();
    expect(IaCasosAPI.rodada).toHaveBeenCalledTimes(1);
    expect(semContato(wrapper)).toBe(false);
    expect(perdida(wrapper).exists()).toBe(true);
    await passar(9000);
    expect(IaCasosAPI.rodada).toHaveBeenCalledTimes(1);

    await perdida(wrapper)
      .find('[data-testid="aviso-falha-tentar"]')
      .trigger('click');
    await flushPromises();
    expect(IaCasosAPI.rodada).toHaveBeenCalledTimes(2);
    expect(perdida(wrapper).exists()).toBe(false);
    wrapper.unmount();
  });

  it('rede fora por ~1 min: para depois de 20 tentativas e mostra o aviso com Tentar de novo', async () => {
    const wrapper = await montarRodando();
    IaCasosAPI.rodada.mockRejectedValue(new Error('rede'));
    await passar(3000 * 25);
    expect(IaCasosAPI.rodada).toHaveBeenCalledTimes(20);
    expect(semContato(wrapper)).toBe(false);
    expect(perdida(wrapper).exists()).toBe(true);
    wrapper.unmount();
  });

  it('trocar de assistente limpa o aviso e descarta a resposta em voo do anterior', async () => {
    const wrapper = await montarRodando();
    IaCasosAPI.rodada.mockRejectedValueOnce(new Error('rede'));
    await passar();
    expect(semContato(wrapper)).toBe(true);

    let soltar;
    IaCasosAPI.rodada.mockReturnValueOnce(
      new Promise(r => {
        soltar = () => r({ data: RODANDO });
      })
    );
    vi.advanceTimersByTime(3000); // pedido do assistente 1 em voo
    IaCasosAPI.rodadas.mockResolvedValue({ data: { payload: [] } });
    rota.atual.params.assistantId = '2';
    await flushPromises();
    expect(semContato(wrapper)).toBe(false);
    soltar();
    await flushPromises();
    expect(wrapper.find('[data-testid="casos-progresso"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="casos-sem-rodada"]').exists()).toBe(
      true
    );
    wrapper.unmount();
  });

  it('abrir outra rodada no histórico descarta a volta do relógio que estava no ar', async () => {
    vi.useFakeTimers();
    IaCasosAPI.rodadas.mockResolvedValue({
      data: {
        payload: [
          { ...RODANDO, resultados: undefined },
          { ...RODADA, resultados: undefined },
        ],
      },
    });
    IaCasosAPI.rodada.mockResolvedValue({ data: RODANDO });
    const wrapper = await montar();

    let soltar;
    IaCasosAPI.rodada.mockReturnValueOnce(
      new Promise(r => {
        soltar = () => r({ data: RODANDO });
      })
    );
    vi.advanceTimersByTime(3000); // volta do relógio da rodada 10 em voo
    IaCasosAPI.rodada.mockResolvedValueOnce({ data: RODADA });
    await wrapper
      .findAll('[data-testid="casos-historico"] button')[1]
      .trigger('click');
    await flushPromises();
    soltar();
    await flushPromises();

    expect(wrapper.find('[data-testid="casos-progresso"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="casos-placar"]').text()).toBe('2/3');
    wrapper.unmount();
  });

  it('excluir um caso que falha avisa e mantém o formulário aberto (IA-18)', async () => {
    IaCasosAPI.remover.mockRejectedValue(new Error('rede'));
    const wrapper = await montar();
    await wrapper
      .findAll('[data-testid="caso-linha"] button')[0]
      .trigger('click');
    await wrapper.find('[data-testid="caso-editar"]').trigger('click');
    wrapper.findComponent(CasoForm).vm.$emit('remover');
    await flushPromises();
    expect(useAlert).toHaveBeenCalled();
    expect(wrapper.findComponent(CasoForm).exists()).toBe(true);
  });

  it('excluir um caso oferece Desfazer, que traz o caso de volta (IA-02)', async () => {
    IaCasosAPI.remover.mockResolvedValue({});
    IaCasosAPI.restaurar.mockResolvedValue({ data: CASOS[0] });
    oferecerDesfazer.mockReset();
    const wrapper = await montar();
    await wrapper
      .findAll('[data-testid="caso-linha"] button')[0]
      .trigger('click');
    await wrapper.find('[data-testid="caso-editar"]').trigger('click');
    const id = wrapper.vm.$.setupState.editando.id;
    wrapper.findComponent(CasoForm).vm.$emit('remover');
    await flushPromises();
    expect(wrapper.findComponent(CasoForm).exists()).toBe(false);
    expect(oferecerDesfazer).toHaveBeenCalledTimes(1);

    IaCasosAPI.casos.mockClear();
    await oferecerDesfazer.mock.calls[0][1]();
    expect(IaCasosAPI.restaurar).toHaveBeenCalledWith(1, id);
    expect(IaCasosAPI.casos).toHaveBeenCalled();
  });

  // IA-08: "Virar caso de teste" na Visão geral chega com o caso no estado da navegação.
  it('rascunho que virou caso abre o formulário já preenchido e salva como caso novo', async () => {
    const casoRascunho = {
      titulo: 'Rascunho da conversa #482',
      grupo: 'Rascunhos corrigidos',
      ativo: true,
      mensagens: [{ role: 'user', content: 'Quero saber do auxílio' }],
      criterios: { rubrica: 'Seguir o que a equipe enviou' },
      conversation_id: 900,
    };
    window.history.replaceState({ casoRascunho }, '');
    IaCasosAPI.criar.mockResolvedValue({ data: {} });
    const wrapper = await montar();

    const form = wrapper.findComponent(CasoForm);
    expect(form.exists()).toBe(true);
    expect(wrapper.find('[data-testid="caso-titulo"]').element.value).toBe(
      'Rascunho da conversa #482'
    );
    expect(window.history.state.casoRascunho).toBeUndefined();
    form.vm.$emit('salvar', { titulo: 'x' });
    await flushPromises();
    // LGPD: a conversa de origem vai junto (a eliminação do titular apaga o caso)
    expect(IaCasosAPI.criar).toHaveBeenCalledWith(1, {
      titulo: 'x',
      conversation_id: 900,
    });
    wrapper.unmount();
  });

  it('segunda rodada do mesmo assistente: avisa e não quebra', async () => {
    IaCasosAPI.rodar.mockRejectedValue({
      response: { data: { error: 'Já tem uma rodada em andamento.' } },
    });
    const wrapper = await montar();

    await wrapper.find('[data-testid="casos-rodar"]').trigger('click');
    await wrapper
      .find('[data-testid="casos-confirmar-rodar"]')
      .trigger('click');
    await flushPromises();

    expect(wrapper.find('[data-testid="casos-aviso"]').text()).toBe(
      'Já tem uma rodada em andamento.'
    );
  });

  it('sem rodada ainda: convida a rodar', async () => {
    IaCasosAPI.rodadas.mockResolvedValue({ data: { payload: [] } });
    const wrapper = await montar();

    expect(wrapper.find('[data-testid="casos-sem-rodada"]').exists()).toBe(
      true
    );
    expect(IaCasosAPI.rodada).not.toHaveBeenCalled();
  });
});
