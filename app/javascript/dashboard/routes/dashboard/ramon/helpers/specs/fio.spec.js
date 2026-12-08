import { blocosDoFio, tipoDaPessoa, tipoDoAutor } from '../fio';

// 07/12/2026, 14:00 em São Paulo.
const AGORA = Date.UTC(2026, 11, 7, 17, 0, 0);
const s = iso => Date.parse(iso) / 1000;
const m = (id, autor, iso, extra = {}) => ({
  id,
  senderId: autor,
  messageType: 0,
  createdAt: s(iso),
  status: 'sent',
  private: false,
  ...extra,
});
const campo = (lista, chave) => blocosDoFio(lista, AGORA).map(b => b[chave]);

describe('blocosDoFio', () => {
  it('separador só quando o dia muda: Ontem e Hoje', () => {
    const lista = [
      m(1, 9, '2026-12-06T22:41:00Z'),
      m(2, 9, '2026-12-06T22:42:00Z'),
      m(3, 9, '2026-12-07T16:55:00Z'),
      m(4, 9, '2026-12-07T16:55:30Z'),
    ];
    expect(campo(lista, 'dia')).toEqual([
      { tipo: 'ontem' },
      null,
      { tipo: 'hoje' },
      null,
    ]);
  });
  it('2 a 6 dias atrás sai o dia da semana (05/12/2026 = sábado)', () => {
    expect(campo([m(1, 9, '2026-12-05T15:00:00Z')], 'dia')).toEqual([
      { tipo: 'semana', valor: 6 },
    ]);
    expect(campo([m(1, 9, '2026-12-01T15:00:00Z')], 'dia')).toEqual([
      { tipo: 'semana', valor: 2 },
    ]);
  });
  it('7 dias ou mais no mesmo ano: dd/MM, como o "30/11" do mockup', () => {
    expect(campo([m(1, 9, '2026-11-30T15:00:00Z')], 'dia')).toEqual([
      { tipo: 'data', valor: '30/11' },
    ]);
  });
  it('outro ano: dd/MM/aaaa', () => {
    expect(campo([m(1, 9, '2025-12-20T15:00:00Z')], 'dia')).toEqual([
      { tipo: 'data', valor: '20/12/2025' },
    ]);
  });
  it('23:30 de ontem em SP (02:30 UTC de hoje) é Ontem', () => {
    expect(campo([m(1, 9, '2026-12-07T02:30:00Z')], 'dia')).toEqual([
      { tipo: 'ontem' },
    ]);
  });
  it('relógio adiantado (mensagem no futuro) é Hoje', () => {
    expect(campo([m(1, 9, '2026-12-08T15:00:00Z')], 'dia')).toEqual([
      { tipo: 'hoje' },
    ]);
  });
  it('mesmo autor em minutos diferentes agrupa (19:41 e 19:42)', () => {
    const lista = [
      m(1, 9, '2026-12-06T22:41:00Z'),
      m(2, 9, '2026-12-06T22:42:00Z'),
    ];
    expect(campo(lista, 'agruparComProxima')).toEqual([true, false]);
    expect(campo(lista, 'primeiroDoAutor')).toEqual([true, false]);
  });
  it('virar o dia abre bloco novo', () => {
    const lista = [
      m(1, 9, '2026-12-06T22:42:00Z'),
      m(2, 9, '2026-12-07T16:55:00Z'),
    ];
    expect(campo(lista, 'agruparComProxima')).toEqual([false, false]);
    expect(campo(lista, 'primeiroDoAutor')).toEqual([true, true]);
  });
  it('autor diferente separa', () => {
    const lista = [
      m(1, 9, '2026-12-07T16:55:00Z'),
      m(2, 8, '2026-12-07T16:55:10Z'),
    ];
    expect(campo(lista, 'agruparComProxima')).toEqual([false, false]);
  });
  it('nota privada não agrupa com a enviada do mesmo autor', () => {
    const lista = [
      m(1, 5, '2026-12-07T16:58:00Z', { messageType: 1 }),
      m(2, 5, '2026-12-07T16:58:10Z', { messageType: 1, private: true }),
    ];
    expect(campo(lista, 'agruparComProxima')).toEqual([false, false]);
  });
  it('atividade nunca agrupa e quebra o bloco', () => {
    const lista = [
      m(1, 9, '2026-12-07T16:55:00Z'),
      m(2, undefined, '2026-12-07T16:55:10Z', { messageType: 2 }),
      m(3, undefined, '2026-12-07T16:55:20Z', { messageType: 2 }),
      m(4, 9, '2026-12-07T16:55:30Z'),
    ];
    expect(campo(lista, 'agruparComProxima')).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(campo(lista, 'primeiroDoAutor')[3]).toBe(true);
  });
  it('não agrupa com a próxima que falhou', () => {
    const lista = [
      m(1, 5, '2026-12-07T17:00:00Z', { messageType: 1 }),
      m(2, 5, '2026-12-07T17:00:10Z', { messageType: 1, status: 'failed' }),
    ];
    expect(campo(lista, 'agruparComProxima')[0]).toBe(false);
  });
  it('dois templates seguidos não agrupam', () => {
    const lista = [
      m(1, 5, '2026-12-07T17:00:00Z', { messageType: 3 }),
      m(2, 5, '2026-12-07T17:00:10Z', { messageType: 3 }),
    ];
    expect(campo(lista, 'agruparComProxima')[0]).toBe(false);
  });
  it('IA seguida de mensagem em envio, ambas sem autor, não agrupa', () => {
    const lista = [
      m(1, undefined, '2026-12-07T17:00:00Z', { messageType: 1 }),
      m(2, undefined, '2026-12-07T17:00:10Z', {
        messageType: 1,
        status: 'progress',
      }),
    ];
    expect(campo(lista, 'agruparComProxima')).toEqual([false, false]);
    expect(campo(lista, 'primeiroDoAutor')).toEqual([true, true]);
  });
  it('lista vazia devolve lista vazia', () => {
    expect(blocosDoFio([], AGORA)).toEqual([]);
  });
});

