import {
  adicionarPasso,
  caminhoAceso,
  chaveDoTipo,
  corDoPasso,
  COR_PASSO,
  deVueFlow,
  DESVIO_RAMO,
  duplicarPasso,
  ESPACO_Y,
  estadoDaChave,
  formatoUltima,
  horaSegundos,
  intervaloExecucao,
  GATILHOS,
  geometriaSeta,
  idDoErro,
  inserirNaSeta,
  iconeDoPasso,
  ladoDaSaida,
  LARGURA_NO,
  ligar,
  mostraRotuloDaSaida,
  novaChave,
  paraVueFlow,
  PALETA,
  PASSOS_CONTA,
  podarSetas,
  resumoDaExecucao,
  rotuloDaSaida,
  ROTINAS,
  rotinaAlvo,
  rotinasPara,
  saidasDe,
  secoesDoQuadro,
  statusDoFluxo,
  TIPOS_PASSO,
  tituloDoPasso,
  trocarConfig,
  valorDoLimite,
} from '../fluxo';

const DESENHO = {
  nos: [
    {
      id: 'n1',
      tipo: 'gatilho',
      config: { tipo: 'lead_mudou_etapa', para_etapa_ids: [3] },
      posicao: { x: 0, y: 0 },
    },
    {
      id: 'n2',
      tipo: 'se',
      config: {
        juncao: 'e',
        condicoes: [{ campo: 'tese', operador: 'igual', valor: 'BPC' }],
      },
      posicao: { x: 0, y: 140 },
    },
    {
      id: 'n3',
      tipo: 'escolha',
      config: {
        campo: 'tese',
        casos: [
          { chave: 'c1', rotulo: 'BPC', valores: ['BPC'] },
          { chave: 'c2', rotulo: 'Acidente', valores: ['Auxílio-acidente'] },
        ],
      },
      posicao: { x: -130, y: 300 },
    },
    {
      id: 'n4',
      tipo: 'nota_privada',
      config: { texto: 'oi {nome}', rotulo: 'Aviso' },
      posicao: { x: 130, y: 300 },
    },
    { id: 'n5', tipo: 'parar', config: {}, posicao: { x: -260, y: 460 } },
  ],
  setas: [
    { de: 'n1', saida: 's', para: 'n2' },
    { de: 'n2', saida: 'sim', para: 'n3' },
    { de: 'n2', saida: 'nao', para: 'n4' },
    { de: 'n3', saida: 'c2', para: 'n5' },
    { de: 'n3', saida: 'outro', para: 'n4' },
  ],
};

const DESENHO_440 = { largura_no: 440, nos: DESENHO.nos, setas: DESENHO.setas };

describe('conversor desenho ↔ Vue Flow', () => {
  it('salvar e reabrir devolve o mesmo desenho', () => {
    const { nodes, edges } = paraVueFlow(DESENHO_440);
    expect(deVueFlow(nodes, edges)).toEqual(DESENHO_440);
  });

  it('gera nós do tipo passo, gatilho não apagável e setas com id de porta', () => {
    const { nodes, edges } = paraVueFlow(DESENHO);
    expect(nodes[0]).toEqual({
      id: 'n1',
      type: 'passo',
      position: { x: 0, y: 0 },
      data: {
        tipo: 'gatilho',
        config: { tipo: 'lead_mudou_etapa', para_etapa_ids: [3] },
      },
      deletable: false,
    });
    expect(nodes[1].deletable).toBe(true);
    expect(edges[1]).toEqual({
      id: 'n2:sim',
      source: 'n2',
      sourceHandle: 'sim',
      target: 'n3',
      targetHandle: 'e',
    });
  });

  it('desenho sem posicao/config/setas abre em (0,0) com config vazia', () => {
    const { nodes, edges } = paraVueFlow({
      nos: [{ id: 'g', tipo: 'gatilho', config: null }],
    });
    expect(nodes[0].position).toEqual({ x: 0, y: 0 });
    expect(nodes[0].data.config).toEqual({});
    expect(edges).toEqual([]);
    expect(paraVueFlow(undefined)).toEqual({ nodes: [], edges: [] });
  });

  it('arredonda a posição ao salvar (arrasto com zoom dá fração)', () => {
    const { nodes, edges } = paraVueFlow(DESENHO);
    nodes[1] = { ...nodes[1], position: { x: 10.4, y: 139.6 } };
    expect(deVueFlow(nodes, edges).nos[1].posicao).toEqual({ x: 10, y: 140 });
  });

  it('seta de um caso apagado do escolha some ao salvar', () => {
    const { nodes, edges } = paraVueFlow(DESENHO);
    const semC2 = trocarConfig(nodes, 'n3', {
      campo: 'tese',
      casos: [
        { chave: 'c1', rotulo: 'BPC', valores: ['BPC'] },
        { chave: 'c3', rotulo: 'Idade', valores: ['Aposentadoria'] },
      ],
    });
    const setas = deVueFlow(semC2, edges).setas;
    expect(setas.find(s => s.saida === 'c2')).toBeUndefined();
    expect(setas.find(s => s.saida === 'outro')).toBeDefined();
  });

  it('apagar um caso do escolha tira a seta dele do quadro na hora', () => {
    const { nodes, edges } = paraVueFlow(DESENHO);
    const semC2 = trocarConfig(nodes, 'n3', {
      campo: 'tese',
      casos: [{ chave: 'c1', rotulo: 'BPC', valores: ['BPC'] }],
    });
    const novas = podarSetas(
      edges,
      semC2.find(n => n.id === 'n3')
    );
    expect(novas.map(e => e.id)).toEqual(
      edges.map(e => e.id).filter(id => id !== 'n3:c2')
    );
    // passo que não perdeu porta: devolve todas as setas
    expect(
      podarSetas(
        edges,
        nodes.find(n => n.id === 'n2')
      )
    ).toEqual(edges);
  });
});

