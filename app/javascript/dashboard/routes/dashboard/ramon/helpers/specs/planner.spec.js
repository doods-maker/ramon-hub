import {
  VISOES,
  TOM_FORMATO,
  visaoInicial,
  periodoDaVisao,
  deslocar,
  semanas,
  textoFila,
  alvoDoSlot,
  slotsDoFiltro,
  mostraStory,
  textoStory,
  rotuloStatus,
  ddmm,
  mencaoAtual,
  gradeInstagram,
  formatarQuando,
  opcoesDoSlot,
  tituloDoSlot,
  estadoRoteiro,
  temTemaOuRoteiro,
} from '../planner';

const t = (k, a) => (a ? `${k} ${JSON.stringify(a)}` : k);

describe('planner', () => {
  it('opcoesDoSlot conta as opções do horário (0 quando < 2)', () => {
    expect(opcoesDoSlot({ opcoes: [{ id: 1 }, { id: 2 }, { id: 3 }] })).toBe(3);
    expect(opcoesDoSlot({ opcoes: [] })).toBe(0);
    expect(opcoesDoSlot({})).toBe(0);
  });

  it('periodoDaVisao', () => {
    expect(periodoDaVisao('mes', '2027-01-05')).toEqual({
      de: '2026-12-28',
      ate: '2027-01-31',
    });
    expect(periodoDaVisao('lista', '2027-01-05')).toEqual({
      de: '2026-12-28',
      ate: '2027-01-31',
    });
    expect(periodoDaVisao('quadro', '2027-01-05')).toEqual({
      de: '2026-12-28',
      ate: '2027-01-31',
    });
    expect(periodoDaVisao('semana', '2027-01-13')).toEqual({
      de: '2027-01-11',
      ate: '2027-01-17',
    });
    expect(periodoDaVisao('grid', '2027-01-05')).toEqual({
      de: '2026-11-21',
      ate: '2027-02-04',
    });
  });

  it('deslocar', () => {
    expect(deslocar('mes', '2027-01-31', 1)).toBe('2027-02-28');
    expect(deslocar('mes', '2027-01-15', -1)).toBe('2026-12-15');
    expect(deslocar('semana', '2027-01-13', 1)).toBe('2027-01-20');
  });

  it('semanas', () => {
    const s = semanas('2026-12-28', '2027-01-31');
    expect(s).toHaveLength(5);
    expect(s[0]).toHaveLength(7);
    expect(s[4][6]).toBe('2027-01-31');
  });

  it('visaoInicial', () => {
    expect(VISOES).toEqual(['mes', 'semana', 'lista', 'quadro', 'grid']);
    expect(visaoInicial('xyz', 390)).toBe('lista');
    expect(visaoInicial('xyz', 1200)).toBe('mes');
    expect(visaoInicial('semana', 390)).toBe('semana');
  });

  it('textoFila', () => {
    expect(textoFila(t, { aviso: false, sem_plano: false })).toBeNull();
    expect(textoFila(t, { sem_plano: true, aviso: true })).toBe(
      'RAMON.PLANNER.FILA.SEM_PLANO'
    );
    expect(textoFila(t, { aviso: true, dias_cobertos: 0, ate: null })).toBe(
      'RAMON.PLANNER.FILA.NADA_COBERTO'
    );
    expect(
      textoFila(
        t,
        {
          aviso: true,
          dias_cobertos: 3,
          ate: '2027-01-07',
          faltam: { carrossel: 2, reel: 1 },
        },
        f => f
      )
    ).toBe(
      'RAMON.PLANNER.FILA.ACABANDO {"n":3,"ate":"07/01"} RAMON.PLANNER.FILA.FALTAM {"lista":"2 × carrossel · 1 × reel"}'
    );
  });

  it('TOM_FORMATO', () => {
    ['carrossel', 'estatico', 'reel', 'trial_reel', 'story'].forEach(f => {
      expect(TOM_FORMATO[f].vazio).toContain('border-dashed');
      expect(TOM_FORMATO[f].cheio).toBeTruthy();
    });
  });

  it('TOM_FORMATO usa a cor do mockup por formato', () => {
    const cor = {
      carrossel: 'blue',
      estatico: 'slate',
      reel: 'violet',
      trial_reel: 'amber',
      story: 'teal',
    };
    Object.entries(cor).forEach(([f, c]) => {
      expect(TOM_FORMATO[f].cheio).toContain(`n-${c}-9/10`);
      expect(TOM_FORMATO[f].cheio).toContain(`n-${c}-11`);
      expect(TOM_FORMATO[f].vazio).toContain(`border-n-${c}-9`);
    });
  });

  it('alvoDoSlot, slotsDoFiltro e mostraStory', () => {
    expect(alvoDoSlot({ id: 1, peca: null })).toEqual({ tipo: 'slot', id: 1 });
    expect(alvoDoSlot({ id: 1, peca: { id: 9 } })).toEqual({
      tipo: 'peca',
      id: 9,
    });
    const dia = { slots: [{ formato: 'reel' }, { formato: 'carrossel' }] };
    expect(slotsDoFiltro(dia, '')).toHaveLength(2);
    expect(slotsDoFiltro(dia, 'reel')).toEqual([{ formato: 'reel' }]);
    expect(mostraStory({ formato: 'trial_reel' })).toBe(false);
    expect(mostraStory({ formato: 'reel' })).toBe(true);
  });

  it('textoStory usa o horário do slot + 30 min; rotuloStatus e ddmm', () => {
    expect(textoStory(t, { inicio: '2026-12-02T21:00:00Z' })).toBe(
      'RAMON.PLANNER.STORY {"hora":"18h30","status":"—"}'
    );
    expect(rotuloStatus(t, 'agendado')).toBe('RAMON.PLANNER.STATUS.AGENDADO');
    expect(ddmm('2027-01-07')).toBe('07/01');
  });

  it('mencaoAtual', () => {
    expect(mencaoAtual('oi @Tam', 7)).toBe('Tam');
    expect(mencaoAtual('oi Tam', 6)).toBeNull();
    expect(mencaoAtual('oi @', 4)).toBe('');
  });

  it('gradeInstagram: mais nova no topo, planejadas marcadas, sem reprovadas', () => {
    const p = (id, status, agendado_para = null) => ({
      id,
      status,
      agendado_para,
    });
    const dias = [
      {
        data: '2026-12-01',
        slots: [{ peca: p(1, 'publicado', '2026-12-01T15:00:00Z') }],
        avulsas: [p(2, 'reprovado')],
      },
      {
        data: '2026-12-09',
        slots: [
          { peca: null },
          { peca: p(3, 'agendado', '2026-12-09T15:00:00Z') },
        ],
        avulsas: [
          p(4, 'montado'),
          { ...p(5, 'montado'), formato: 'trial_reel' },
          { ...p(6, 'montado'), tipo: 'reel', trial: true },
        ],
      },
    ];
    expect(
      gradeInstagram(dias, '2026-12-06').map(g => [g.peca.id, g.planejada])
    ).toEqual([
      [3, true],
      [4, true],
      [1, false],
    ]);
  });

  it('gradeInstagram: planejada é o que vem (passada, falhou e rascunho ficam de fora)', () => {
    const p = (id, status, agendado_para = null) => ({
      id,
      status,
      agendado_para,
    });
    const dias = [
      {
        data: '2026-12-01',
        slots: [{ peca: p(1, 'montado') }, { peca: p(2, 'publicado') }],
        avulsas: [],
      },
      {
        data: '2026-12-10',
        slots: [
          { peca: p(3, 'falhou', '2026-12-10T15:00:00Z') },
          { peca: p(4, 'rascunho') },
          { peca: p(5, 'agendado', '2026-12-10T15:00:00Z') },
          { peca: p(6, 'montado') },
        ],
        avulsas: [],
      },
    ];
    expect(
      gradeInstagram(dias, '2026-12-06').map(g => [g.peca.id, g.planejada])
    ).toEqual([
      [5, true],
      [6, true],
      [2, false],
    ]);
  });

  it('formatarQuando: data e hora curtas de São Paulo', () => {
    expect(formatarQuando('2026-12-10T15:00:00Z')).toMatch(
      /^10\/12\/2026,? 12:00$/
    );
  });
});

