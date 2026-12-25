import {
  destinosDe,
  limparSaida,
  listaParaTexto,
  novaSaida,
  marcasDo,
  passosDe,
  payloadDoPasso,
  perguntaDo,
  respostasDo,
  resultadoDa,
  slugChave,
  sugestoesQuando,
  textoParaLista,
} from '../roteiro';

const TODOS = [
  { id: 1, thesis_id: null, position: 1, chave: 'nome' },
  { id: 2, thesis_id: null, position: 0, chave: 'tem_advogado' },
  { id: 3, thesis_id: 7, position: 0, chave: 'renda' },
  { id: 4, thesis_id: 8, position: 0, chave: 'outra' },
];

describe('helpers do roteiro da IA', () => {
  it('slugChave tira acento e vira a-z, 0-9 e _', () => {
    expect(slugChave('Recebeu auxílio-doença?')).toBe('recebeu_auxilio_doenca');
    expect(slugChave('  Já tem advogado  ')).toBe('ja_tem_advogado');
  });

  it('lista e texto separados por vírgula', () => {
    expect(textoParaLista(' a, b ,, c ')).toEqual(['a', 'b', 'c']);
    expect(listaParaTexto(['a', 'b'])).toBe('a, b');
    expect(listaParaTexto(null)).toBe('');
  });

  it('passos do escopo na ordem; destinos = comuns (+ os da tese)', () => {
    expect(passosDe(TODOS, null).map(p => p.chave)).toEqual([
      'tem_advogado',
      'nome',
    ]);
    expect(destinosDe(TODOS, 7).map(p => p.chave)).toEqual([
      'tem_advogado',
      'nome',
      'renda',
    ]);
    expect(destinosDe(TODOS, null).map(p => p.chave)).toEqual([
      'tem_advogado',
      'nome',
    ]);
  });

  it('sugestões do "quando": calculadora manda; senão o tipo', () => {
    const calcs = {
      meses_ate_65: {
        campos: ['nascimento'],
        resultados: ['ja_tem_65', 'menos_de_65', 'depende'],
      },
    };
    expect(sugestoesQuando({ tipo_resposta: 'sim_nao' }, calcs)).toEqual([
      'sim',
      'nao',
      '*',
    ]);
    expect(
      sugestoesQuando({ tipo_resposta: 'escolha', opcoes: ['A', 'B'] }, calcs)
    ).toEqual(['A', 'B', '*']);
    expect(
      sugestoesQuando(
        { tipo_resposta: 'data', calculadora: 'meses_ate_65' },
        calcs
      )
    ).toEqual(['ja_tem_65', 'menos_de_65', 'depende', '*']);
    expect(sugestoesQuando({ tipo_resposta: 'texto' }, calcs)).toEqual(['*']);
  });

  it('novaSaida pega o próximo id livre', () => {
    expect(novaSaida([])).toEqual({ id: 's1', quando: '', acao: 'seguir' });
    expect(novaSaida([{ id: 's2' }]).id).toBe('s3');
  });

  it('limparSaida deixa só o que a ação usa', () => {
    const cheia = {
      id: 's1',
      quando: ' sim ',
      acao: 'seguir',
      alvo: 'x',
      motivo: 'm',
      motivo_perda: 'Outro',
      mensagem: ' ',
      efeitos: { etiqueta: '', etapa: 'Qualificação' },
    };
    expect(limparSaida(cheia)).toEqual({
      id: 's1',
      quando: 'sim',
      acao: 'seguir',
      efeitos: { etapa: 'Qualificação' },
    });
    expect(limparSaida({ ...cheia, acao: 'desqualificar' })).toEqual({
      id: 's1',
      quando: 'sim',
      acao: 'desqualificar',
      motivo: 'm',
      motivo_perda: 'Outro',
      efeitos: { etapa: 'Qualificação' },
    });
    expect(
      limparSaida({ id: 's2', quando: '*', acao: 'ir_para', alvo: 'renda' })
    ).toEqual({
      id: 's2',
      quando: '*',
      acao: 'ir_para',
      alvo: 'renda',
    });
  });

  it('payload: opções só em escolha, campos só com calculadora', () => {
    const base = {
      titulo: ' Renda ',
      chave: 'renda',
      orientacao: '',
      tipo_resposta: 'numero',
      opcoesTexto: 'a, b',
      calculadora: '',
      calculadora_campos: { x: 'y' },
      saidas: [],
    };
    expect(payloadDoPasso(base, [])).toEqual({
      titulo: 'Renda',
      chave: 'renda',
      orientacao: '',
      sem_perguntar: false,
      tipo_resposta: 'numero',
      opcoes: [],
      calculadora: '',
      calculadora_campos: {},
      saidas: [],
    });
    expect(
      payloadDoPasso(
        {
          ...base,
          tipo_resposta: 'escolha',
          calculadora: 'renda_per_capita',
          calculadora_campos: { renda_total: 'renda', moradores: '' },
        },
        ['renda_total', 'moradores']
      )
    ).toEqual(
      expect.objectContaining({
        opcoes: ['a', 'b'],
        calculadora_campos: { renda_total: 'renda' },
      })
    );
    // trocar de calculadora: o campo da anterior não vai junto
    expect(
      payloadDoPasso(
        {
          ...base,
          calculadora: 'prazo_inss',
          calculadora_campos: { renda_total: 'renda', data: 'nome' },
        },
        ['data']
      ).calculadora_campos
    ).toEqual({ data: 'nome' });
  });
});