describe('portas de saída', () => {
  it('por tipo de passo', () => {
    expect(saidasDe('gatilho', {})).toEqual(['s']);
    expect(saidasDe('se', {})).toEqual(['sim', 'nao']);
    expect(
      saidasDe('escolha', { casos: [{ chave: 'c1' }, { chave: 'c2' }] })
    ).toEqual(['c1', 'c2', 'outro']);
    expect(saidasDe('escolha', {})).toEqual(['outro']);
    expect(saidasDe('parar', {})).toEqual([]);
    expect(saidasDe('esperar', {})).toEqual(['s']);
    expect(saidasDe('perguntar_ia', {})).toEqual(['sim', 'nao']);
    expect(saidasDe('webhook', {})).toEqual([]);
  });

  it('todo passo que o motor roda está na paleta', () => {
    const naPaleta = PALETA.flatMap(g => g.itens.map(i => i.tipo));
    TIPOS_PASSO.forEach(t =>
      expect([t, naPaleta.includes(t)]).toEqual([t, true])
    );
  });

  it('nova chave de caso não repete', () => {
    expect(novaChave([{ chave: 'c1' }, { chave: 'c4' }])).toBe('c5');
    expect(novaChave([])).toBe('c1');
  });
});

describe('ligar', () => {
  const { edges } = paraVueFlow(DESENHO);

  it('2ª seta na mesma porta substitui a anterior', () => {
    const novas = ligar(edges, {
      source: 'n2',
      sourceHandle: 'nao',
      target: 'n5',
    });
    expect(
      novas.filter(e => e.source === 'n2' && e.sourceHandle === 'nao')
    ).toEqual([
      {
        id: 'n2:nao',
        source: 'n2',
        sourceHandle: 'nao',
        target: 'n5',
        targetHandle: 'e',
      },
    ]);
    expect(novas).toHaveLength(edges.length);
  });

  it('recusa ligar o passo nele mesmo', () => {
    expect(
      ligar(edges, { source: 'n4', sourceHandle: 's', target: 'n4' })
    ).toBeNull();
  });

  it('recusa fechar laço (voltar para um passo anterior)', () => {
    expect(
      ligar(edges, { source: 'n4', sourceHandle: 's', target: 'n2' })
    ).toBeNull();
  });

  it('aceita dois ramos chegando no mesmo passo', () => {
    expect(
      ligar(edges, { source: 'n3', sourceHandle: 'c1', target: 'n4' })
    ).toHaveLength(edges.length + 1);
  });
});

describe('adicionar, duplicar, trocar config', () => {
  it('com passo selecionado: entra embaixo dele e liga na 1ª porta livre', () => {
    const { nodes, edges } = paraVueFlow(DESENHO);
    const r = adicionarPasso(nodes, edges, { tipo: 'esperar' }, 'n3');
    expect(r.id).toBe('n6');
    const novo = r.nodes.find(n => n.id === 'n6');
    expect(novo.position).toEqual({ x: -270, y: 496 });
    expect(novo.data).toEqual({
      tipo: 'esperar',
      config: { quantidade: 1, unidade: 'dias' },
    });
    expect(r.edges).toContainEqual({
      id: 'n3:c1',
      source: 'n3',
      sourceHandle: 'c1',
      target: 'n6',
      targetHandle: 'e',
    });
  });

  it('sem seleção: entra abaixo do passo mais baixo, solto', () => {
    const { nodes, edges } = paraVueFlow(DESENHO);
    const r = adicionarPasso(
      nodes,
      edges,
      {
        tipo: 'acao_chatwoot',
        config: { acoes: [{ action_name: 'add_label', action_params: [] }] },
      },
      null
    );
    expect(r.nodes.find(n => n.id === r.id).position).toEqual({
      x: -540,
      y: 656,
    });
    expect(r.edges).toBe(edges);
  });

  it('a config do item da paleta é copiada (não compartilhada)', () => {
    const item = {
      tipo: 'acao_chatwoot',
      config: { acoes: [{ action_name: 'add_label', action_params: [] }] },
    };
    const { nodes, edges } = paraVueFlow(DESENHO);
    const r = adicionarPasso(nodes, edges, item, null);
    r.nodes
      .find(n => n.id === r.id)
      .data.config.acoes[0].action_params.push('x');
    expect(item.config.acoes[0].action_params).toEqual([]);
  });

  it('duplicar cria cópia deslocada, sem setas', () => {
    const { nodes } = paraVueFlow(DESENHO);
    const r = duplicarPasso(nodes, 'n4');
    const copia = r.nodes.find(n => n.id === r.id);
    expect(r.id).toBe('n6');
    expect(copia.position).toEqual({ x: 310, y: 340 });
    expect(copia.data).toEqual(nodes.find(n => n.id === 'n4').data);
    expect(copia.data).not.toBe(nodes.find(n => n.id === 'n4').data);
  });

  it('não duplica o gatilho', () => {
    const { nodes } = paraVueFlow(DESENHO);
    const gatilho = nodes.find(n => n.data.tipo === 'gatilho');
    expect(duplicarPasso(nodes, gatilho.id)).toEqual({ nodes, id: gatilho.id });
  });

  it('quadro vazio: o passo entra na origem, sem quebrar', () => {
    const r = adicionarPasso([], [], { tipo: 'parar' }, null);
    expect(r.nodes[0].position).toEqual({ x: 0, y: 0 });
    expect(r.edges).toEqual([]);
  });
});