describe('titulo e estado do roteiro do horario', () => {
  it('temTemaOuRoteiro: tema próprio, roteiro ou gravado', () => {
    expect(temTemaOuRoteiro({ tema: 'BPC' })).toBe(true);
    expect(temTemaOuRoteiro({ roteiro: 'R' })).toBe(true);
    expect(temTemaOuRoteiro({ gravado: true })).toBe(true);
    expect(temTemaOuRoteiro({ tema: 'Pauta livre', roteiro: ' ' })).toBe(false);
  });

  it('tituloDoSlot devolve o tema, exceto vazio ou Pauta livre', () => {
    expect(tituloDoSlot({ tema: 'BPC' })).toBe('BPC');
    expect(tituloDoSlot({ tema: 'Pauta livre' })).toBeNull();
    expect(tituloDoSlot({ tema: '  ' })).toBeNull();
    expect(tituloDoSlot({})).toBeNull();
  });

  it('estadoRoteiro: gravado > aprovado > a_aprovar > null', () => {
    expect(estadoRoteiro({ gravado: true, roteiro_aprovado: true })).toBe(
      'gravado'
    );
    expect(estadoRoteiro({ roteiro: 'x', roteiro_aprovado: true })).toBe(
      'aprovado'
    );
    expect(estadoRoteiro({ roteiro: 'x' })).toBe('a_aprovar');
    expect(estadoRoteiro({ roteiro: ' ' })).toBeNull();
    expect(estadoRoteiro({})).toBeNull();
  });
});
