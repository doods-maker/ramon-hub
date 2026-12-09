import {
  ASSINATURA,
  DOCUMENTOS,
  entraNoGanho,
  entradaNoGanho,
  JURIDICO,
  entrarNaColuna,
  ordemNaColuna,
  proximaEtapa,
  pulaDocumentos,
  segmentosDaEsteira,
  tipoDaTroca,
} from '../stage';

describe('entraNoGanho', () => {
  it('de etapa aberta (ou desconhecida) para ganho é entrar no ganho', () => {
    expect(entraNoGanho({ is_won: true }, { is_won: false })).toBe(true);
    expect(entraNoGanho({ is_won: true }, undefined)).toBe(true);
  });

  it('de ganho para ganho não é um ganho novo', () => {
    expect(entraNoGanho({ is_won: true }, { is_won: true })).toBe(false);
  });

  it('para etapa que não é de ganho, não', () => {
    expect(entraNoGanho({ is_won: false }, { is_won: false })).toBe(false);
    expect(entraNoGanho(undefined, undefined)).toBe(false);
  });
});

describe('pulaDocumentos', () => {
  const novo = { id: 1, is_won: false };
  const fechado = { id: 7, label: 'fase-fechado', is_won: true };
  const documentos = { id: 8, label: 'fase-documentos', is_won: true };
  const etapas = [novo, fechado, documentos];
  const marcado = { thesis_passa_documentos: true, docs_total: 3 };

  it('chave ligada, etapa Documentos na conta, tese marcada e com checklist: pede o motivo', () => {
    expect(pulaDocumentos(fechado, novo, marcado, etapas, true)).toBe(true);
  });

  it('chave desligada: nada muda', () => {
    expect(pulaDocumentos(fechado, novo, marcado, etapas, false)).toBe(false);
  });

  it('tese marcada sem checklist de documentos: o ganho cai em Fechado mesmo, sem motivo', () => {
    const semChecklist = { thesis_passa_documentos: true, docs_total: 0 };
    expect(pulaDocumentos(fechado, novo, semChecklist, etapas, true)).toBe(
      false
    );
  });

  it('entrar direto em Documentos, ou andar entre ganhos, não', () => {
    expect(pulaDocumentos(documentos, novo, marcado, etapas, true)).toBe(false);
    expect(pulaDocumentos(fechado, documentos, marcado, etapas, true)).toBe(
      false
    );
  });

  it('tese sem a chave ou conta sem a etapa Documentos: fluxo de hoje', () => {
    expect(pulaDocumentos(fechado, novo, { docs_total: 3 }, etapas, true)).toBe(
      false
    );
    expect(pulaDocumentos(fechado, novo, marcado, [novo, fechado], true)).toBe(
      false
    );
  });
});

describe('etapa Assinatura (aberta, entre Proposta e Última chance)', () => {
  const assinatura = {
    id: 6,
    label: ASSINATURA,
    is_won: false,
    is_lost: false,
  };
  const fechado = { id: 8, label: 'fase-fechado', is_won: true };
  const documentos = { id: 9, label: DOCUMENTOS, is_won: true };
  const etapas = [assinatura, fechado, documentos];
  const lead = { thesis_passa_documentos: true, docs_total: 3 };

  it('ASSINATURA é o mesmo label do Ruby (Ramon::EtapaAssinatura::LABEL)', () => {
    expect(ASSINATURA).toBe('fase-assinatura');
  });

  it('sair de Assinatura para Fechado é ganho (pede valor)', () => {
    expect(entraNoGanho(fechado, assinatura)).toBe(true);
  });

  it('de Assinatura para Fechado com a tese em Documentos pede o motivo de pular', () => {
    expect(pulaDocumentos(fechado, assinatura, lead, etapas, true)).toBe(true);
  });

  it('de Assinatura para Documentos não pede motivo de pular', () => {
    expect(pulaDocumentos(documentos, assinatura, lead, etapas, true)).toBe(
      false
    );
  });
});

