import {
  formatarValor,
  fraseDoRegistro,
  linhaCsv,
  mudancasDaIa,
  mudancasDoRegistro,
  paraCsv,
  quandoSp,
  quemFez,
  rotaDoAlvo,
  rotuloCampo,
  TOM_DO_TIPO,
} from '../registroAcoes';

// t de teste: devolve a chave com os parâmetros em ordem (sem i18n real).
const t = (key, params) =>
  params && Object.keys(params).length
    ? `${key} ${Object.values(params).join(' | ')}`
    : key;
const F = 'RAMON.REGISTRO.FRASE';

const lead = (mudancas, extra = {}) => ({
  modelo: 'Lead',
  tipo: 'lead',
  acao: 'update',
  mudancas,
  alvo: { lead_id: 7, contato_id: 3, nome: 'Maria' },
  ...extra,
});

describe('fraseDoRegistro', () => {
  it.each([
    [
      lead({ lead_stage_id: ['Qualificação', 'Negociação'] }),
      `${F}.LEAD_ETAPA Qualificação | Negociação`,
    ],
    [lead({ sdr_id: [null, 'Bruno'] }), `${F}.LEAD_SDR — | Bruno`],
    [lead({ value: ['1500.0', '2500.0'] }), `${F}.LEAD_VALOR`],
    [
      lead({ won_at: ['2026-10-01T12:00:00Z', null] }),
      `${F}.LEAD_DESFEZ_GANHO`,
    ],
    [lead({}, { acao: 'destroy' }), `${F}.LEAD_EXCLUIU`],
  ])('lead: %#', (registro, esperado) => {
    expect(fraseDoRegistro(registro, t)).toContain(esperado);
  });

  it('etapa ganha a frase mesmo quando o won_at muda junto', () => {
    const r = lead({
      lead_stage_id: ['Proposta', 'Fechado'],
      won_at: [null, '2026-10-06T12:00:00Z'],
    });
    expect(fraseDoRegistro(r, t)).toBe(`${F}.LEAD_ETAPA Proposta | Fechado`);
  });

  // smoke 10/12: etapa apagada não tem mais nome; o servidor manda "#id", que não diz nada
  it('etapa apagada: "etapa removida" no lugar do #id, na frase e no antes → depois', () => {
    const r = lead({ lead_stage_id: ['#3', 'Proposta'] });
    expect(fraseDoRegistro(r, t)).toBe(
      `${F}.LEAD_ETAPA RAMON.REGISTRO.ETAPA_REMOVIDA | Proposta`
    );
    expect(mudancasDoRegistro(r, t)[0].antes).toBe(
      'RAMON.REGISTRO.ETAPA_REMOVIDA'
    );
  });

  it('contato: anonimização, em massa, mesclagem e edição', () => {
    const contato = (extra, mudancas = {}) => ({
      modelo: 'Contact',
      acao: 'update',
      mudancas,
      ...extra,
    });
    expect(fraseDoRegistro(contato({ comentario: 'anonimizado' }), t)).toBe(
      `${F}.CONTATO_ANONIMIZOU`
    );
    expect(
      fraseDoRegistro(contato({ comentario: 'anonimizado_em_massa' }), t)
    ).toBe(`${F}.CONTATO_ANONIMIZOU_MASSA`);
    expect(
      fraseDoRegistro(contato({ comentario: 'mesclado:9', acao: 'destroy' }), t)
    ).toBe(`${F}.CONTATO_MESCLOU`);
    expect(fraseDoRegistro(contato({}, { blocked: [false, true] }), t)).toBe(
      `${F}.CONTATO_BLOQUEOU`
    );
    expect(
      fraseDoRegistro(
        contato({}, { phone_number: ['1', '2'], email: ['a', 'b'] }),
        t
      )
    ).toBe(
      `${F}.CONTATO_EDITOU RAMON.REGISTRO.CAMPO.PHONE_NUMBER, RAMON.REGISTRO.CAMPO.EMAIL`
    );
  });

  it('conversa: atribuiu, transferiu e tirou', () => {
    const conversa = assignee => ({
      modelo: 'Conversation',
      acao: 'update',
      mudancas: { assignee_id: assignee },
      alvo: { conversa: 42 },
    });
    expect(fraseDoRegistro(conversa([null, 'Ana']), t)).toBe(
      `${F}.CONVERSA_ATRIBUIU 42 | — | Ana`
    );
    expect(fraseDoRegistro(conversa(['Ana', 'Bruno']), t)).toBe(
      `${F}.CONVERSA_TRANSFERIU 42 | Ana | Bruno`
    );
    expect(fraseDoRegistro(conversa(['Ana', null]), t)).toBe(
      `${F}.CONVERSA_DESATRIBUIU 42 | Ana | —`
    );
  });

  it('conversa: quem viu o CPF inteiro (sem mudanças, não é troca de time)', () => {
    const r = {
      modelo: 'Conversation',
      acao: 'ver_cpf',
      comentario: 'advbox_cliente:9',
      mudancas: {},
      alvo: { conversa: 42 },
    };
    expect(fraseDoRegistro(r, t)).toBe(`${F}.CONVERSA_VIU_CPF 42`);
  });

  it('dinheiro e acesso falam da pessoa do registro', () => {
    const alvo = { nome: 'Bruno' };
    expect(
      fraseDoRegistro(
        {
          modelo: 'ExtratoFechado',
          acao: 'create',
          alvo,
          mudancas: {
            papel: [null, 'sdr'],
            competencia: [null, '2026-09-01'],
          },
        },
        t
      )
    ).toBe(`${F}.EXTRATO_FECHOU Bruno | RAMON.EXTRATO.PAPEL.sdr | 09/2026`);
    expect(
      fraseDoRegistro(
        {
          modelo: 'MetaComercial',
          acao: 'update',
          alvo,
          mudancas: { meta: [20, 25] },
        },
        t
      )
    ).toBe(`${F}.META_MUDOU Bruno | 20 | 25`);
    expect(
      fraseDoRegistro(
        {
          modelo: 'AccountUser',
          acao: 'update',
          alvo,
          mudancas: { role: [0, 1] },
        },
        t
      )
    ).toBe(
      `${F}.ACESSO_PAPEL Bruno | RAMON.REGISTRO.PAPEL_CONTA.AGENTE | RAMON.REGISTRO.PAPEL_CONTA.ADMIN`
    );
  });

  // IA-02 e IA-06: o que muda a IA fora do Perfil também conta no Histórico da IA
  it('IA: skill apagada e restaurada, diretriz/limite que saiu ou voltou e quem atende na etapa', () => {
    const ia = (modelo, acao, mudancas, nome) => ({
      modelo,
      tipo: 'ia',
      acao,
      mudancas,
      alvo: { nome },
    });
    expect(
      fraseDoRegistro(ia('Captain::Scenario', 'destroy', {}, 'Vou pensar'), t)
    ).toBe(`${F}.IA_SKILL_APAGOU Vou pensar`);
    expect(
      fraseDoRegistro(ia('Captain::Scenario', 'restaurar', {}, 'Vou pensar'), t)
    ).toBe(`${F}.IA_SKILL_VOLTOU Vou pensar`);

    const guias = (de, para) =>
      ia(
        'Captain::Assistant',
        'update',
        { response_guidelines: [de, para] },
        'Recepção'
      );
    expect(fraseDoRegistro(guias(['A', 'B'], ['A']), t)).toBe(
      `${F}.IA_DIRETRIZ_APAGOU B | Recepção`
    );
    expect(fraseDoRegistro(guias(['A'], ['A', 'B']), t)).toBe(
      `${F}.IA_DIRETRIZ_ENTROU B | Recepção`
    );
    expect(
      fraseDoRegistro(
        ia(
          'Captain::Assistant',
          'update',
          { guardrails: [['X'], ['Y']] },
          'Recepção'
        ),
        t
      )
    ).toBe(`${F}.IA_LIMITES_MUDOU Recepção`);
    expect(mudancasDoRegistro(guias(['A', 'B'], ['A']), t)).toEqual([]);

    const etapa = ia(
      'LeadStage',
      'update',
      { captain_assistant_id: ['Documentos', null] },
      'Ganho'
    );
    expect(fraseDoRegistro(etapa, t)).toBe(
      `${F}.IA_ETAPA_ASSISTENTE Ganho | Documentos | RAMON.COMO_IA.ASSISTENTE_ETAPA.DA_CAIXA`
    );
    expect(mudancasDoRegistro(etapa, t)).toEqual([]);
  });

  it('modelo desconhecido cai na frase genérica', () => {
    expect(
      fraseDoRegistro({ modelo: 'ProgramaMetas', acao: 'update' }, t)
    ).toBe(`${F}.EDITOU`);
  });
});

