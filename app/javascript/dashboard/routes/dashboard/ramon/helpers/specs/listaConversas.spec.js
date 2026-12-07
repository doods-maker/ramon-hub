import {
  horaDaLista,
  nomesDaHora,
  prazoDaConversa,
  estadoDoPrazo,
  quemAtendeNaLinha,
  assuntoDoEscritorio,
} from '../listaConversas';

const AGORA = Date.UTC(2026, 11, 7, 17, 10); // 14:10 SP
const s = (...d) => Date.UTC(...d) / 1000;
const NOMES = {
  ontem: 'Ontem',
  dias: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
};

describe('nomesDaHora', () => {
  it('monta ontem e os 7 dias a partir do t()', () => {
    const t = k => `<${k}>`;
    const n = nomesDaHora(t);
    expect(n.ontem).toBe('<RAMON.EQUIPE.ONTEM>');
    expect(n.dias).toHaveLength(7);
    expect(n.dias[0]).toBe('<RAMON.LISTA.DIAS.0>');
    expect(n.dias[6]).toBe('<RAMON.LISTA.DIAS.6>');
  });
});

describe('horaDaLista', () => {
  it('hoje mostra HH:mm no fuso de SP', () =>
    expect(horaDaLista(s(2026, 11, 7, 17, 2), AGORA, NOMES)).toBe('14:02'));
  it('23:30 de ontem em SP já é 07/12 em UTC e mostra Ontem', () =>
    expect(horaDaLista(s(2026, 11, 7, 2, 30), AGORA, NOMES)).toBe('Ontem'));
  it('2 a 6 dias atrás mostra o dia da semana', () => {
    expect(horaDaLista(s(2026, 11, 5, 13), AGORA, NOMES)).toBe('Sáb');
    expect(horaDaLista(s(2026, 11, 1, 13), AGORA, NOMES)).toBe('Ter');
  });
  it('7 dias ou mais mostra dd/MM', () => {
    expect(horaDaLista(s(2026, 10, 30, 13), AGORA, NOMES)).toBe('30/11');
    expect(horaDaLista(s(2026, 10, 28, 13), AGORA, NOMES)).toBe('28/11');
  });
  it('relógio adiantado (atividade no futuro) mostra a hora', () =>
    expect(horaDaLista(s(2026, 11, 7, 17, 12), AGORA, NOMES)).toBe('14:12'));
});

describe('prazoDaConversa', () => {
  const inbox = { auto_create_lead: true, first_response_sla_minutes: null };
  const criada = s(2026, 11, 7, 17, 0);
  const aberta = {
    created_at: criada,
    first_reply_created_at: 0,
    status: 'open',
  };
  it('criação + 5 min por padrão', () =>
    expect(prazoDaConversa(aberta, inbox, AGORA)).toBe((criada + 300) * 1000));
  it('usa o SLA da caixa', () =>
    expect(
      prazoDaConversa(
        aberta,
        { ...inbox, first_response_sla_minutes: 60 },
        AGORA
      )
    ).toBe((criada + 3600) * 1000));
  it('respondida (número ou ISO) ou caixa sem lead → null', () => {
    expect(
      prazoDaConversa(
        { ...aberta, first_reply_created_at: criada + 30 },
        inbox,
        AGORA
      )
    ).toBeNull();
    expect(
      prazoDaConversa(
        { ...aberta, first_reply_created_at: '2026-12-07T17:01:00Z' },
        inbox,
        AGORA
      )
    ).toBeNull();
    expect(
      prazoDaConversa(aberta, { auto_create_lead: false }, AGORA)
    ).toBeNull();
  });
  it('só aberta conta; pendente (fila da IA), resolvida e adiada não', () => {
    expect(prazoDaConversa(aberta, inbox, AGORA)).not.toBeNull();
    expect(
      prazoDaConversa({ ...aberta, status: 'pending' }, inbox, AGORA)
    ).toBeNull();
    expect(
      prazoDaConversa({ ...aberta, status: 'resolved' }, inbox, AGORA)
    ).toBeNull();
    expect(
      prazoDaConversa({ ...aberta, status: 'snoozed' }, inbox, AGORA)
    ).toBeNull();
  });
  it('passadas 24 h do prazo → null', () => {
    const prazo = (criada + 300) * 1000;
    expect(prazoDaConversa(aberta, inbox, prazo + 86400000)).not.toBeNull();
    expect(prazoDaConversa(aberta, inbox, prazo + 86401000)).toBeNull();
  });
  it('sem created_at → null (evita NaN:NaN)', () => {
    expect(
      prazoDaConversa({ ...aberta, created_at: undefined }, inbox, AGORA)
    ).toBeNull();
  });
});

