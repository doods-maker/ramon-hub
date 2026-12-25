import { createI18n } from 'vue-i18n';
import i18nMessages from 'dashboard/i18n';
import {
  responsavelDoLead,
  diasNaEtapa,
  prioridadeNoCartao,
  estadoSla,
  duracaoCurta,
  closerNoCartao,
  riscoDoCartao,
  pilulaDoCartao,
  prazoNaEtapa,
  docsDoCartao,
  sinaisDoCartao,
  textoDoRotulo,
  seloValidacao,
} from '../cartaoLead';

const agora = new Date(2026, 11, 6, 10, 0).getTime();
const aberta = { is_won: false, is_lost: false };
const ganho = { is_won: true, is_lost: false };
const sinais = (lead, etapa = aberta) => sinaisDoCartao(lead, { etapa, agora });
const chaves = lead => sinais(lead).itens.map(s => s.chave);

describe('responsavelDoLead', () => {
  it('Closer antes do SDR; ninguém = IA', () => {
    expect(
      responsavelDoLead({
        sdr_name: 'Larissa Prado',
        closer_name: 'Bruno Teixeira',
      })
    ).toEqual({ ia: false, nome: 'Bruno Teixeira' });
    expect(responsavelDoLead({ sdr_name: 'Larissa Prado' })).toEqual({
      ia: false,
      nome: 'Larissa Prado',
    });
    expect(responsavelDoLead({})).toEqual({ ia: true });
  });
});

describe('diasNaEtapa', () => {
  it('0 no mesmo dia, 3 depois de 3 dias, null sem data ou inválida', () => {
    const dia = (d, h) => ({
      stage_entered_at: new Date(2026, 11, d, h).toISOString(),
    });
    expect(diasNaEtapa(dia(6, 8), agora)).toBe(0);
    expect(diasNaEtapa(dia(3, 9), agora)).toBe(3);
    expect(diasNaEtapa({}, agora)).toBeNull();
    expect(diasNaEtapa({ stage_entered_at: 'x' }, agora)).toBeNull();
  });
  it('data no futuro não fica negativa', () => {
    const lead = { stage_entered_at: new Date(2026, 11, 7).toISOString() };
    expect(diasNaEtapa(lead, agora)).toBe(0);
  });
});

describe('prioridadeNoCartao', () => {
  it('só Alta e Urgente, com o rótulo nativo', () => {
    expect(prioridadeNoCartao({ priority: 'urgent' })).toEqual({
      rotulo: 'CONVERSATION.PRIORITY.OPTIONS.URGENT',
      urgente: true,
    });
    expect(prioridadeNoCartao({ priority: 'high' })).toEqual({
      rotulo: 'CONVERSATION.PRIORITY.OPTIONS.HIGH',
      urgente: false,
    });
    expect(prioridadeNoCartao({ priority: 'medium' })).toBeNull();
    expect(prioridadeNoCartao({ priority: 'low' })).toBeNull();
    expect(prioridadeNoCartao({ priority: null })).toBeNull();
    expect(prioridadeNoCartao({})).toBeNull();
  });
});

describe('estadoSla', () => {
  const etapas = [
    { id: 1, position: 1 },
    { id: 2, position: 2 },
  ];
  const lead = (due, extra = {}) => ({
    lead_stage_id: 1,
    sla: { due_at: new Date(due).toISOString(), ...extra },
  });
  it('restam 12 min na etapa de entrada', () => {
    expect(estadoSla(lead(agora + 12 * 60000), etapas, agora)).toEqual({
      tipo: 'restam',
      ms: 720000,
    });
  });
  it('estourado há 2h05', () => {
    expect(estadoSla(lead(agora - 7500000), etapas, agora)).toEqual({
      tipo: 'estourado',
      ms: 7500000,
    });
  });
  it('some fora da entrada, depois de respondido e sem sla', () => {
    const fora = { ...lead(agora - 1000), lead_stage_id: 2 };
    expect(estadoSla(fora, etapas, agora)).toBeNull();
    const respondido = lead(agora - 1000, {
      replied_at: new Date(agora).toISOString(),
    });
    expect(estadoSla(respondido, etapas, agora)).toBeNull();
    expect(estadoSla({ lead_stage_id: 1 }, etapas, agora)).toBeNull();
  });
});

