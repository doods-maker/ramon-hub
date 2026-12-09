import {
  visualDaNotificacao,
  agruparNotificacoes,
  trechosDoTitulo,
} from '../notificacoes';

const seg = (...d) => Math.floor(new Date(...d).getTime() / 1000);
const AGORA = new Date(2026, 11, 7, 15, 0);
const n = (id, tipo, ts, extra = {}) => ({
  id,
  notification_type: tipo,
  last_activity_at: ts,
  read_at: null,
  ...extra,
});

describe('visualDaNotificacao', () => {
  it('menção com remetente vira avatar da pessoa', () => {
    expect(
      visualDaNotificacao(
        n(1, 'conversation_mention', 0, {
          secondary_actor: { sender: { name: 'Larissa Prado' } },
        })
      )
    ).toEqual({ tipo: 'pessoa', nome: 'Larissa Prado' });
  });
  it('menção sem remetente cai no ícone neutro de @', () => {
    expect(visualDaNotificacao(n(1, 'conversation_mention', 0))).toEqual({
      tipo: 'icone',
      icone: 'i-lucide-at-sign',
      tom: 'neutro',
    });
  });
  it('gasto da IA vira o quadrado da IA', () => {
    expect(visualDaNotificacao(n(1, 'ramon_ia_gasto', 0))).toEqual({
      tipo: 'ia',
    });
  });
  it.each([
    ['conversation_assignment', 'i-lucide-user-round-plus', 'neutro'],
    ['ramon_lead_created', 'i-lucide-user-round-plus', 'neutro'],
    ['conversation_creation', 'i-lucide-message-circle', 'neutro'],
    ['ramon_meeting_scheduled', 'i-lucide-calendar', 'neutro'],
    ['ramon_meeting_cancelled', 'i-lucide-calendar-x', 'neutro'],
    ['ramon_fluxo_aviso', 'i-lucide-hourglass', 'alerta'],
    ['ramon_sla_breach', 'i-lucide-hourglass', 'alerta'],
    ['ramon_sla_proxima', 'i-lucide-hourglass', 'alerta'],
    ['sla_missed_first_response', 'i-lucide-hourglass', 'alerta'],
    ['sla_missed_next_response', 'i-lucide-hourglass', 'alerta'],
    ['sla_missed_resolution', 'i-lucide-hourglass', 'alerta'],
    ['assigned_conversation_new_message', 'i-lucide-message-circle', 'neutro'],
    [
      'participating_conversation_new_message',
      'i-lucide-message-circle',
      'neutro',
    ],
    ['ramon_meeting_reminder', 'i-lucide-calendar-clock', 'perigo'],
    ['ramon_fluxo_falhou', 'i-lucide-circle-alert', 'perigo'],
    ['ramon_contract_status', 'i-lucide-file-signature', 'ok'],
    ['ramon_pasta_pronta', 'i-lucide-file-check', 'ok'],
    ['tipo_que_ainda_nao_existe', 'i-lucide-bell', 'neutro'],
  ])('%s → %s %s', (tipo, icone, tom) => {
    expect(visualDaNotificacao(n(1, tipo, 0))).toEqual({
      tipo: 'icone',
      icone,
      tom,
    });
  });
});