describe('formatação', () => {
  it('formata dinheiro, mês, nulo e valor anonimizado', () => {
    expect(formatarValor('value', '1500.0', t)).toMatch(/R\$\s1\.500,00/);
    expect(formatarValor('competencia', '2026-09-01', t)).toBe('09/2026');
    expect(formatarValor('data_nascimento', '1980-02-03', t)).toBe(
      '03/02/1980'
    );
    expect(formatarValor('name', null, t)).toBe('—');
    expect(formatarValor('cpf', '[anonimizado]', t)).toBe(
      'RAMON.REGISTRO.ANONIMIZADO'
    );
  });

  it('quando sai no horário de Brasília', () => {
    expect(quandoSp('2026-10-06T17:32:00Z')).toBe('06/10/2026 14:32');
  });

  it('antes → depois só na edição, com número em mono', () => {
    const r = lead({
      value: ['1500.0', '2500.0'],
      lost_reason: [null, 'Sem qualidade'],
    });
    const [valor, motivo] = mudancasDoRegistro(r, t);
    expect(valor).toMatchObject({ campo: 'value', mono: true });
    expect(motivo).toMatchObject({
      antes: '—',
      depois: 'Sem qualidade',
      mono: false,
    });
    expect(mudancasDoRegistro({ ...r, acao: 'destroy' }, t)).toEqual([]);
  });

  it('sem autor = automação', () => {
    expect(quemFez({ quem: null }, t)).toBe('RAMON.REGISTRO.AUTOMACAO');
    expect(quemFez({ quem: { nome: 'Ana' } }, t)).toBe('Ana');
  });
});