describe('duracaoCurta', () => {
  it('12 min, 59 min, 2h (2h47 vira 2h)', () => {
    expect(duracaoCurta(12 * 60000)).toEqual({ n: 12, unidade: 'min' });
    expect(duracaoCurta(59 * 60000)).toEqual({ n: 59, unidade: 'min' });
    expect(duracaoCurta(60 * 60000)).toEqual({ n: 1, unidade: 'h' });
    expect(duracaoCurta(167 * 60000)).toEqual({ n: 2, unidade: 'h' });
  });
});

describe('closerNoCartao (decisão Q4 08/12)', () => {
  const closer = { closer_name: 'Bruno Teixeira' };
  it('com Closer, devolve o nome em etapa aberta, ganha ou nula', () => {
    expect(closerNoCartao(closer, aberta)).toBe('Bruno Teixeira');
    expect(closerNoCartao(closer, ganho)).toBe('Bruno Teixeira');
    expect(closerNoCartao(closer, null)).toBe('Bruno Teixeira');
  });
  it('acende mesmo com reunião registrada ou tarefa de reunião', () => {
    expect(
      closerNoCartao({ ...closer, next_task_kind: 'meeting' }, aberta)
    ).toBe('Bruno Teixeira');
    expect(
      closerNoCartao(
        { ...closer, reuniao_registrada_em: '2026-12-05T13:00:00Z' },
        aberta
      )
    ).toBe('Bruno Teixeira');
  });
  it('sem Closer (só SDR): nada', () => {
    expect(closerNoCartao({ sdr_name: 'Larissa Prado' }, aberta)).toBeNull();
  });
  it('Perdido continua apagado', () => {
    expect(closerNoCartao(closer, { is_lost: true })).toBeNull();
  });
});

describe('riscoDoCartao', () => {
  const etapas = [
    { id: 1, position: 1, stalled_after_days: 2 },
    { id: 2, position: 2, stalled_after_days: 3 },
  ];
  const naEtapa = (id, diasAtras, extra = {}) => ({
    lead_stage_id: id,
    stage_entered_at: new Date(agora - diasAtras * 86400000).toISOString(),
    ...extra,
  });
  it('prescrição perdendo parcela = perigo; a vencer não', () => {
    expect(
      riscoDoCartao(naEtapa(2, 0, { dcb_em: '2020-01-15' }), etapas, agora)
    ).toBe('perigo');
    expect(
      riscoDoCartao(naEtapa(2, 0, { dcb_em: '2022-02-15' }), etapas, agora)
    ).toBeNull();
  });
  it('chegou ao limite da etapa = perigo', () => {
    expect(riscoDoCartao(naEtapa(2, 3), etapas, agora)).toBe('perigo');
    expect(riscoDoCartao(naEtapa(2, 2), etapas, agora)).toBeNull();
  });
  it('validação do jurídico atrasada = perigo; no prazo não', () => {
    const apto = dias => ({
      apto_situacao: 'aguardando',
      apto_dias_restantes: dias,
    });
    expect(riscoDoCartao(naEtapa(2, 0, apto(-1)), etapas, agora)).toBe(
      'perigo'
    );
    expect(riscoDoCartao(naEtapa(2, 0, apto(0)), etapas, agora)).toBeNull();
  });
  it('SLA estourado na entrada = perigo; no prazo não', () => {
    const sla = ms => ({ sla: { due_at: new Date(agora + ms).toISOString() } });
    expect(riscoDoCartao(naEtapa(1, 0, sla(-60000)), etapas, agora)).toBe(
      'perigo'
    );
    expect(riscoDoCartao(naEtapa(1, 0, sla(60000)), etapas, agora)).toBeNull();
  });
  it('próximo passo vencido = alerta; perigo vence; calmo = null', () => {
    const vencido = { next_task_due_at: new Date(agora - 60000).toISOString() };
    expect(riscoDoCartao(naEtapa(2, 1, vencido), etapas, agora)).toBe('alerta');
    expect(riscoDoCartao(naEtapa(2, 9, vencido), etapas, agora)).toBe('perigo');
    expect(riscoDoCartao(naEtapa(2, 1), etapas, agora)).toBeNull();
  });
  it('sem etapas (sem store) não quebra', () => {
    expect(riscoDoCartao({}, [], agora)).toBeNull();
  });
});