describe('erros do back e caminho aceso', () => {
  it('acha o passo na mensagem do back', () => {
    expect(idDoErro('Passo n3: falta texto')).toBe('n3');
    expect(idDoErro('Passo n3 (Se) precisa de condições')).toBe('n3');
    expect(idDoErro('Passo n12 não está ligado ao gatilho')).toBe('n12');
    expect(idDoErro('O fluxo precisa de exatamente 1 gatilho')).toBeNull();
  });

  it('acende os passos da trilha e as setas percorridas', () => {
    const trilha = [
      { no: 'n1', tipo: 'gatilho', saida: 's' },
      { no: 'n2', tipo: 'se', saida: 'nao' },
      { no: 'n4', tipo: 'nota_privada', saida: 's' },
    ];
    const { nos, setas } = caminhoAceso(trilha, DESENHO);
    expect([...nos]).toEqual(['n1', 'n2', 'n4']);
    expect([...setas]).toEqual(['n1:s', 'n2:nao']);
  });
});

describe('rotinas prontas', () => {
  it('as 5 de lead da B4.4 + a da chegada; da conta, só o resumo do dia (regra fixa, 08/10); os gatilhos de fora do funil ficam', () => {
    expect(rotinasPara('lead')).toEqual([
      'dossie_passagem',
      'pesquisa_nps',
      'pesquisa_nps_exito',
      'abrir_caso_advbox',
      'concluir_tarefas',
    ]);
    expect(rotinasPara('conversa')).toEqual(rotinasPara('lead'));
    expect(rotinasPara('outro')).toEqual(['escalar_chegada']);
    expect(rotinasPara('conta')).toEqual(['resumo_do_dia']);
    expect(new Set(ROTINAS).size).toBe(ROTINAS.length);
    expect(rotinaAlvo('xyz')).toBeUndefined();
    expect(GATILHOS.filter(g => g.alvo === 'outro').map(g => g.tipo)).toEqual([
      'assinatura_painel',
      'documento_painel',
      'chegada_cliente',
      'reuniao_gravada',
      'peca_publicada',
      'peca_mudou_status',
    ]);
  });

  it('o Horário da conta tem a conta de alvo e só os passos sem lead', () => {
    expect(GATILHOS.find(g => g.tipo === 'horario_conta').alvo).toBe('conta');
    expect(PASSOS_CONTA).toEqual([
      'se',
      'escolha',
      'esperar',
      'parar',
      'avisar_push',
      'rotina',
    ]);
  });
});

describe('fluxo salvo com nó de 212 (x × 440/212 só no front)', () => {
  it('desenho antigo abre com x escalado e y igual', () => {
    expect(paraVueFlow(DESENHO).nodes.map(n => n.position)).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 140 },
      { x: -270, y: 300 },
      { x: 270, y: 300 },
      { x: -540, y: 460 },
    ]);
  });
  it('desenho novo (largura_no 440) abre como está e salvar devolve igual', () => {
    const { nodes, edges } = paraVueFlow(DESENHO_440);
    expect(deVueFlow(nodes, edges)).toEqual(DESENHO_440);
  });
  it('salvar grava o marcador e reabrir não escala de novo', () => {
    const salvo = deVueFlow(...Object.values(paraVueFlow(DESENHO)));
    expect(salvo.largura_no).toBe(440);
    expect(paraVueFlow(salvo).nodes[2].position.x).toBe(-270);
  });
  it('dois passos lado a lado sem sobreposição a 212 continuam sem sobreposição a 440', () => {
    const [a, b] = paraVueFlow({
      nos: [
        { id: 'a', tipo: 'gatilho', config: {}, posicao: { x: 0, y: 0 } },
        { id: 'b', tipo: 'parar', config: {}, posicao: { x: 212, y: 0 } },
      ],
    }).nodes;
    expect(b.position.x - a.position.x).toBeGreaterThanOrEqual(LARGURA_NO);
  });
});