describe('tipoDoAutor', () => {
  it.each([
    [
      'contato',
      { messageType: 0, sender: { type: 'contact', name: 'Valdir Rosa' } },
    ],
    [
      'pessoa',
      { messageType: 1, sender: { type: 'user', name: 'Larissa Prado' } },
    ],
    ['ia', { messageType: 1, sender: null }],
    ['ia', { messageType: 1, sender: { type: 'agent_bot', name: 'IA' } }],
    ['ia', { messageType: 1, sender: { type: 'captain_assistant' } }],
    ['ia', { messageType: 1, sender: null, senderType: 'agent_bot' }],
    [
      'pessoa',
      {
        messageType: 1,
        sender: null,
        additionalAttributes: { senderName: 'Slack' },
      },
    ],
    [
      'pessoa',
      {
        messageType: 1,
        sender: null,
        contentAttributes: { externalEcho: true },
      },
    ],
    ['pessoa', { messageType: 1, sender: null, status: 'progress' }],
    ['pessoa', { messageType: 1, sender: null, status: 'failed' }],
    // Falha do canal (automação/IA fora da janela de 24 h) não é a pendente local.
    [
      'ia',
      {
        messageType: 1,
        sender: null,
        status: 'failed',
        contentAttributes: { externalError: 'Janela de 24 h fechada' },
      },
    ],
    [
      'ia',
      {
        messageType: 1,
        sender: null,
        status: 'progress',
        contentAttributes: { externalError: 'Janela de 24 h fechada' },
      },
    ],
  ])('%s', (esperado, mensagem) => {
    expect(tipoDoAutor(mensagem)).toBe(esperado);
  });
});

describe('tipoDaPessoa (quem digita)', () => {
  it.each([
    ['contato', { type: 'contact', name: 'Valdir Rosa' }],
    ['pessoa', { type: 'user', name: 'Larissa Prado' }],
    ['ia', { type: 'agent_bot', name: 'IA' }],
    ['ia', { type: 'captain_assistant' }],
  ])('%s', (esperado, pessoa) => {
    expect(tipoDaPessoa(pessoa)).toBe(esperado);
  });
});