describe('prazoNaEtapa', () => {
  const etapas = [{ id: 1, stalled_after_days: 5 }, { id: 2 }];
  const ha = (dias, id = 1) => ({
    lead_stage_id: id,
    stage_entered_at: new Date(agora - dias * 86400000).toISOString(),
  });
  it('dias, limite da etapa e se passou (no limite já passou)', () => {
    expect(prazoNaEtapa(ha(3), etapas, agora)).toEqual({
      dias: 3,
      limite: 5,
      passou: false,
    });
    expect(prazoNaEtapa(ha(5), etapas, agora).passou).toBe(true);
    expect(prazoNaEtapa(ha(40, 2), etapas, agora)).toEqual({
      dias: 40,
      limite: null,
      passou: false,
    });
  });
  it('sem data de entrada: null', () => {
    expect(prazoNaEtapa({ lead_stage_id: 1 }, etapas, agora)).toBeNull();
  });
});

describe('pilulaDoCartao: uma só, a mais urgente', () => {
  const etapas = [{ id: 1, position: 1, stalled_after_days: 2 }];
  const em = ms => new Date(agora + ms).toISOString();
  const pilula = extra =>
    pilulaDoCartao(
      { lead_stage_id: 1, stage_entered_at: em(0), ...extra },
      etapas,
      agora
    );
  const espera = { sla: { due_at: em(-2100000), minutes: 5 } };
  const validacao = { apto_situacao: 'aguardando', apto_dias_restantes: -1 };
  const vencido = { next_task_title: 'Ligar', next_task_due_at: em(-60000) };
  const marcado = { next_task_title: 'Ligar', next_task_due_at: em(3600000) };
  const velho = { stage_entered_at: em(-9 * 86400000) };
  const prescreve = { dcb_em: '2020-01-15' };

  it.each([
    ['ESPERA', 'ruby', { ...espera, ...validacao, ...vencido }],
    ['VALIDACAO', 'ruby', { ...validacao, ...vencido, ...velho }],
    ['PASSO', 'amber', { ...vencido, ...velho, ...prescreve }],
    ['PASSO', 'slate', { ...marcado, ...velho }],
    ['PRESCREVENDO', 'ruby', { ...prescreve, ...velho }],
    ['LIMITE', 'ruby', velho],
    ['MARCAR', null, {}],
  ])('%s (%s)', (chave, tom, extra) => {
    expect(pilula(extra)).toMatchObject({ chave, tom });
  });
  it('perdido sem nada marcado: sem pílula', () => {
    const perdido = [{ id: 1, position: 1, is_lost: true }];
    expect(pilulaDoCartao({ lead_stage_id: 1 }, perdido, agora)).toBeNull();
  });
  it('espera conta desde a mensagem do cliente: prazo de 5 min vencido há 35 = 40 min', () => {
    expect(pilula(espera).ms).toBe(2400000);
  });
});

describe('docsDoCartao', () => {
  it('recebidos e total; sem lista de documentos, null', () => {
    expect(docsDoCartao({ docs_total: 5, docs_received: 3 })).toMatchObject({
      recebidos: 3,
      total: 5,
    });
    expect(docsDoCartao({ docs_total: 0 })).toBeNull();
  });
});

