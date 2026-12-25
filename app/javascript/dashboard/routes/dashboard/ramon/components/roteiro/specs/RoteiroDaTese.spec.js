import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import RoteiroPassosAPI from 'dashboard/api/roteiroPassos';
import RoteiroDaTese from '../RoteiroDaTese.vue';

vi.mock('dashboard/api/roteiroPassos', () => ({
  default: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    reorder: vi.fn(),
  },
}));
const alertSpy = vi.fn();
vi.mock('dashboard/composables', () => ({
  useAlert: (...a) => alertSpy(...a),
}));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (k, v) => (v?.passo || v?.n ? `${k} ${v.passo ?? v.n}` : k),
    te: () => true,
  }),
}));

const passo = (id, thesisId, position, chave, extra = {}) => ({
  id,
  thesis_id: thesisId,
  position,
  chave,
  titulo: chave.toUpperCase(),
  orientacao: '',
  tipo_resposta: 'sim_nao',
  opcoes: [],
  calculadora: null,
  calculadora_campos: {},
  saidas: [],
  insiste: [],
  ...extra,
});
const PASSOS = [
  passo(1, null, 0, 'assunto', { tipo_resposta: 'texto' }),
  passo(2, null, 1, 'tem_advogado', {
    orientacao: 'Pergunte: "Algum advogado já cuida disso?" Se já disse, pule.',
    saidas: [
      { id: 'sim', quando: 'sim', acao: 'desqualificar', mensagem: 'Entendi.' },
      { id: 'nao', quando: 'nao', acao: 'seguir' },
    ],
  }),
  passo(3, 5, 0, 'evento', {
    orientacao: 'Pergunte o que aconteceu. Não sugira.',
    tipo_resposta: 'escolha',
    opcoes: ['Acidente', 'Doença', 'Outro'],
    saidas: [
      { id: 'a', quando: 'acidente', acao: 'ir_para', alvo: 'sequela' },
      { id: 'd', quando: 'Doença', acao: 'humano' },
    ],
  }),
  passo(4, 5, 1, 'funcao', { tipo_resposta: 'texto' }),
  passo(6, 5, 2, 'sequela', {
    tipo_resposta: 'texto',
    insiste: ['r'],
    saidas: [
      { id: 'l', quando: 'ficou limitação', acao: 'seguir' },
      { id: 'r', quando: 'nada mudou', acao: 'desqualificar' },
    ],
  }),
  passo(7, 5, 3, 'ja_pediu_inss'),
  passo(9, 9, 0, 'outra'),
];
const store = createStore({
  modules: {
    leadConfig: {
      namespaced: true,
      getters: {
        getStages: () => [
          { id: 1, name: 'Qualificação', is_won: false, is_lost: false },
        ],
        getLostReasons: () => [{ id: 1, name: 'Sem viabilidade' }],
      },
    },
  },
});

const id = nome => `[data-testid="${nome}"]`;
const montar = (props = {}) =>
  mount(RoteiroDaTese, {
    props: { thesisId: 5, passos: PASSOS, calculadoras: {}, ...props },
    global: { plugins: [store], mocks: { $t: k => k } },
  });
const perguntaDe = (w, titulo) =>
  w.findAll(id('pergunta')).find(p => p.text().includes(titulo));
const responder = (w, texto) =>
  w
    .findAll(id('previa-resposta'))
    .find(r => r.text().includes(texto))
    .trigger('click');