describe('agruparNotificacoes', () => {
  it('separa Hoje, Ontem e Anteriores, do mais novo para o mais velho', () => {
    const grupos = agruparNotificacoes(
      [
        n(1, 'ramon_pasta_pronta', seg(2026, 11, 6, 16, 12)),
        n(2, 'conversation_assignment', seg(2026, 11, 7, 13, 48)),
        n(3, 'ramon_fluxo_aviso', seg(2026, 11, 7, 14, 6)),
        n(4, 'ramon_contract_status', seg(2026, 10, 28, 9, 0)),
      ],
      AGORA
    );
    expect(grupos.map(g => g.chave)).toEqual(['hoje', 'ontem', 'anteriores']);
    expect(grupos[0].itens.map(i => i.notificacao.id)).toEqual([3, 2]);
    expect(grupos[0].itens[0].hora).toBe('14:06');
    expect(grupos[1].itens[0].hora).toBe('16:12');
    expect(grupos[2].itens[0].hora).toBe('28/11');
  });
  it('a virada da meia-noite conta pelo dia local', () => {
    const [ontem, hoje] = [
      seg(2026, 11, 6, 23, 59),
      seg(2026, 11, 7, 0, 0, 30),
    ];
    const grupos = agruparNotificacoes(
      [n(1, 'x', ontem), n(2, 'x', hoje)],
      AGORA
    );
    expect(grupos.map(g => [g.chave, g.itens.length])).toEqual([
      ['hoje', 1],
      ['ontem', 1],
    ]);
  });
  it('usa created_at quando não há last_activity_at', () => {
    const [g] = agruparNotificacoes(
      [{ id: 9, notification_type: 'x', created_at: seg(2026, 11, 7, 9, 0) }],
      AGORA
    );
    expect([g.chave, g.itens[0].hora]).toEqual(['hoje', '09:00']);
  });
  it('sem data nenhuma vai para Anteriores sem hora, sem quebrar', () => {
    const [g] = agruparNotificacoes([{ id: 9, notification_type: 'x' }], AGORA);
    expect([g.chave, g.itens[0].hora, g.itens[0].visual.icone]).toEqual([
      'anteriores',
      '',
      'i-lucide-bell',
    ]);
  });
  it('lista vazia devolve nenhum grupo', () => {
    expect(agruparNotificacoes([], AGORA)).toEqual([]);
  });
});

describe('trechosDoTitulo', () => {
  it('menção: quem mencionou e o contato em negrito', () => {
    expect(
      trechosDoTitulo({
        push_message_title: 'Larissa Prado mencionou você em Valdir Rosa',
        secondary_actor: { sender: { name: 'Larissa Prado' } },
        primary_actor: { meta: { sender: { name: 'Valdir Rosa' } } },
      })
    ).toEqual([
      { texto: 'Larissa Prado', nome: true },
      { texto: ' mencionou você em ', nome: false },
      { texto: 'Valdir Rosa', nome: true },
    ]);
  });
  it('aviso do hub: o nome do lead e o label do meta quando não há título', () => {
    expect(
      trechosDoTitulo({
        push_message_title: '',
        meta: { label: 'Paulo H. Lenz está parado há 72 h' },
        primary_actor: { name: 'Paulo H. Lenz' },
      })
    ).toEqual([
      { texto: 'Paulo H. Lenz', nome: true },
      { texto: ' está parado há 72 h', nome: false },
    ]);
  });
  it('nome só de espaços não conta como nome', () => {
    expect(
      trechosDoTitulo({
        push_message_title: 'Gasto da IA',
        primary_actor: { name: '   ' },
      })
    ).toEqual([{ texto: 'Gasto da IA', nome: false }]);
  });
  it('sem nome conhecido: um trecho só, sem negrito', () => {
    expect(
      trechosDoTitulo({ push_message_title: 'Gasto da IA passou do limite' })
    ).toEqual([{ texto: 'Gasto da IA passou do limite', nome: false }]);
  });
  it('nome com caractere de regex não quebra e fica em negrito', () => {
    expect(
      trechosDoTitulo({
        push_message_title: 'João (Jr.) escreveu',
        primary_actor: { name: 'João (Jr.)' },
      })
    ).toEqual([
      { texto: 'João (Jr.)', nome: true },
      { texto: ' escreveu', nome: false },
    ]);
  });
  it('nome que é prefixo de outro ("Ana" / "Ana Paula") pega o mais longo', () => {
    expect(
      trechosDoTitulo({
        push_message_title: 'Ana Paula mencionou você em Ana',
        secondary_actor: { sender: { name: 'Ana' } },
        primary_actor: { name: 'Ana Paula' },
      })
    ).toEqual([
      { texto: 'Ana Paula', nome: true },
      { texto: ' mencionou você em ', nome: false },
      { texto: 'Ana', nome: true },
    ]);
  });
});