describe('troca de etapa (tipoDaTroca, proximaEtapa)', () => {
  const mk = (id, label, extra = {}) => ({
    id,
    name: `Etapa ${id}`,
    label,
    position: id,
    ...extra,
  });
  const novo = mk(1, 'fase-novo');
  const qualif = mk(2, 'fase-qualificacao');
  const proposta = mk(3, 'fase-negociacao');
  const assinatura = mk(4, 'fase-assinatura');
  const ultimaChance = mk(5, 'fase-ultima-chance');
  const fechado = mk(6, 'fase-fechado', { is_won: true });
  const documentos = mk(7, 'fase-documentos', { is_won: true });
  const juridico = mk(8, 'fase-juridico', { is_won: true });
  const perdido = mk(9, 'fase-perdido', { is_lost: true });
  const etapas = [
    novo,
    qualif,
    proposta,
    assinatura,
    ultimaChance,
    fechado,
    documentos,
    juridico,
    perdido,
  ];
  const leadSemDocs = {};
  const leadComDocs = { thesis_passa_documentos: true, docs_total: 2 };

  describe('tipoDaTroca', () => {
    it('perda quando entra no Perdido; reordenar dentro do Perdido é direto', () => {
      expect(tipoDaTroca(perdido, proposta)).toBe('perda');
      expect(tipoDaTroca(perdido, perdido)).toBe('direto');
    });

    it('ganho só vindo de aberta (ou de etapa desconhecida); ganho → ganho é direto', () => {
      expect(tipoDaTroca(fechado, assinatura)).toBe('ganho');
      expect(tipoDaTroca(fechado, undefined)).toBe('ganho');
      expect(tipoDaTroca(juridico, documentos)).toBe('direto');
      expect(tipoDaTroca(qualif, novo)).toBe('direto');
    });
  });

  describe('entradaNoGanho', () => {
    it('Documentos só com chave ligada, tese, checklist e a etapa existente', () => {
      expect(entradaNoGanho(leadComDocs, etapas, true)).toBe(documentos);
      expect(entradaNoGanho(leadComDocs, etapas, false)).toBe(fechado);
      expect(entradaNoGanho(leadSemDocs, etapas, true)).toBe(fechado);
      const semDocs = etapas.filter(e => e !== documentos);
      expect(entradaNoGanho(leadComDocs, semDocs, true)).toBe(fechado);
    });

    it('sem Fechado cai na primeira etapa de ganho; sem ganho, null', () => {
      const semFechado = etapas.filter(e => e !== fechado);
      expect(entradaNoGanho(leadSemDocs, semFechado, true)).toBe(documentos);
      expect(entradaNoGanho(leadSemDocs, [novo, perdido], true)).toBeNull();
    });
  });

  describe('proximaEtapa', () => {
    it('Novo → Qualificação → Proposta → Assinatura', () => {
      expect(proximaEtapa(novo, etapas, leadSemDocs, true).id).toBe(2);
      expect(proximaEtapa(qualif, etapas, leadSemDocs, true).id).toBe(3);
      expect(proximaEtapa(proposta, etapas, leadSemDocs, true).id).toBe(4);
    });

    it('Assinatura e Última chance vão ao ganho (Fechado), pulando Última chance', () => {
      expect(proximaEtapa(assinatura, etapas, leadSemDocs, true)).toBe(fechado);
      expect(proximaEtapa(ultimaChance, etapas, leadSemDocs, true)).toBe(
        fechado
      );
    });

    it('tese que passa por Documentos, com checklist e chave ligada: o ganho entra em Documentos', () => {
      expect(proximaEtapa(assinatura, etapas, leadComDocs, true)).toBe(
        documentos
      );
      expect(proximaEtapa(assinatura, etapas, leadComDocs, false)).toBe(
        fechado
      );
    });

    it('funil de hoje (com Assinatura do P14): Qualificação → Reunião agendada; Negociação → Assinatura → Fechado', () => {
      const reuniao = mk(10, 'fase-reuniao-agendada', { position: 2.5 });
      const realizada = mk(11, 'fase-reuniao-realizada', { position: 2.6 });
      const hoje = [...etapas, reuniao, realizada];
      expect(proximaEtapa(qualif, hoje, leadSemDocs, true)).toBe(reuniao);
      expect(proximaEtapa(realizada, hoje, leadSemDocs, true)).toBe(proposta);
      expect(proximaEtapa(proposta, hoje, leadSemDocs, true)).toBe(assinatura);
      expect(proximaEtapa(assinatura, hoje, leadSemDocs, true)).toBe(fechado);
    });

    it('conta sem Assinatura: Negociação vai direto ao ganho', () => {
      const sem = etapas.filter(e => e !== assinatura);
      expect(proximaEtapa(proposta, sem, leadSemDocs, true)).toBe(fechado);
    });

    it('entre ganhos avança pela posição; Jurídico é a última (null); Perdido não tem próxima (null)', () => {
      expect(proximaEtapa(fechado, etapas, leadSemDocs, true)).toBe(documentos);
      expect(proximaEtapa(documentos, etapas, leadSemDocs, true)).toBe(
        juridico
      );
      expect(proximaEtapa(juridico, etapas, leadSemDocs, true)).toBeNull();
      expect(proximaEtapa(perdido, etapas, leadSemDocs, true)).toBeNull();
    });

    it('acha pelo label, nunca pelo nome; ordena cópia e desempata por id', () => {
      const semFechado = etapas.filter(e => e !== fechado);
      const renomeado = { ...fechado, name: 'Ganhou' };
      expect(
        proximaEtapa(assinatura, [...semFechado, renomeado], leadSemDocs, true)
          .label
      ).toBe('fase-fechado');
      const embaralhada = [juridico, novo, qualif];
      proximaEtapa(novo, embaralhada, leadSemDocs, true);
      expect(embaralhada[0]).toBe(juridico);
      const empate = [
        mk(20, 'a', { position: 1 }),
        mk(19, 'b', { position: 1 }),
      ];
      expect(proximaEtapa(empate[1], empate, leadSemDocs, true).id).toBe(20);
    });
  });
});

