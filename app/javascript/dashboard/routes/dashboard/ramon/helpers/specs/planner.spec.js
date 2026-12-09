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
  prazosParaAprovar,
  diaSemanaBr,
  horaCurta,
  hojeBr,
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
    expect(
      textoFila(t, { sem_plano: true, aviso: true, proximo: '2027-01-04' })
    ).toBe('RAMON.PLANNER.FILA.SEM_PAUTA_ATE {"ate":"04/01"}');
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

  it('gradeInstagram: próximos horários tracejados (rascunho, andamento e vazio), publicadas embaixo', () => {
    const p = (id, status, agendado_para = null) => ({
      id,
      status,
      agendado_para,
    });
    const s = (id, inicio, formato, peca = null, opcoes = []) => ({
      id,
      inicio,
      formato,
      peca,
      opcoes,
    });
    const dias = [
      {
        data: '2026-12-01',
        slots: [
          s(10, '2026-12-01T15:00:00Z', 'carrossel', p(1, 'publicado')),
          s(11, '2026-12-01T15:00:00Z', 'reel'),
        ],
        avulsas: [p(2, 'reprovado'), p(7, 'montado')],
      },
      {
        data: '2026-12-09',
        slots: [
          s(12, '2026-12-09T15:00:00Z', 'reel'),
          s(13, '2026-12-09T15:00:00Z', 'trial_reel'),
          s(14, '2026-12-09T15:30:00Z', 'story'),
        ],
        avulsas: [
          { ...p(5, 'montado'), formato: 'trial_reel' },
          { ...p(6, 'montado'), tipo: 'reel', trial: true },
        ],
      },
      {
        data: '2026-12-10',
        slots: [
          s(15, '2026-12-10T15:00:00Z', 'carrossel', p(3, 'rascunho'), [
            { id: 3 },
            { id: 8 },
            { id: 9 },
          ]),
          s(16, '2026-12-10T15:00:00Z', 'estatico', p(4, 'reprovado')),
          s(17, '2026-12-10T14:00:00Z', 'carrossel', p(18, 'falhou')),
        ],
        avulsas: [],
      },
    ];
    const g = gradeInstagram(dias, '2026-12-06');
    expect(
      g.map(i => [i.tipo, (i.peca || i.slot).id, i.planejada, i.opcoes])
    ).toEqual([
      ['peca', 3, true, 3],
      ['slot', 16, true, 0],
      ['slot', 17, true, 0],
      ['slot', 12, true, 0],
      ['peca', 1, false, 0],
    ]);
  });

  it('gradeInstagram: posts reais entram pela data e o publicado pelo hub não repete', () => {
    const dias = [
      {
        data: '2026-12-01',
        slots: [],
        avulsas: [
          {
            id: 1,
            status: 'publicado',
            agendado_para: '2026-12-01T15:00:00Z',
            permalink: 'https://instagram.com/reel/a/?igsh=x',
          },
        ],
      },
    ];
    const posts = [
      {
        id: 'm1',
        permalink: 'https://www.instagram.com/p/a/',
        quando: '2026-12-01T15:00:00+0000',
        alcance: 611,
      },
      {
        id: 'm2',
        permalink: 'https://www.instagram.com/p/b/',
        quando: '2026-12-03T15:00:00+0000',
      },
      {
        id: 'm3',
        permalink: 'https://www.instagram.com/p/c/',
        quando: '2026-11-20T15:00:00+0000',
      },
    ];
    const g = gradeInstagram(dias, '2026-12-06', posts);
    expect(g.map(i => [i.tipo, (i.peca || i.post).id])).toEqual([
      ['post', 'm2'],
      ['peca', 1],
      ['post', 'm3'],
    ]);
    expect(g[1].post.alcance).toBe(611);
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

  describe('prazosParaAprovar', () => {
    // qui 07/01/2027 09h (SP). Dias úteis à frente: sex 08, seg 11 → limite seg 11/01.
    const agora = new Date('2027-01-07T12:00:00Z');
    const slot = (id, inicio, formato, extra = {}) => ({
      id,
      inicio,
      formato,
      ...extra,
    });
    const dias = slots => [{ data: '2027-01-07', slots }];
    const ids = itens => itens.map(i => [i.slot.id, i.tipo, i.prazo]);

    it('carrossel/estático sem peça aprovada: prazo = início − 2 dias úteis', () => {
      const itens = prazosParaAprovar(
        dias([
          slot(1, '2027-01-11T15:00:00Z', 'carrossel'), // seg 11 → qui 07
          slot(2, '2027-01-12T15:00:00Z', 'estatico', {
            peca: { id: 9, status: 'rascunho' },
          }), // ter 12 → sex 08
          slot(3, '2027-01-13T15:00:00Z', 'carrossel', {
            peca: { id: 10, status: 'reprovado' },
          }), // qua 13 → seg 11
          slot(4, '2027-01-14T15:00:00Z', 'carrossel'), // qui 14 → ter 12: depois do limite
          slot(5, '2027-01-11T18:00:00Z', 'carrossel', {
            peca: { id: 11, status: 'aprovado' },
          }),
        ]),
        agora
      );
      expect(ids(itens)).toEqual([
        [1, 'opcao', '2027-01-07'],
        [2, 'opcao', '2027-01-08'],
        [3, 'opcao', '2027-01-11'],
      ]);
      expect(itens[1].alvo).toEqual({ tipo: 'peca', id: 9 });
      expect(itens[0].alvo).toEqual({ tipo: 'slot', id: 1 });
      expect(itens.every(i => !i.atrasado)).toBe(true);
    });

    it('reel com roteiro não aprovado: − 3 dias úteis; trial, story, aprovado e gravado ficam de fora', () => {
      const itens = prazosParaAprovar(
        dias([
          slot(1, '2027-01-13T15:00:00Z', 'reel', { roteiro: 'x' }), // qua 13 → sex 08
          slot(2, '2027-01-13T16:00:00Z', 'reel', { roteiro_aprovado: true }),
          slot(3, '2027-01-13T17:00:00Z', 'reel', { gravado: true }),
          slot(4, '2027-01-08T15:00:00Z', 'trial_reel'),
          slot(5, '2027-01-08T16:00:00Z', 'story'),
        ]),
        agora
      );
      expect(ids(itens)).toEqual([[1, 'roteiro', '2027-01-08']]);
    });

    it('prazo vencido continua na lista como atrasado; fora da janela de 7 dias não entra', () => {
      const itens = prazosParaAprovar(
        dias([
          slot(1, '2027-01-08T15:00:00Z', 'carrossel'), // sex 08 → qua 06: atrasado
          slot(2, '2027-01-07T11:00:00Z', 'carrossel'), // já passou
          slot(3, '2027-01-14T13:00:00Z', 'reel'), // depois de 7 dias
        ]),
        agora
      );
      expect(ids(itens)).toEqual([[1, 'opcao', '2027-01-06']]);
      expect(itens[0].atrasado).toBe(true);
      expect(prazosParaAprovar([], agora)).toEqual([]);
    });

    it('diaSemanaBr e horaCurta formatam em pt-BR (São Paulo)', () => {
      expect(diaSemanaBr('2027-01-11')).toBe('seg 11/01');
      expect(horaCurta('2027-01-11T15:00:00Z')).toBe('12h');
      expect(horaCurta('2027-01-11T15:30:00Z')).toBe('12h30');
    });
  });
});

describe('hojeBr', () => {
  afterEach(() => vi.useRealTimers());
  it('às 22h30 de São Paulo ainda é hoje (UTC já virou o dia)', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T01:30:00Z'));
    expect(hojeBr()).toBe('2026-12-09');
  });
});