describe('rotaDoAlvo', () => {
  it('lead vai pro dossiê, contato pra Linha da Vida, sem alvo = nada', () => {
    expect(rotaDoAlvo({ lead_id: 7, contato_id: 3 })).toEqual({
      name: 'ramon_lead_dossie',
      params: { leadId: 7 },
    });
    expect(rotaDoAlvo({ contato_id: 3 })).toEqual({
      name: 'ramon_linha_da_vida',
      params: { contactId: 3 },
    });
    expect(rotaDoAlvo(null)).toBeNull();
  });
});

describe('CSV', () => {
  it('linha com frase e antes → depois; aspas escapadas e BOM', () => {
    const r = lead(
      { lead_stage_id: ['A', 'B'] },
      { quando: '2026-10-06T17:32:00Z', quem: { nome: 'Ana "Gestora"' } }
    );
    const linha = linhaCsv(r, t);
    expect(linha[0]).toBe('06/10/2026 14:32');
    expect(linha[5]).toBe('RAMON.REGISTRO.CAMPO.LEAD_STAGE_ID: A → B');
    const csv = paraCsv([linha]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Ana ""Gestora"""');
  });
});

describe('mudancasDaIa (tipo ia)', () => {
  const I = 'RAMON.REGISTRO.IA';
  const C = 'RAMON.COMO_IA';
  const m = (alvo, campo, de, para, extra = {}) => ({
    alvo,
    nome_alvo: alvo.startsWith('tese') ? 'BPC/LOAS' : null,
    campo,
    de,
    para,
    ...extra,
  });

  it('agrupa por alvo, com uma frase por mudança', () => {
    const r = {
      modelo: 'Account',
      ia: [
        m('tese:3', 'permissao', 'rascunho', 'sozinha', {
          acao_ou_etapa: 'marcar_reuniao',
        }),
        m('tese:3', 'base', 'cautelosa', 'equilibrada'),
        m('padrao', 'marcador', '_inicio', 'Qualificação'),
        m('caixa:5', 'segue_padrao', false, true, { nome_alvo: null }),
        m(
          'limites',
          'limite',
          null,
          { min: 10, max: 90 },
          {
            acao_ou_etapa: 'atraso',
          }
        ),
        m('padrao', 'gatilho', ['A'], [], { acao_ou_etapa: 'Novo' }),
      ],
    };

    expect(fraseDoRegistro(r, t)).toBe(`${F}.IA_MUDOU`);
    expect(mudancasDaIa(r, t)).toEqual([
      {
        alvo: 'tese:3',
        nome: 'BPC/LOAS',
        frases: [
          `${I}.PERMISSAO ${C}.ACOES.marcar_reuniao | ${C}.ESTADO.rascunho | ${C}.ESTADO.sozinha`,
          `${I}.BASE ${C}.PERFIS.cautelosa.NOME | ${C}.PERFIS.equilibrada.NOME`,
        ],
      },
      {
        alvo: 'padrao',
        nome: `${C}.PADRAO`,
        frases: [
          `${I}.MARCADOR ${C}.TRILHA.NADA | Qualificação`,
          `${I}.GATILHO Novo | A | ${I}.NENHUM`,
        ],
      },
      { alvo: 'caixa:5', nome: '#5', frases: [`${I}.SEGUE_PADRAO`] },
      {
        alvo: 'limites',
        nome: `${C}.GERAIS.TITULO`,
        frases: [
          `${I}.LIMITE ${C}.GERAIS.ATRASO | ${I}.PADRAO | ${I}.SEGUNDOS 10 | 90`,
        ],
      },
    ]);
    expect(
      linhaCsv({ ...r, quando: '2026-10-17T12:00:00Z', tipo: 'ia' }, t)[5]
    ).toContain('BPC/LOAS: ');
  });

  it('troca de modelo da IA (IA-07): função e modelo de → para; vazio = padrão do servidor', () => {
    const r = {
      modelo: 'Account',
      ia: [
        m('modelos', 'modelo', 'deepseek-chat', 'claude-haiku-4-5', {
          acao_ou_etapa: 'atendimento',
        }),
        m('modelos', 'modelo', null, 'gpt-4.1-mini', {
          acao_ou_etapa: 'documentos',
        }),
      ],
    };
    expect(mudancasDaIa(r, t)).toEqual([
      {
        alvo: 'modelos',
        nome: 'IA_USO.ESCOLHA.TITULO',
        frases: [
          `${I}.MODELO IA_USO.ESCOLHA.FUNCOES.atendimento | deepseek-chat | claude-haiku-4-5`,
          `${I}.MODELO IA_USO.ESCOLHA.FUNCOES.documentos | IA_USO.ESCOLHA.PADRAO | gpt-4.1-mini`,
        ],
      },
    ]);
  });
});

describe('petições no registro', () => {
  const peticao = (acao, mudancas, modelo = 'Peticao') => ({
    modelo,
    tipo: 'peticao',
    acao,
    mudancas,
    alvo: { nome: '5001234-00.2026.4.04.7207', arquivo: '01 Laudo.pdf' },
  });

  it.each([
    [peticao('create', {}), `${F}.PETICAO_CRIOU 5001234-00.2026.4.04.7207`],
    [
      peticao('update', { status: ['rascunho', 'protocolada'] }),
      `${F}.PETICAO_PROTOCOLOU`,
    ],
    [
      peticao('update', { arquivada_em: [null, '2026-10-30T12:00:00Z'] }),
      `${F}.PETICAO_ARQUIVOU`,
    ],
    [peticao('update', { prazo: [null, '2026-11-03'] }), `${F}.PETICAO_EDITOU`],
    [
      peticao('destroy', {}, 'PeticaoArquivo'),
      `${F}.PACOTE_REMOVEU 5001234-00.2026.4.04.7207 | 01 Laudo.pdf`,
    ],
  ])('frase %#', (registro, esperado) =>
    expect(fraseDoRegistro(registro, t)).toContain(esperado)
  );

  it('formata prazo e principal', () => {
    expect(formatarValor('prazo', '2026-11-03', t)).toBe('03/11/2026');
    expect(formatarValor('principal', true, t)).toBe('RAMON.REGISTRO.SIM');
  });
});

describe('configuração e entradas', () => {
  // o servidor manda o `objeto` pronto (a lista de modelos mora só no Ruby)
  const config = (objeto, acao, extra = {}) => ({
    modelo: 'QualquerModelo',
    objeto,
    tipo: 'configuracao',
    acao,
    mudancas: {},
    alvo: { nome: 'Escritório' },
    ...extra,
  });

  it.each([
    [config('CAIXA', 'create'), `${F}.CONFIG_CAIXA_CRIOU Escritório`],
    [config('CAIXA', 'update'), `${F}.CONFIG_CAIXA_EDITOU Escritório`],
    [config('TIME', 'destroy'), `${F}.CONFIG_TIME_EXCLUIU Escritório`],
    [config('MACRO', 'create'), `${F}.CONFIG_MACRO_CRIOU Escritório`],
    [config('WEBHOOK', 'update'), `${F}.CONFIG_WEBHOOK_EDITOU Escritório`],
    [config('ROBO', 'destroy'), `${F}.CONFIG_ROBO_EXCLUIU Escritório`],
    [config('AUTOMACAO', 'update'), `${F}.CONFIG_AUTOMACAO_EDITOU Escritório`],
    [
      config('CAIXA_MEMBRO', 'create', {
        alvo: { nome: 'Bruno', caixa: 'Escritório' },
      }),
      `${F}.CONFIG_CAIXA_MEMBRO_CRIOU Bruno | Escritório`,
    ],
    [
      config('TIME_MEMBRO', 'destroy', {
        alvo: { nome: 'Bruno', time: 'recepção' },
      }),
      `${F}.CONFIG_TIME_MEMBRO_EXCLUIU Bruno | recepção`,
    ],
  ])('frase %#', (registro, esperado) =>
    expect(fraseDoRegistro(registro, t)).toBe(esperado)
  );

  it('conta: configuração lista os campos; ia segue "mudou como a IA atende"', () => {
    const conta = (tipo, campos) => ({
      modelo: 'Account',
      tipo,
      acao: 'update',
      mudancas: {},
      alvo: null,
      campos,
    });
    expect(
      fraseDoRegistro(conta('configuracao', ['name', 'auto_resolve_after']), t)
    ).toBe(
      `${F}.CONFIG_CONTA RAMON.REGISTRO.CAMPO.NAME, RAMON.REGISTRO.CAMPO.AUTO_RESOLVE_AFTER`
    );
    expect(fraseDoRegistro(conta('ia'), t)).toBe(`${F}.IA_MUDOU`);
  });

  it('entrada e saída do hub', () => {
    const entrada = acao => ({ modelo: 'User', tipo: 'entradas', acao });
    expect(fraseDoRegistro(entrada('sign_in'), t)).toBe(`${F}.ENTROU`);
    expect(fraseDoRegistro(entrada('sign_out'), t)).toBe(`${F}.SAIU`);
  });

  it('campo sem rótulo mostra o nome cru; valor objeto vira texto', () => {
    // t com padrão, como o vue-i18n: chave que não existe devolve o padrão
    const tPadrao = (key, params, padrao) =>
      key === 'RAMON.REGISTRO.CAMPO.NAME' ? 'Nome' : (padrao ?? key);
    expect(rotuloCampo('name', tPadrao)).toBe('Nome');
    expect(rotuloCampo('greeting_message', tPadrao)).toBe('greeting_message');
    expect(formatarValor('auto_assignment_config', { max: 3 }, t)).toBe(
      '{"max":3}'
    );
  });

  it('os dois tipos novos têm cor', () => {
    expect(TOM_DO_TIPO.configuracao).toBeTruthy();
    expect(TOM_DO_TIPO.entradas).toBeTruthy();
  });
});