describe('lado da saída', () => {
  it('a 1ª saída desce pelo eixo; as outras saem para o lado', () => {
    expect(ladoDaSaida('nota_privada', {}, 's')).toBe('eixo');
    expect(ladoDaSaida('se', {}, 'sim')).toBe('eixo');
    expect(ladoDaSaida('se', {}, 'nao')).toBe('lado');
    expect(ladoDaSaida('perguntar_ia', {}, 'nao')).toBe('lado');
    const casos = { casos: [{ chave: 'c1' }, { chave: 'c2' }] };
    expect(ladoDaSaida('escolha', casos, 'c1')).toBe('eixo');
    expect(ladoDaSaida('escolha', casos, 'c2')).toBe('lado');
    expect(ladoDaSaida('escolha', casos, 'outro')).toBe('lado');
  });
});

describe('inserir passo numa seta', () => {
  const linha = () =>
    paraVueFlow({
      largura_no: 440,
      nos: [
        {
          id: 'g',
          tipo: 'gatilho',
          config: { tipo: 'manual' },
          posicao: { x: 0, y: 0 },
        },
        {
          id: 'n2',
          tipo: 'nota_privada',
          config: { texto: 'a' },
          posicao: { x: 0, y: 196 },
        },
        { id: 'n3', tipo: 'parar', config: {}, posicao: { x: 0, y: 392 } },
      ],
      setas: [
        { de: 'g', saida: 's', para: 'n2' },
        { de: 'n2', saida: 's', para: 'n3' },
      ],
    });
  it('A→B vira A→N→B; N fica no lugar de B e o resto desce 196', () => {
    const { nodes, edges } = linha();
    const r = inserirNaSeta(nodes, edges, { tipo: 'esperar' }, 'g:s');
    expect(r.id).toBe('n4');
    const pos = Object.fromEntries(r.nodes.map(n => [n.id, n.position.y]));
    expect(pos).toEqual({ g: 0, n2: 392, n3: 588, n4: 196 });
    expect(r.edges.map(e => e.id).sort()).toEqual(['g:s', 'n2:s', 'n4:s']);
    expect(r.edges.find(e => e.id === 'g:s').target).toBe('n4');
    expect(r.edges.find(e => e.id === 'n4:s').target).toBe('n2');
  });
  it('não insere passo sem saída no meio, nem em seta que não existe', () => {
    const { nodes, edges } = linha();
    expect(inserirNaSeta(nodes, edges, { tipo: 'parar' }, 'g:s')).toBeNull();
    expect(inserirNaSeta(nodes, edges, { tipo: 'webhook' }, 'g:s')).toBeNull();
    expect(inserirNaSeta(nodes, edges, { tipo: 'esperar' }, 'x:s')).toBeNull();
  });
  it('nunca cria um 2º gatilho no meio', () => {
    const { nodes, edges } = linha();
    expect(inserirNaSeta(nodes, edges, { tipo: 'gatilho' }, 'g:s')).toBeNull();
  });
});

it('saída lateral livre: o passo entra à direita (x + 472), centrado no meio do pai', () => {
  const { nodes, edges } = paraVueFlow({
    largura_no: 440,
    nos: [
      { id: 'g', tipo: 'gatilho', config: {}, posicao: { x: 0, y: 0 } },
      {
        id: 'n2',
        tipo: 'se',
        config: { condicoes: [] },
        posicao: { x: 0, y: ESPACO_Y },
      },
      { id: 'n3', tipo: 'parar', config: {}, posicao: { x: 0, y: 392 } },
    ],
    setas: [
      { de: 'g', saida: 's', para: 'n2' },
      { de: 'n2', saida: 'sim', para: 'n3' },
    ],
  });
  const r = adicionarPasso(nodes, edges, { tipo: 'parar' }, 'n2');
  expect(r.nodes.find(n => n.id === r.id).position).toEqual({
    x: DESVIO_RAMO,
    y: 207,
  });
  expect(r.edges).toContainEqual(
    expect.objectContaining({ id: 'n2:nao', target: r.id })
  );
});

it('escolha: as saídas laterais empilham a 82, centradas no meio do pai', () => {
  const casos = [{ chave: 'c1' }, { chave: 'c2' }, { chave: 'c3' }];
  const { nodes, edges } = paraVueFlow({
    largura_no: 440,
    nos: [
      {
        id: 'e',
        tipo: 'escolha',
        config: { campo: 'origem', casos },
        posicao: { x: 0, y: 0 },
      },
      { id: 'a', tipo: 'parar', config: {}, posicao: { x: 0, y: 196 } },
      { id: 'b', tipo: 'parar', config: {}, posicao: { x: 472, y: -71 } },
    ],
    setas: [
      { de: 'e', saida: 'c1', para: 'a' },
      { de: 'e', saida: 'c2', para: 'b' },
    ],
  });
  const r = adicionarPasso(nodes, edges, { tipo: 'parar' }, 'e');
  expect(r.nodes.find(n => n.id === r.id).position).toEqual({ x: 472, y: 11 });
});