describe('sinaisDoCartao', () => {
  it('Rosana = follow-ups 2 (os documentos têm a barra deles)', () => {
    const { itens, extra } = sinais({
      docs_total: 5,
      docs_received: 2,
      follow_up_count: 2,
    });
    expect(itens.map(s => [s.chave, s.icone, s.numero])).toEqual([
      ['followups', 'i-lucide-history', '2'],
    ]);
    expect(extra).toEqual([]);
  });
  it('Gilmar = follow-up + teve reunião (sem número)', () => {
    const { itens } = sinais({
      follow_up_count: 1,
      reuniao_registrada_em: '2026-12-05T13:00:00Z',
    });
    expect(itens.map(s => s.chave)).toEqual(['followups', 'reuniao']);
    expect(itens[1].numero).toBeUndefined();
    expect(itens[1].rotulo).toEqual({
      key: 'RAMON.KANBAN.CARD.SINAL_REUNIAO',
      params: { data: '05/12' },
    });
  });
  it('mais de 3 vira itens(3) + extra', () => {
    const { itens, extra } = sinais({
      follow_up_count: 2,
      zapsign_status: 'pending',
      dcb_em: '2020-01-15',
      reuniao_registrada_em: '2026-12-05T13:00:00Z',
    });
    expect(itens.map(s => s.chave)).toEqual([
      'followups',
      'zapsign',
      'prescricao',
    ]);
    expect(extra.map(s => s.chave)).toEqual(['reuniao']);
  });
  it('ZapSign pending = enviado; refused = perigo; signed vira contrato', () => {
    const [pend] = sinais({ zapsign_status: 'pending' }).itens;
    expect(pend).toMatchObject({
      chave: 'zapsign',
      icone: 'i-lucide-pen-line',
      rotulo: { key: 'RAMON.KANBAN.CARD.SINAL_ZAPSIGN_ENVIADO' },
    });
    expect(pend.perigo).toBeFalsy();
    const [rec] = sinais({ zapsign_status: 'refused' }).itens;
    expect(rec).toMatchObject({ chave: 'zapsign', perigo: true });
    expect(rec.rotulo.key).toBe('RAMON.ZAPSIGN.SEAL_REFUSED');
    const [ass] = sinais({
      zapsign_status: 'signed',
      zapsign_assinado_em: new Date(2026, 11, 5, 9).toISOString(),
    }).itens;
    expect(ass).toMatchObject({
      chave: 'contrato',
      icone: 'i-lucide-badge-check',
      rotulo: {
        key: 'RAMON.ZAPSIGN.SEAL_SIGNED_AT',
        params: { date: '05/12' },
      },
    });
  });
  it('contrato limpo tem prioridade sobre o texto do ZapSign', () => {
    const [c] = sinais({
      zapsign_status: 'signed',
      won_at: new Date(2026, 11, 1).toISOString(),
      contrato_limpo_em: new Date(2026, 11, 5).toISOString(),
    }).itens;
    expect(c.rotulo.key).toBe('RAMON.CONTRATO.LIMPO');
  });
  it('prescrição: sangrando com valor, perdida sem valor, a vencer', () => {
    const p = lead => sinais(lead).itens[0];
    expect(
      p({ dcb_em: '2020-01-15', benefit_monthly_value: 1412 }).rotulo.key
    ).toBe('RAMON.KANBAN.CARD.PRESCRIPTION_BLEEDING');
    expect(p({ dcb_em: '2020-01-15' }).rotulo).toMatchObject({
      key: 'RAMON.KANBAN.CARD.PRESCRIPTION_LOST',
    });
    expect(p({ dcb_em: '2020-01-15' }).perigo).toBe(true);
    const aVencer = p({ dcb_em: '2022-02-15' });
    expect(aVencer.rotulo.key).toBe('RAMON.KANBAN.CARD.PRESCRIPTION_SOON');
    expect(aVencer.perigo).toBeFalsy();
    expect(chaves({ dcb_em: '2026-11-01' })).toEqual([]);
  });
  it('closer: sinal com o nome, mesmo com reunião registrada', () => {
    const lead = { closer_name: 'Bruno Teixeira' };
    const esperado = {
      chave: 'closer',
      icone: 'i-lucide-user-round-check',
      rotulo: {
        key: 'RAMON.KANBAN.CARD.SINAL_CLOSER',
        params: { nome: 'Bruno Teixeira' },
      },
    };
    expect(sinais(lead).itens[0]).toMatchObject(esperado);
    expect(sinais(lead, ganho).itens[0]).toMatchObject(esperado);
    expect(
      chaves({ ...lead, reuniao_registrada_em: '2026-12-05T13:00:00Z' })
    ).toContain('closer');
  });
  it('temperatura: sinal neutro por último, só para quente/morno/frio', () => {
    const { itens } = sinais({ temperatura: 'quente' });
    expect(itens[0]).toMatchObject({
      chave: 'temperatura',
      icone: 'i-lucide-thermometer',
    });
    expect(chaves({ temperatura: 'gelado' })).toEqual([]);
  });
  it('"Aguardando" entra no rótulo dos documentos', () => {
    const docs = docsDoCartao({
      docs_total: 5,
      docs_received: 2,
      pendencias_docs: ['RG', 'laudo'],
    });
    expect(docs.complemento).toEqual({
      key: 'RAMON.FUNIL_AUTO.AGUARDANDO',
      params: { itens: 'RG, laudo' },
    });
  });
  it('lead sem nada → itens e extra vazios', () => {
    expect(sinais({})).toEqual({ itens: [], extra: [] });
  });
});