describe('estadoDoPrazo', () => {
  const P = AGORA;
  it('mais de 2 min: normal "4:41"', () =>
    expect(estadoDoPrazo(P + 281000, P)).toMatchObject({
      tom: 'normal',
      texto: '4:41',
      minutos: 4,
      segundos: 41,
    }));
  it('2 min ou menos: alerta "1:41"', () =>
    expect(estadoDoPrazo(P + 101000, P)).toMatchObject({
      tom: 'alerta',
      texto: '1:41',
    }));
  it('120 s exatos já é alerta; 121 s ainda é normal', () => {
    expect(estadoDoPrazo(P + 120000, P).tom).toBe('alerta');
    expect(estadoDoPrazo(P + 121000, P).tom).toBe('normal');
  });
  it('vencido: "+3:19"; um segundo depois do prazo "+0:01"', () => {
    expect(estadoDoPrazo(P - 199000, P)).toMatchObject({
      tom: 'vencido',
      texto: '+3:19',
      minutos: 3,
      segundos: 19,
    });
    expect(estadoDoPrazo(P - 1000, P).texto).toBe('+0:01');
  });
});

describe('quemAtendeNaLinha', () => {
  const comercial = { auto_create_lead: true };
  const escritorio = { portaria_enabled: true };
  const lead = { closer_name: 'Bruno Teixeira', sdr_name: 'Larissa Prado' };
  it('Comercial pendente sem responsável nem pausa = IA atendendo', () =>
    expect(
      quemAtendeNaLinha({ status: 'pending', meta: {} }, comercial)
    ).toEqual({
      tipo: 'ia',
      rotulo: 'IA_ATENDENDO',
    }));
  it('pendente em rascunho também é a IA', () =>
    expect(
      quemAtendeNaLinha(
        {
          status: 'pending',
          meta: {},
          custom_attributes: { ia_pausa: 'rascunho' },
        },
        comercial
      ).tipo
    ).toBe('ia'));
  it('pendente com responsável = a pessoa (não a IA)', () =>
    expect(
      quemAtendeNaLinha(
        { status: 'pending', meta: { assignee: { name: 'Larissa Prado' } } },
        comercial
      )
    ).toEqual({ tipo: 'pessoa', nome: 'Larissa Prado' }));
  it('aberta sem responsável: Closer, depois SDR, senão ninguém', () => {
    expect(
      quemAtendeNaLinha(
        { status: 'open', meta: {}, ramon_lead: lead },
        comercial
      )
    ).toEqual({ tipo: 'pessoa', nome: 'Bruno Teixeira' });
    expect(
      quemAtendeNaLinha(
        { status: 'open', meta: {}, ramon_lead: { sdr_name: 'Larissa Prado' } },
        comercial
      ).nome
    ).toBe('Larissa Prado');
    expect(
      quemAtendeNaLinha({ status: 'open', meta: {} }, comercial)
    ).toBeNull();
  });
  it('IA pausada sem responsável cai no Closer/SDR', () =>
    expect(
      quemAtendeNaLinha(
        {
          status: 'pending',
          meta: {},
          custom_attributes: { ia_pausa: 'pausada' },
          ramon_lead: lead,
        },
        comercial
      ).nome
    ).toBe('Bruno Teixeira'));
  it('Escritório: Meu processo sem responsável = IA de andamento', () =>
    expect(
      quemAtendeNaLinha(
        {
          status: 'pending',
          meta: {},
          additional_attributes: { ramon_escritorio: 'meu_processo' },
        },
        escritorio
      )
    ).toEqual({ tipo: 'ia', rotulo: 'IA_ANDAMENTO' }));
  it('Escritório: Recepção sem responsável = ninguém; com responsável = a pessoa', () => {
    expect(
      quemAtendeNaLinha(
        {
          status: 'open',
          meta: {},
          additional_attributes: { ramon_escritorio: 'recepcao' },
        },
        escritorio
      )
    ).toBeNull();
    expect(
      quemAtendeNaLinha(
        {
          status: 'pending',
          meta: { assignee: { name: 'Helena Duarte' } },
          additional_attributes: { ramon_escritorio: 'meu_processo' },
        },
        escritorio
      ).nome
    ).toBe('Helena Duarte');
  });
});

describe('assuntoDoEscritorio', () => {
  const escritorio = { portaria_enabled: true };
  it('Meu processo e Recepção quando conhecidos', () => {
    expect(
      assuntoDoEscritorio(
        { additional_attributes: { ramon_escritorio: 'meu_processo' } },
        escritorio
      )
    ).toBe('meu_processo');
    expect(
      assuntoDoEscritorio(
        { additional_attributes: { ramon_escritorio: 'recepcao' } },
        escritorio
      )
    ).toBe('recepcao');
  });
  it('ainda no menu, sem atributo ou fora do escritório → null', () => {
    expect(
      assuntoDoEscritorio(
        { additional_attributes: { ramon_escritorio: 'menu' } },
        escritorio
      )
    ).toBeNull();
    expect(assuntoDoEscritorio({}, escritorio)).toBeNull();
    expect(
      assuntoDoEscritorio(
        { additional_attributes: { ramon_escritorio: 'recepcao' } },
        {}
      )
    ).toBeNull();
  });
});