// O exemplo do mockup (automacoes.html), já com nó de 440.
const MOCKUP = {
  largura_no: 440,
  nos: [
    {
      id: 'n1',
      tipo: 'gatilho',
      config: { tipo: 'contrato_assinado' },
      posicao: { x: 0, y: 0 },
    },
    {
      id: 'n2',
      tipo: 'se',
      config: {
        juncao: 'e',
        condicoes: [
          { campo: 'etiquetas', operador: 'contem', valor: 'auxilio-acidente' },
        ],
      },
      posicao: { x: 0, y: 156 },
    },
    {
      id: 'n3',
      tipo: 'rascunho_texto',
      config: {
        rotulo: 'Pedir documentos do auxílio-acidente',
        texto: 'Oi, {nome}!',
      },
      posicao: { x: 0, y: 311 },
    },
    {
      id: 'n4',
      tipo: 'escolha',
      config: {
        campo: 'origem',
        casos: [
          { chave: 'c1', rotulo: 'anúncio', valores: ['anuncio'] },
          { chave: 'c2', rotulo: 'Indicação', valores: ['indicacao'] },
          { chave: 'c3', rotulo: 'Balcão', valores: ['balcao'] },
        ],
      },
      posicao: { x: 0, y: 508 },
    },
    {
      id: 'n5',
      tipo: 'acao_chatwoot',
      config: { acoes: [{ action_name: 'assign_agent', action_params: [41] }] },
      posicao: { x: 0, y: 663 },
    },
    { id: 'n6', tipo: 'parar', config: {}, posicao: { x: 472, y: 167 } },
    {
      id: 'n7',
      tipo: 'acao_chatwoot',
      config: { acoes: [{ action_name: 'assign_agent', action_params: [42] }] },
      posicao: { x: 472, y: 437 },
    },
    {
      id: 'n8',
      tipo: 'mover_etapa',
      config: { etapa_id: 7 },
      posicao: { x: 472, y: 519 },
    },
    { id: 'n9', tipo: 'parar', config: {}, posicao: { x: 472, y: 601 } },
  ],
  setas: [
    { de: 'n1', saida: 's', para: 'n2' },
    { de: 'n2', saida: 'sim', para: 'n3' },
    { de: 'n2', saida: 'nao', para: 'n6' },
    { de: 'n3', saida: 's', para: 'n4' },
    { de: 'n4', saida: 'c1', para: 'n5' },
    { de: 'n4', saida: 'c2', para: 'n7' },
    { de: 'n4', saida: 'c3', para: 'n8' },
    { de: 'n4', saida: 'outro', para: 'n9' },
  ],
};

describe('seções do quadro', () => {
  it('o exemplo do mockup: QUANDO, SE, ENTÃO · 1, ESCOLHA, ENTÃO · 2, SENÃO, CASO · …, OUTRO', () => {
    const { nodes, edges } = paraVueFlow(MOCKUP);
    expect(Object.fromEntries(secoesDoQuadro(nodes, edges))).toEqual({
      n1: { secao: 'QUANDO', compacto: false },
      n2: { secao: 'SE', compacto: false },
      n3: { secao: 'ENTAO', n: 1, compacto: false },
      n4: { secao: 'ESCOLHA', compacto: false },
      n5: { secao: 'ENTAO', n: 2, compacto: false },
      n6: { secao: 'SENAO', compacto: true },
      n7: { secao: 'CASO', rotulo: 'Indicação', compacto: true },
      n8: { secao: 'CASO', rotulo: 'Balcão', compacto: true },
      n9: { secao: 'OUTRO', compacto: true },
    });
  });
  it('ENTÃO conta pela ordem do eixo, não pela ordem do array', () => {
    const { nodes, edges } = paraVueFlow({
      ...MOCKUP,
      nos: [...MOCKUP.nos].reverse(),
    });
    const s = secoesDoQuadro(nodes, edges);
    expect([s.get('n3').n, s.get('n5').n]).toEqual([1, 2]);
  });
  it('passo solto fica sem rótulo; ramo lateral que continua não é compacto', () => {
    const d = structuredClone(MOCKUP);
    d.nos.push({
      id: 'n10',
      tipo: 'esperar',
      config: {},
      posicao: { x: 900, y: 0 },
    });
    d.setas.push({ de: 'n6', saida: 's', para: 'n10' });
    d.nos.find(n => n.id === 'n6').tipo = 'nota_privada';
    d.nos.push({
      id: 'n11',
      tipo: 'esperar',
      config: {},
      posicao: { x: 900, y: 400 },
    });
    const s = secoesDoQuadro(...Object.values(paraVueFlow(d)));
    expect(s.get('n6')).toEqual({ secao: 'SENAO', compacto: false });
    expect(s.get('n10')).toEqual({ secao: 'ENTAO', n: 3, compacto: false });
    expect(s.has('n11')).toBe(false);
  });
});