describe('segmentosDaEsteira', () => {
  const D2 = [
    { id: 1, position: 1, color: '#737373' },
    { id: 2, position: 2, color: '#0EA5E9' },
    { id: 3, position: 3, color: '#F59E0B' },
    { id: 4, position: 4, color: '#8B5CF6' },
    { id: 5, position: 5, color: '#F97316' },
    { id: 6, position: 6, is_won: true, color: '#14B8A6' },
    { id: 7, position: 7, is_won: true, color: '#D946EF' },
    { id: 8, position: 8, is_won: true, color: '#0F766E' },
    { id: 9, position: 9, is_lost: true, color: '#E5484D' },
  ];

  it('Desenho 2: 6 segmentos; Proposta = 3 feitos na cor âmbar', () => {
    expect(segmentosDaEsteira(D2, 3)).toEqual({
      total: 6,
      feitos: 3,
      cor: '#F59E0B',
    });
  });

  it('ganho (Fechado, Documentos, Jurídico) = cheia; Perdido = vazia', () => {
    expect(segmentosDaEsteira(D2, 6).feitos).toBe(6);
    expect(segmentosDaEsteira(D2, 7).feitos).toBe(6);
    expect(segmentosDaEsteira(D2, 8).feitos).toBe(6);
    expect(segmentosDaEsteira(D2, 9).feitos).toBe(0);
  });

  it('antes do E3 (2 etapas de reunião no banco): 8 segmentos; antes do E2: 7', () => {
    const E3 = [...D2, { id: 10, position: 2.5 }, { id: 11, position: 2.6 }];
    expect(segmentosDaEsteira(E3, 3).total).toBe(8);
    expect(segmentosDaEsteira(E3, 3).feitos).toBe(5);
    expect(
      segmentosDaEsteira(
        E3.filter(e => e.id !== 4),
        3
      ).total
    ).toBe(7);
  });

  it('sem etapa de ganho: só as abertas; sem cor = #737373; atual desconhecida = 0', () => {
    const abertas = [
      { id: 1, position: 1 },
      { id: 2, position: 2 },
    ];
    expect(segmentosDaEsteira(abertas, 2)).toEqual({
      total: 2,
      feitos: 2,
      cor: '#737373',
    });
    expect(segmentosDaEsteira(D2, 99)).toEqual({
      total: 6,
      feitos: 0,
      cor: '#737373',
    });
    expect(segmentosDaEsteira([], null).total).toBe(0);
  });
});

// FU-02 (decisão 6a): a coluna se ordena sozinha, a mesma regra no quadro, nas Raias e na Lista.
describe('ordemNaColuna', () => {
  const lead = (id, quando) => ({
    id,
    stage_entered_at: quando,
    position: 100 - id,
  });
  const leads = [
    lead(1, '2026-12-08T10:00:00Z'),
    lead(2, null),
    lead(3, '2026-11-20T10:00:00Z'),
    lead(4, '2026-11-20T10:00:00Z'),
  ];
  const ids = etapa => [...leads].sort(ordemNaColuna(etapa)).map(l => l.id);

  it('etapa aberta: há mais tempo na etapa primeiro, sem data no fim, empate pelo id', () => {
    expect(ids({ id: 1 })).toEqual([3, 4, 1, 2]);
    expect(ids(undefined)).toEqual([3, 4, 1, 2]);
  });

  it('ganho e perda: quem acabou de fechar primeiro', () => {
    expect(ids({ id: 7, is_won: true })).toEqual([1, 3, 4, 2]);
    expect(ids({ id: 9, is_lost: true })).toEqual([1, 3, 4, 2]);
  });

  // Documentos e Jurídico são ganho, mas trabalho em andamento (closed_window do servidor): o mais parado primeiro
  it('Documentos e Jurídico: há mais tempo na etapa primeiro, como etapa aberta', () => {
    expect(ids({ id: 8, is_won: true, label: DOCUMENTOS })).toEqual([
      3, 4, 1, 2,
    ]);
    expect(ids({ id: 10, is_won: true, label: JURIDICO })).toEqual([
      3, 4, 1, 2,
    ]);
  });
});

describe('entrarNaColuna', () => {
  const agora = '2026-12-09T12:00:00Z';
  const coluna = [
    { id: 1, stage_entered_at: '2026-12-01T10:00:00Z' },
    { id: 2, stage_entered_at: '2026-12-05T10:00:00Z' },
  ];
  const chegou = { id: 5, stage_entered_at: '2026-10-01T10:00:00Z' };

  it('o cartão solto entra onde o servidor vai pô-lo: acabou de entrar na etapa', () => {
    // aberta: fim da fila; fechada: topo
    expect(
      entrarNaColuna(coluna, chegou, { id: 1 }, agora).map(l => l.id)
    ).toEqual([1, 2, 5]);
    expect(
      entrarNaColuna(coluna, chegou, { id: 7, is_won: true }, agora).map(
        l => l.id
      )
    ).toEqual([5, 2, 1]);
  });

  it('não mexe no lead do store e não duplica quem já estava na cópia', () => {
    const lista = entrarNaColuna([...coluna, chegou], chegou, { id: 1 }, agora);
    expect(lista.map(l => l.id)).toEqual([1, 2, 5]);
    expect(chegou.stage_entered_at).toBe('2026-10-01T10:00:00Z');
  });
});