// A prévia não pode prometer o que o motor não faz (Ramon::Roteiro e Ramon::Roteiro::Registro).
describe('prévia do roteiro', () => {
  const p = (id, thesisId, position, chave, extra = {}) => ({
    id,
    thesis_id: thesisId,
    position,
    chave,
    titulo: chave,
    tipo_resposta: 'sim_nao',
    saidas: [],
    ...extra,
  });
  const lista = [
    p(1, null, 0, 'assunto', { tipo_resposta: 'texto' }),
    p(2, null, 1, 'tem_advogado'),
    p(3, 7, 0, 'evento'),
    p(4, 7, 1, 'sequela'),
    p(5, 7, 2, 'inss'),
  ];
  const resultado = (chave, saida, extra = {}, tese = 7) => {
    const passo = { ...lista.find(x => x.chave === chave), ...extra };
    const { efeito, seguinte } = resultadoDa(saida, passo, lista, tese);
    return [efeito, seguinte?.chave];
  };

  it('segue para o passo seguinte; depois de "assunto" ainda vêm os comuns', () => {
    expect(resultado('assunto', { acao: 'seguir' })).toEqual([
      'SEGUE',
      'tem_advogado',
    ]);
    expect(resultado('tem_advogado', { acao: 'seguir' })).toEqual([
      'SEGUE',
      'evento',
    ]);
  });

  it('"vai para" só anda para a frente; destino que sumiu vai para a equipe', () => {
    const ir = alvo => ({ acao: 'ir_para', alvo });
    expect(resultado('evento', ir('inss'))).toEqual(['VAI_PARA', 'inss']);
    expect(resultado('sequela', ir('evento'))).toEqual(['SEGUE', 'inss']);
    expect(resultado('evento', ir('sumiu'))).toEqual(['EQUIPE', undefined]);
    expect(resultado('evento', ir('assunto'))).toEqual(['EQUIPE', undefined]);
  });

  it('o fim do roteiro qualifica; tese sem perguntas próprias volta para a triagem', () => {
    expect(resultado('inss', { acao: 'seguir' })[0]).toBe('QUALIFICA');
    expect(resultado('evento', { acao: 'concluir' })[0]).toBe('QUALIFICA');
    expect(resultado('tem_advogado', { acao: 'seguir' }, {}, 99)[0]).toBe(
      'TRIAGEM'
    );
  });

  it('texto livre pergunta de novo antes da equipe; encerrar pode pedir um exemplo', () => {
    const humano = { id: 'h', acao: 'humano' };
    expect(resultado('sequela', humano, { tipo_resposta: 'texto' })[0]).toBe(
      'REPETE'
    );
    expect(
      resultado('sequela', humano, {
        tipo_resposta: 'texto',
        sem_perguntar: true,
      })[0]
    ).toBe('EQUIPE');
    expect(resultado('sequela', humano)[0]).toBe('EQUIPE');
    const fim = { id: 'r', acao: 'desqualificar' };
    expect(resultado('sequela', fim)[0]).toBe('ENCERRA');
    expect(resultado('sequela', fim, { insiste: ['r'] })[0]).toBe('INSISTE');
  });

  it('respostas: faixa casa como número, e o que sobra na conta vai para a equipe', () => {
    const saidas = [{ id: 'a', quando: '< 3', acao: 'seguir' }];
    const acoes = passo => respostasDo(passo).map(r => [r.valor, r.saida.acao]);
    expect(
      acoes({ tipo_resposta: 'escolha', opcoes: ['2', '5'], saidas })
    ).toEqual([
      ['2', 'seguir'],
      ['5', 'humano'],
    ]);
    expect(acoes({ tipo_resposta: 'numero', saidas })).toEqual([
      ['< 3', 'seguir'],
      ['*', 'humano'],
    ]);
  });

  it('pergunta: só a frase pronta vira fala; exemplo e lacuna, não', () => {
    const de = (orientacao, extra) =>
      perguntaDo({ titulo: 'T', orientacao, ...extra });
    expect(de('Pergunte: "Você já é aposentado?"')).toEqual({
      tipo: 'frase',
      texto: 'Você já é aposentado?',
    });
    expect(de('Some e confirme: "Então são 3 pessoas, certo?"').tipo).toBe(
      'resumo'
    );
    expect(de('Pergunte: "Quantas pessoas, contando [a pessoa]?"').tipo).toBe(
      'resumo'
    );
    expect(
      de('Ex.: "quero me aposentar, pode?"', { chave: 'assunto' }).tipo
    ).toBe('resumo');
    expect(
      de(
        "Pergunte numa mensagem só, junto com o passo 'Já pediu': se já pediu no INSS."
      )
    ).toEqual({ tipo: 'resumo', texto: 'se já pediu no INSS' });
    expect(de('Já sai da história: registre sem perguntar.').tipo).toBe(
      'falta'
    );
    expect(de('x', { sem_perguntar: true }).tipo).toBe('deduz');
  });

  it('marca "insiste" no lugar de "encerra"', () => {
    const passo = { saidas: [{ id: 'r', acao: 'desqualificar' }] };
    expect(marcasDo(passo).map(m => m.nome)).toEqual(['ENCERRA']);
    expect(marcasDo({ ...passo, insiste: ['r'] }).map(m => m.nome)).toEqual([
      'INSISTE',
    ]);
  });
});