describe('cor, ícone e título do passo', () => {
  it('cor por tipo (tabela do prompt 6.4)', () => {
    const atribuir = { acoes: [{ action_name: 'assign_agent' }] };
    const etiqueta = { acoes: [{ action_name: 'add_label' }] };
    expect([
      corDoPasso('gatilho', {}),
      corDoPasso('se', {}),
      corDoPasso('escolha', {}),
      corDoPasso('rascunho_texto', {}),
      corDoPasso('nota_privada', {}),
      corDoPasso('mover_etapa', {}),
      corDoPasso('acao_chatwoot', etiqueta),
      corDoPasso('acao_chatwoot', atribuir),
      corDoPasso('trocar_responsavel', {}),
      corDoPasso('esperar', {}),
      corDoPasso('parar', {}),
      corDoPasso('criar_tarefa', {}),
      corDoPasso('perguntar_ia', {}),
      corDoPasso('rascunho_ia', {}),
      corDoPasso('rodar_skill', {}),
    ]).toEqual([
      'gatilho',
      'condicao',
      'condicao',
      'mensagem',
      'mensagem',
      'etapa',
      'etapa',
      'atribuir',
      'atribuir',
      'esperar',
      'esperar',
      'esperar',
      'ia',
      'ia',
      'ia',
    ]);
    expect(COR_PASSO.ia).toContain('bg-n-ia');
  });
  it('ícones do mockup', () => {
    expect(iconeDoPasso('gatilho', { tipo: 'contrato_assinado' })).toBe(
      'i-lucide-signature'
    );
    expect(iconeDoPasso('se', {})).toBe('i-lucide-filter');
    expect(iconeDoPasso('escolha', {})).toBe('i-lucide-git-fork');
    expect(iconeDoPasso('rascunho_texto', {})).toBe('i-lucide-send');
    expect(iconeDoPasso('mover_etapa', {})).toBe('i-lucide-kanban');
    expect(
      iconeDoPasso('acao_chatwoot', {
        acoes: [{ action_name: 'assign_agent' }],
      })
    ).toBe('i-lucide-user-plus');
    expect(
      iconeDoPasso('acao_chatwoot', { acoes: [{ action_name: 'add_label' }] })
    ).toBe('i-lucide-tag');
    expect(iconeDoPasso('parar', {})).toBe('i-lucide-octagon-x');
  });
  it('título vazio = o nome da ação', () => {
    expect(chaveDoTipo('gatilho', { tipo: 'contrato_assinado' })).toBe(
      'GATILHOS.contrato_assinado'
    );
    expect(chaveDoTipo('gatilho', {})).toBe('PASSOS.gatilho');
    expect(
      chaveDoTipo('acao_chatwoot', { acoes: [{ action_name: 'assign_agent' }] })
    ).toBe('ACOES_CHATWOOT.assign_agent');
    expect(
      chaveDoTipo('acao_chatwoot', {
        acoes: [{ action_name: 'add_label' }, { action_name: 'assign_team' }],
      })
    ).toBe('PASSOS.acao_chatwoot');
    expect(chaveDoTipo('mover_etapa', {})).toBe('PASSOS.mover_etapa');
  });
});

it('rótulo na linha: "sim"/"não" do SE e o caso do eixo; laterais do ESCOLHA e saída única, não', () => {
  const casos = { casos: [{ chave: 'c1' }, { chave: 'c2' }] };
  expect(
    ['s', 'sim', 'nao'].map((s, i) =>
      mostraRotuloDaSaida(i ? 'se' : 'nota_privada', {}, s)
    )
  ).toEqual([false, true, true]);
  expect(
    ['c1', 'c2', 'outro'].map(s => mostraRotuloDaSaida('escolha', casos, s))
  ).toEqual([true, false, false]);
});