describe('textoDoRotulo (i18n pt_BR de verdade)', () => {
  const { t } = createI18n({
    legacy: false,
    locale: 'pt_BR',
    messages: i18nMessages,
  }).global;
  it('traduz params-chave, plural e complemento', () => {
    const temp = sinais({ temperatura: 'quente' }).itens[0];
    expect(textoDoRotulo(t, temp)).toBe('Temperatura: Quente');
    const faltam = sinais({
      won_at: '2026-12-01T00:00:00Z',
      docs_total: 5,
      docs_received: 3,
    }).itens.find(s => s.chave === 'contrato');
    expect(textoDoRotulo(t, faltam)).toBe(
      'Contrato limpo: faltam 2 documentos'
    );
    const docs = docsDoCartao({
      docs_total: 5,
      docs_received: 2,
      pendencias_docs: ['RG'],
    });
    expect(textoDoRotulo(t, docs)).toBe(
      'Documentos: 2 de 5 recebidos · Aguardando: RG'
    );
  });
});

describe('seloValidacao', () => {
  const selo = (dias, extra = {}) =>
    seloValidacao({
      apto_situacao: 'aguardando',
      apto_dias_restantes: dias,
      ...extra,
    });

  it('aguardando: falta, vence hoje, atrasado', () => {
    expect(selo(3)).toMatchObject({ chave: 'FALTAM', count: 3, tom: 'slate' });
    expect(selo(0)).toMatchObject({ chave: 'HOJE', tom: 'amber' });
    expect(selo(-2)).toMatchObject({
      chave: 'ATRASADO',
      count: 2,
      tom: 'ruby',
    });
  });

  it('devolvido leva o motivo no título', () => {
    expect(
      seloValidacao({
        apto_situacao: 'devolvido',
        devolvido_motivo: 'Falta o laudo',
      })
    ).toMatchObject({
      chave: 'DEVOLVIDO',
      tom: 'amber',
      titulo: 'Falta o laudo',
    });
  });

  it('apto, fora do jurídico ou sem prazo: sem selo', () => {
    expect(seloValidacao({ apto_situacao: 'apto' })).toBeNull();
    expect(seloValidacao({})).toBeNull();
    expect(selo(null)).toBeNull();
  });
});
