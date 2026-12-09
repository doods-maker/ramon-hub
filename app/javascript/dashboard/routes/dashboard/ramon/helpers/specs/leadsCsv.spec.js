import { leadsToCsv } from '../leadsCsv';

describe('leadsToCsv', () => {
  it('gera cabecalho + linhas com ; e BOM', () => {
    const csv = leadsToCsv(
      [
        {
          name: 'Joao',
          contact_phone: '+554899999',
          stage_name: 'Novo',
          thesis_name: 'Auxilio-acidente',
          priority: null,
          value: 9800.5,
          source: 'lp-meta',
          channel: 'meta_ads',
          sdr_name: null,
          closer_name: null,
          lost_reason: null,
          stage_entered_at: '2026-12-02T01:30:00Z',
          won_at: null,
          lost_at: null,
        },
      ],
      [{ key: 'meta_ads', label: 'Meta Ads' }]
    );
    // BOM sempre via escape \uFEFF, nunca o caractere literal
    expect(csv.startsWith('\uFEFF')).toBe(true);
    const [header, row] = csv.slice(1).split('\n');
    expect(header).toBe(
      'nome;telefone;etapa;tese;prioridade;valor;origem;canal;sdr;closer;motivo_perda;entrou_na_etapa;ganho_em;perdido_em'
    );
    // valor com vírgula (soma no Excel pt-BR); data dd/mm/aaaa no dia de SP (01h30 UTC = 22h30 do dia 1º)
    expect(row).toBe(
      "Joao;'+554899999;Novo;Auxilio-acidente;;9800,50;lp-meta;Meta Ads;;;;01/12/2026;;"
    );
  });

  it('escapa ; aspas e quebra de linha', () => {
    const csv = leadsToCsv([
      { name: 'A;B', source: 'diz "oi"', stage_name: 'X\nY' },
    ]);
    const row = csv.slice(1).split('\n').slice(1).join('\n');
    expect(row).toContain('"A;B"');
    expect(row).toContain('"diz ""oi"""');
    expect(row).toContain('"X\nY"');
  });

  it('prioridade sai com o rótulo gravado', () => {
    expect(
      leadsToCsv([{ name: 'Joao', priority: 'high' }])
        .split('\n')[1]
        .split(';')[4]
    ).toBe('Alta');
  });

  // FU-16: o nome vem do contato do WhatsApp (de fora): nunca vira fórmula no Excel
  it('texto que começa com = + - @ ganha apóstrofo e não vira fórmula', () => {
    const linha = leadsToCsv([
      { name: '=HYPERLINK("x")', source: '@fonte', lost_reason: '-1+1' },
    ]).split('\n')[1];
    expect(linha.startsWith(`"'=HYPERLINK(""x"")"`)).toBe(true);
    expect(linha).toContain(";'@fonte;");
    expect(linha).toContain(";'-1+1;");
  });

  it('valor sem casa decimal e valor vazio', () => {
    const colunaValor = lead => leadsToCsv([lead]).split('\n')[1].split(';')[5];
    expect(colunaValor({ value: '1500.0' })).toBe('1500,00');
    expect(colunaValor({ value: null })).toBe('');
  });

  it('ganho e perda saem com a data do fechamento', () => {
    const linha = leadsToCsv([
      { won_at: '2026-11-20T15:00:00Z', lost_at: '2026-11-21T15:00:00Z' },
    ]).split('\n')[1];
    expect(linha.endsWith(';20/11/2026;21/11/2026')).toBe(true);
  });
});