describe('geometria do conector', () => {
  const se = { x: 0, y: 196, largura: 440, altura: 76 };
  it('eixo na mesma coluna: reta, "+" no meio, rótulo 20 à direita, seta no pé', () => {
    expect(
      geometriaSeta({
        origem: { x: 0, y: 0, largura: 440, altura: 76 },
        destino: { x: 0, y: 196, largura: 440, altura: 118 },
        lado: 'eixo',
      })
    ).toEqual({
      d: 'M 220 76 L 220 196',
      meio: { x: 220, y: 136 },
      rotulo: { x: 240, y: 136 },
      mais: true,
      pe: { x: 220, y: 196 },
    });
  });
  it('eixo com vão menor que 40: sem "+"', () => {
    expect(
      geometriaSeta({
        origem: { x: 0, y: 0, largura: 440, altura: 118 },
        destino: { x: 0, y: 140, largura: 440, altura: 76 },
        lado: 'eixo',
      }).mais
    ).toBe(false);
  });
  it('eixo entre colunas: degrau no meio do vão', () => {
    expect(
      geometriaSeta({
        origem: { x: 0, y: 0, largura: 440, altura: 76 },
        destino: { x: 100, y: 196, largura: 440, altura: 76 },
        lado: 'eixo',
      }).d
    ).toBe('M 220 76 L 220 136 L 320 136 L 320 196');
  });
  it('lado: do meio da borda direita, reta de 32 até o nó compacto; rótulo em cima', () => {
    expect(
      geometriaSeta({
        origem: se,
        destino: { x: 472, y: 207, largura: 204, altura: 54 },
        lado: 'lado',
      })
    ).toEqual({
      d: 'M 440 234 L 472 234',
      meio: { x: 456, y: 234 },
      rotulo: { x: 446, y: 216 },
      mais: false,
      pe: null,
    });
  });
  it('lado em outra altura: stub 16, tronco, tique 16', () => {
    expect(
      geometriaSeta({
        origem: se,
        destino: { x: 472, y: 300, largura: 204, altura: 54 },
        lado: 'lado',
      }).d
    ).toBe('M 440 234 L 456 234 L 456 327 L 472 327');
  });
});

describe('estado da chave Ativa', () => {
  it('com versão: liga/desliga a versão no ar; erro do rascunho não trava', () => {
    expect(estadoDaChave({ versao: 3, ativo: true, nErros: 0 })).toEqual({
      desabilitada: false,
      rotulo: 'ATIVA',
      titulo: null,
      corrija: false,
    });
    expect(estadoDaChave({ versao: 3, ativo: false, nErros: 0 })).toEqual({
      desabilitada: false,
      rotulo: 'DESLIGADA',
      titulo: null,
      corrija: false,
    });
    expect(estadoDaChave({ versao: 3, ativo: true, nErros: 2 })).toEqual({
      desabilitada: false,
      rotulo: 'ATIVA',
      titulo: null,
      corrija: false,
    });
  });

  it('sem versão: travada; com erro o rótulo vira "Corrija N passos"', () => {
    expect(estadoDaChave({ versao: null, ativo: false, nErros: 0 })).toEqual({
      desabilitada: true,
      rotulo: 'ATIVA',
      titulo: 'PUBLIQUE_ANTES',
      corrija: false,
    });
    expect(estadoDaChave({ versao: null, ativo: false, nErros: 1 })).toEqual({
      desabilitada: true,
      rotulo: 'CORRIJA_UM',
      titulo: 'EDITOR.CHAVE_BLOQUEADA',
      corrija: true,
    });
    expect(estadoDaChave({ versao: null, ativo: false, nErros: 2 })).toEqual({
      desabilitada: true,
      rotulo: 'CORRIJA',
      titulo: 'EDITOR.CHAVE_BLOQUEADA',
      corrija: true,
    });
  });
});

describe('resumo de uma execução (painel sem passo selecionado)', () => {
  it('falhou aponta o passo; concluída conta os passos; esperando diz até quando', () => {
    const linha = (no, tipo, erro = false) => ({ no, tipo, erro });
    expect(
      resumoDaExecucao({
        status: 'falhou',
        trilha: [linha('n1', 'gatilho'), linha('n5', 'acao_chatwoot', true)],
      })
    ).toEqual({ chave: 'FALHOU_EM', no: 'n5', tipo: 'acao_chatwoot' });
    expect(
      resumoDaExecucao({
        status: 'concluida',
        trilha: [1, 2, 3, 4, 5].map(i => linha(`n${i}`, 'x')),
      })
    ).toEqual({ chave: 'CONCLUIDA', n: 5 });
    expect(
      resumoDaExecucao({
        status: 'esperando',
        retomar_em: '2026-12-05T12:00:00Z',
        trilha: [],
      })
    ).toEqual({ chave: 'ESPERANDO', quando: '2026-12-05T12:00:00Z' });
    expect(resumoDaExecucao({ status: 'cancelada', trilha: [] })).toEqual({
      chave: 'STATUS',
      status: 'cancelada',
    });
    // esperando sem hora de retomada: nada a mostrar em "Waiting until", cai no status
    expect(resumoDaExecucao({ status: 'esperando', trilha: [] })).toEqual({
      chave: 'STATUS',
      status: 'esperando',
    });
  });
});

describe('valorDoLimite', () => {
  it('vazio = sem limite; inteiro ≥ 1 vale; o resto é inválido', () => {
    expect(valorDoLimite('')).toBeNull();
    expect(valorDoLimite('20')).toBe(20);
    expect(valorDoLimite(' 7 ')).toBe(7);
    ['0', '-3', '2.5', '2,5', 'abc'].forEach(v =>
      expect(valorDoLimite(v)).toBeUndefined()
    );
  });
});