describe('RoteiroDaTese', () => {
  beforeEach(() => vi.clearAllMocks());

  it('separa as perguntas em fases, na ordem da IA, sem as de outra tese', () => {
    const w = montar();
    const daFase = fase =>
      w
        .find(id(`fase-${fase}`))
        .findAll(id('pergunta'))
        .map(p => p.text().match(/^[A-Z_]+/)[0]);
    expect(daFase('comeco')).toEqual(['ASSUNTORAMON', 'TEM_ADVOGADORAMON']);
    expect(daFase('historia')).toEqual([
      'EVENTORAMON',
      'FUNCAO',
      'SEQUELARAMON',
    ]);
    expect(daFase('inss')).toEqual(['JA_PEDIU_INSS']);
  });

  it('marca o que cada pergunta pode causar; quem pede exemplo não aparece como "encerra"', () => {
    const w = montar();
    expect(perguntaDe(w, 'TEM_ADVOGADO').text()).toContain('MARCA.ENCERRA');
    expect(perguntaDe(w, 'EVENTO').text()).toContain('MARCA.EQUIPE');
    expect(perguntaDe(w, 'EVENTO').text()).toContain('MARCA.MAIS');
    const sequela = perguntaDe(w, 'SEQUELA').text();
    expect(sequela).toContain('MARCA.INSISTE');
    expect(sequela).not.toContain('MARCA.ENCERRA');
  });

  it('a prévia mostra a frase pronta, a resposta e o fim do caso', async () => {
    const w = montar();
    expect(w.find(id('previa-frase')).text()).toBe(
      'Algum advogado já cuida disso?'
    );
    await responder(w, 'SIM');
    expect(w.find(id('previa-mensagem')).text()).toContain('Entendi.');
    expect(w.find(id('previa-efeito')).text()).toContain('EFEITO.ENCERRA');
    expect(w.find(id('previa-proxima')).exists()).toBe(false);
    await w.find(id('previa-outra')).trigger('click');
    await responder(w, 'NAO');
    await w.find(id('previa-proxima')).trigger('click');
    expect(perguntaDe(w, 'EVENTO').attributes('aria-pressed')).toBe('true');
  });

  it('sem frase pronta, diz que a IA escreve; a resposta que pula leva ao passo certo', async () => {
    const w = montar();
    await perguntaDe(w, 'EVENTO').trigger('click');
    expect(w.find(id('previa-frase')).exists()).toBe(false);
    expect(w.find(id('previa-resumo')).text()).toContain('o que aconteceu');
    await responder(w, 'Acidente');
    expect(w.find(id('previa-efeito')).text()).toContain('SEQUELA');
    await w.find(id('previa-outra')).trigger('click');
    // nenhuma saída casa com "Outro": o motor passa para a equipe
    await responder(w, 'Outro');
    expect(w.find(id('previa-efeito')).text()).toContain('EFEITO.EQUIPE');
  });

  it('seguir na última pergunta qualifica o caso', async () => {
    const w = montar();
    await perguntaDe(w, 'JA_PEDIU').trigger('click');
    await responder(w, 'SIM');
    expect(w.find(id('previa-efeito')).text()).toContain('EFEITO.QUALIFICA');
  });

  it('a porcentagem de quem para só aparece quando o servidor manda', () => {
    expect(montar().find(id('param-aqui')).exists()).toBe(false);
    const w = montar({ paradas: { funcao: 12, sequela: 3 } });
    expect(w.findAll(id('param-aqui')).map(p => p.text())).toEqual([
      'RAMON.TESES.PARAM_AQUI 12',
      'RAMON.TESES.PARAM_AQUI 3',
    ]);
  });

  it('pergunta nova: a chave sai do título e vai com o thesis_id', async () => {
    RoteiroPassosAPI.create.mockResolvedValue({ data: { id: 20 } });
    const w = montar();
    await w.find(id('roteiro-novo')).trigger('click');
    const titulo = w.find(id('roteiro-titulo'));
    await titulo.setValue('Qual a renda da casa?');
    await titulo.trigger('blur');
    await w.find(id('roteiro-salvar')).trigger('click');
    await flushPromises();
    expect(RoteiroPassosAPI.create).toHaveBeenCalledWith(
      expect.objectContaining({
        titulo: 'Qual a renda da casa?',
        chave: 'qual_a_renda_da_casa',
        thesis_id: 5,
      })
    );
    expect(w.emitted('mudou')).toHaveLength(1);
  });

  it('pergunta nova para todas as teses vai sem thesis_id', async () => {
    RoteiroPassosAPI.create.mockResolvedValue({ data: { id: 21 } });
    const w = montar();
    await w.find(id('roteiro-novo')).trigger('click');
    await w.find(id('pergunta-comum')).setValue(true);
    const titulo = w.find(id('roteiro-titulo'));
    await titulo.setValue('Cidade');
    await titulo.trigger('blur');
    await w.find(id('roteiro-salvar')).trigger('click');
    await flushPromises();
    expect(RoteiroPassosAPI.create).toHaveBeenCalledWith(
      expect.objectContaining({ chave: 'cidade', thesis_id: null })
    );
  });

  it('dois cliques rápidos em descer mandam uma ordem só', async () => {
    RoteiroPassosAPI.reorder.mockResolvedValue({});
    const w = montar();
    await perguntaDe(w, 'EVENTO').trigger('click');
    w.find(id('pergunta-descer')).trigger('click');
    w.find(id('pergunta-descer')).trigger('click');
    await flushPromises();
    expect(RoteiroPassosAPI.reorder).toHaveBeenCalledTimes(1);
  });

  it('editar: chave travada, "vai para" sem o próprio passo, e só o que a ação usa', async () => {
    RoteiroPassosAPI.update.mockResolvedValue({ data: {} });
    const w = montar();
    await perguntaDe(w, 'FUNCAO').trigger('click');
    await w.find(id('pergunta-editar')).trigger('click');
    expect(w.find(id('pergunta-comum-aviso')).exists()).toBe(false);
    expect(w.find(id('roteiro-chave')).attributes()).toHaveProperty('disabled');
    await w.find(id('roteiro-nova-saida')).trigger('click');
    await w.find(id('roteiro-saida-acao')).setValue('ir_para');
    expect(
      w.findAll(`${id('roteiro-saida-alvo')} option`).map(o => o.element.value)
    ).toEqual([
      '',
      'assunto',
      'tem_advogado',
      'evento',
      'sequela',
      'ja_pediu_inss',
    ]);
    await w.find(id('roteiro-saida-quando')).setValue('sim');
    await w.find(id('roteiro-saida-acao')).setValue('desqualificar');
    await w.find(id('roteiro-saida-motivo')).setValue('tem advogado');
    await w.find(id('roteiro-salvar')).trigger('click');
    await flushPromises();
    expect(RoteiroPassosAPI.update).toHaveBeenCalledWith(
      4,
      expect.objectContaining({
        saidas: [
          {
            id: 's1',
            quando: 'sim',
            acao: 'desqualificar',
            motivo: 'tem advogado',
          },
        ],
      })
    );
  });

  it('editar uma pergunta comum avisa que vale para todas as teses', async () => {
    const w = montar();
    await perguntaDe(w, 'TEM_ADVOGADO').trigger('click');
    await w.find(id('pergunta-editar')).trigger('click');
    expect(w.find(id('pergunta-comum-aviso')).exists()).toBe(true);
    expect(
      w.findAll(`${id('roteiro-saida-alvo')} option`).map(o => o.element.value)
    ).not.toContain('evento');
  });

  it('descer manda a ordem do escopo', async () => {
    RoteiroPassosAPI.reorder.mockResolvedValue({});
    const w = montar();
    await perguntaDe(w, 'EVENTO').trigger('click');
    expect(w.find(id('pergunta-subir')).attributes()).toHaveProperty(
      'disabled'
    );
    await w.find(id('pergunta-descer')).trigger('click');
    await flushPromises();
    expect(RoteiroPassosAPI.reorder).toHaveBeenCalledWith([4, 3, 6, 7]);
  });

  it('remoção recusada mostra o motivo do servidor', async () => {
    RoteiroPassosAPI.delete.mockRejectedValue({
      response: { data: { error: 'Não dá para remover: EVENTO aponta' } },
    });
    const w = montar();
    await perguntaDe(w, 'SEQUELA').trigger('click');
    await w.find(id('pergunta-editar')).trigger('click');
    await w.find(id('pergunta-remover')).trigger('click');
    await w.find('[data-testid="confirm-modal-confirm"]').trigger('click');
    await flushPromises();
    expect(RoteiroPassosAPI.delete).toHaveBeenCalledWith(6);
    expect(alertSpy).toHaveBeenCalledWith('Não dá para remover: EVENTO aponta');
  });
});
