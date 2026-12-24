import { mount, flushPromises } from '@vue/test-utils';
import AssistenteDaBancaAPI from 'dashboard/api/captain/assistenteDaBanca';
import AssistantPlayground from '../AssistantPlayground.vue';
import {
  SEM_TESE,
  conversaDe,
  escolherRoteiro,
  limparConversa,
  roteiroDe,
  testarPerfil,
} from '../testarConversas';

vi.mock('dashboard/api/captain/assistenteDaBanca', () => ({
  default: { playground: vi.fn() },
}));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));

const enviar = async (wrapper, texto) => {
  const campo = wrapper.find('input');
  await campo.setValue(texto);
  await campo.trigger('keydown', { key: 'Enter' });
};

describe('AssistantPlayground', () => {
  beforeEach(() => {
    limparConversa(1);
    limparConversa(2);
    AssistenteDaBancaAPI.playground.mockReset();
  });

  it('mostra as ferramentas usadas debaixo da resposta (I-PG2)', async () => {
    AssistenteDaBancaAPI.playground.mockResolvedValue({
      data: {
        response: 'Pronto',
        ferramentas: [
          {
            id: 'mover_etapa',
            title: 'Mover de etapa',
            nivel: 'sugestao',
            status: 'ok',
          },
          {
            id: 'checar_prescricao',
            title: 'Checar prescrição',
            nivel: 'consulta',
            status: 'erro',
          },
        ],
      },
    });
    const wrapper = mount(AssistantPlayground, { props: { assistantId: 1 } });
    await enviar(wrapper, 'prepare a reunião');
    await flushPromises();
    const chips = wrapper.findAll('[data-testid="testar-ferramenta"]');
    expect(chips.map(chip => chip.text())).toEqual([
      'Mover de etapa',
      'INTEL.TESTAR.FERRAMENTA_ERRO',
    ]);
  });

  it('trocar de assistente e voltar mantém a conversa (I-PG3)', async () => {
    AssistenteDaBancaAPI.playground.mockResolvedValue({
      data: { response: 'Oi' },
    });
    const wrapper = mount(AssistantPlayground, { props: { assistantId: 1 } });
    await enviar(wrapper, 'olá');
    await flushPromises();
    await wrapper.setProps({ assistantId: 2 });
    expect(conversaDe(2)).toHaveLength(0);
    await wrapper.setProps({ assistantId: 1 });
    expect(conversaDe(1)).toHaveLength(2);
  });

  it('resposta atrasada vai para a conversa de quem perguntou', async () => {
    let responder;
    AssistenteDaBancaAPI.playground.mockReturnValue(
      new Promise(resolve => {
        responder = resolve;
      })
    );
    const wrapper = mount(AssistantPlayground, { props: { assistantId: 1 } });
    await enviar(wrapper, 'olá');
    await wrapper.setProps({ assistantId: 2 });
    responder({ data: { response: 'Oi' } });
    await flushPromises();
    expect(conversaDe(1).map(m => m.sender)).toEqual(['user', 'assistant']);
    expect(conversaDe(2)).toHaveLength(0);
  });

  it('escrever e anexar mexem só no campo', async () => {
    const wrapper = mount(AssistantPlayground, { props: { assistantId: 1 } });
    wrapper.vm.escrever('Prepare a reunião deste caso.');
    wrapper.vm.anexar('caso 12 (Maria)');
    await flushPromises();
    expect(wrapper.find('input').element.value).toBe(
      'Prepare a reunião deste caso. caso 12 (Maria)'
    );
    expect(AssistenteDaBancaAPI.playground).not.toHaveBeenCalled();
  });

  it('roteiro em teste: manda a tese e o estado, guarda o que volta', async () => {
    AssistenteDaBancaAPI.playground.mockResolvedValue({
      data: {
        response: 'Você recebeu auxílio-doença?',
        roteiro: {
          thesis_id: 3,
          estado: { respostas: { tem_advogado: { valor: 'nao' } } },
          painel: { passos: [] },
        },
      },
    });
    const wrapper = mount(AssistantPlayground, { props: { assistantId: 1 } });
    escolherRoteiro(1, '3');
    await enviar(wrapper, 'não tenho advogado');
    await flushPromises();
    expect(AssistenteDaBancaAPI.playground).toHaveBeenCalledWith(
      expect.objectContaining({
        roteiro: { thesis_id: 3, estado: null },
      })
    );
    expect(roteiroDe(1).estado).toEqual({
      respostas: { tem_advogado: { valor: 'nao' } },
    });
    expect(roteiroDe(1).painel).toEqual({ passos: [] });
    escolherRoteiro(1, '');
  });

  it('roteiro em teste: resposta atrasada de outra tese não grava o estado', async () => {
    let responder;
    AssistenteDaBancaAPI.playground.mockReturnValue(
      new Promise(resolve => {
        responder = resolve;
      })
    );
    const wrapper = mount(AssistantPlayground, { props: { assistantId: 1 } });
    escolherRoteiro(1, '3');
    await enviar(wrapper, 'olá');
    escolherRoteiro(1, '4');
    responder({
      data: {
        response: 'Oi',
        roteiro: {
          thesis_id: 3,
          estado: { velho: true },
          painel: { velho: 1 },
        },
      },
    });
    await flushPromises();
    expect(roteiroDe(1).estado).not.toEqual({ velho: true });
    expect(roteiroDe(1).painel).not.toEqual({ velho: 1 });
    expect(roteiroDe(1).thesisId).toBe(4);
    escolherRoteiro(1, '');
  });

  it('roteiro em teste: resposta atrasada de antes do Limpar não regrava o estado', async () => {
    let responder;
    AssistenteDaBancaAPI.playground.mockReturnValue(
      new Promise(resolve => {
        responder = resolve;
      })
    );
    const wrapper = mount(AssistantPlayground, { props: { assistantId: 1 } });
    escolherRoteiro(1, SEM_TESE);
    await enviar(wrapper, 'sofri um acidente');
    limparConversa(1);
    responder({
      data: {
        response: 'Oi',
        roteiro: { thesis_id: 9, estado: { velho: true }, painel: {} },
      },
    });
    await flushPromises();
    expect(roteiroDe(1)).toMatchObject({
      selecao: SEM_TESE,
      thesisId: null,
      estado: null,
      painel: null,
    });
    expect(conversaDe(1)).toHaveLength(0);
    escolherRoteiro(1, '');
  });

  it('lead sem tese: manda thesis_id nulo e guarda a tese que o assunto escolheu', async () => {
    AssistenteDaBancaAPI.playground.mockResolvedValue({
      data: {
        response: 'Entendi!',
        roteiro: {
          thesis_id: 9,
          estado: { tese_id: 9 },
          painel: { passos: [] },
        },
      },
    });
    const wrapper = mount(AssistantPlayground, { props: { assistantId: 1 } });
    escolherRoteiro(1, SEM_TESE);
    await enviar(wrapper, 'sofri um acidente de trabalho');
    await flushPromises();
    expect(AssistenteDaBancaAPI.playground).toHaveBeenCalledWith(
      expect.objectContaining({
        roteiro: { thesis_id: null, estado: null },
      })
    );
    expect(roteiroDe(1)).toMatchObject({ selecao: SEM_TESE, thesisId: 9 });
    escolherRoteiro(1, '');
  });

  it('Testar este perfil: manda o cfg da tela e mostra a decisão e as Tools bloqueadas debaixo da resposta', async () => {
    AssistenteDaBancaAPI.playground.mockResolvedValue({
      data: {
        response: 'Fica R$ 3.000',
        decisao: { valor: 'rascunho', motivo: 'acao:citar_honorario' },
        bloqueadas: ['preparar_contrato_zapsign'],
      },
    });
    const wrapper = mount(AssistantPlayground, { props: { assistantId: 1 } });
    testarPerfil(1, { base: 'acelerada' }, 3);
    await enviar(wrapper, 'quanto custa?');
    await flushPromises();
    expect(AssistenteDaBancaAPI.playground).toHaveBeenCalledWith(
      expect.objectContaining({
        roteiro: { thesis_id: 3, estado: null, perfil: { base: 'acelerada' } },
      })
    );
    expect(wrapper.find('[data-testid="testar-decisao"]').text()).toContain(
      'INTEL.TESTAR.PERFIL.RASCUNHO'
    );
    expect(wrapper.find('[data-testid="testar-bloqueadas"]').text()).toBe(
      'INTEL.TESTAR.PERFIL.BLOQUEADAS'
    );
    escolherRoteiro(1, '');
  });
});