describe('lista: status e última execução', () => {
  it('status do fluxo', () => {
    expect(statusDoFluxo({ ativo: true, versao: 2, falharam_24h: 1 })).toBe(
      'erro'
    );
    expect(
      statusDoFluxo({ ativo: true, versao: 2, falharam_24h: 0, modo: 'sombra' })
    ).toBe('sombra');
    expect(statusDoFluxo({ ativo: true, versao: 2, falharam_24h: 0 })).toBe(
      'ligada'
    );
    expect(statusDoFluxo({ ativo: false, versao: 2, falharam_24h: 0 })).toBe(
      'desligada'
    );
    expect(statusDoFluxo({ ativo: false, versao: null, falharam_24h: 0 })).toBe(
      'desligada'
    );
  });

  it('última execução: relativo até 24 h, "ontem hh:mm", depois "dd/mm hh:mm"; sem execução = nunca', () => {
    const agora = new Date('2026-12-07T12:00:00Z');
    expect(formatoUltima(null, agora)).toEqual({ tipo: 'nunca' });
    expect(formatoUltima('2026-12-07T11:56:00Z', agora)).toMatchObject({
      tipo: 'relativo',
      hora: '11:56',
      n: 4,
      unidade: 'min',
    });
    expect(formatoUltima('2026-12-07T11:30:30Z', agora)).toMatchObject({
      n: 29,
      unidade: 'min',
    });
    expect(formatoUltima('2026-12-06T20:00:00Z', agora)).toMatchObject({
      n: 16,
      unidade: 'h',
    });
    expect(formatoUltima('2026-12-07T11:59:50Z', agora)).toMatchObject({
      n: 1,
      unidade: 'min',
    });
    expect(formatoUltima('2026-12-06T10:00:00Z', agora)).toEqual({
      tipo: 'ontem',
      hora: '10:00',
    });
    expect(formatoUltima('2026-11-28T14:10:00Z', agora)).toEqual({
      tipo: 'data',
      data: '28/11',
      hora: '14:10',
    });
  });

  it('horas da execução com segundos; intervalo com e sem data', () => {
    expect(horaSegundos('2026-12-04T18:20:04Z')).toBe('18:20:04');
    expect(
      intervaloExecucao('2026-12-04T18:20:04Z', '2026-12-04T18:20:06Z')
    ).toEqual({
      comData: { inicio: '04/12 18:20:04', fim: '18:20:06' },
      soHora: { inicio: '18:20:04', fim: '18:20:06' },
    });
    const dias = { inicio: '02/10 17:31:00', fim: '04/10 17:32:00' };
    expect(
      intervaloExecucao('2026-10-02T17:31:00Z', '2026-10-04T17:32:00Z')
    ).toEqual({ comData: dias, soHora: dias });
  });

  it('intervalo sem data (execução sem fim) não lança: devolve vazio', () => {
    const vazio = { inicio: '', fim: '' };
    expect(intervaloExecucao(null, null)).toEqual({
      comData: vazio,
      soHora: vazio,
    });
    expect(intervaloExecucao('2026-12-04T18:20:04Z', null).comData).toEqual({
      inicio: '04/12 18:20:04',
      fim: '',
    });
  });
});

describe('título do passo e rótulo da saída (uma regra só)', () => {
  const t = chave => `[${chave.replace('CAPTAIN_RAMON.FLUXOS.', '')}]`;
  const se = campo => ({
    condicoes: [{ campo, operador: 'igual', valor: 'x' }],
  });

  it('nome dado > campo da condição única > nome do tipo', () => {
    expect(tituloDoPasso('se', { rotulo: 'Meu nome', ...se('etapa') }, t)).toBe(
      'Meu nome'
    );
    expect(tituloDoPasso('se', se('etapa'), t)).toBe('[CAMPOS.etapa]');
    expect(tituloDoPasso('se', { condicoes: [{}, {}] }, t)).toBe('[PASSOS.se]');
    expect(tituloDoPasso('parar', {}, t)).toBe('[PASSOS.parar]');
    expect(tituloDoPasso('gatilho', { tipo: 'lead_criado' }, t)).toBe(
      '[GATILHOS.lead_criado]'
    );
    expect(tituloDoPasso('gatilho', { tipo: 'inexistente' }, t)).toBe(
      '[PASSOS.gatilho]'
    );
  });

  it('rótulo da saída: sim/não/outro traduzidos; caso pelo rótulo, senão a chave', () => {
    const config = {
      casos: [{ chave: 'c1', rotulo: 'Trabalhista' }, { chave: 'c2' }],
    };
    expect(rotuloDaSaida({}, 'nao', t)).toBe('[SAIDAS.nao]');
    expect(rotuloDaSaida(config, 'outro', t)).toBe('[SAIDAS.outro]');
    expect(rotuloDaSaida(config, 'c1', t)).toBe('Trabalhista');
    expect(rotuloDaSaida(config, 'c2', t)).toBe('c2');
  });
});
