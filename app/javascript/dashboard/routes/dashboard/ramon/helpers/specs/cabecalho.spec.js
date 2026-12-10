import {
  quandoAdiada,
  rotulosAdiar,
  aparenciaDoStatus,
  acaoPrincipal,
  textoDoStatus,
  recolhimento,
  painelDaCaixa,
  CONVERSA_NO_DOCK,
} from '../cabecalho';

// Um domingo, como o mockup.
const agora = new Date(2026, 11, 6, 14, 6);

describe('cabecalho', () => {
  it('rotulosAdiar: 15:06 · seg, 09:00 · seg, 14/12', () => {
    expect(rotulosAdiar(agora)).toEqual({
      umaHora: '15:06',
      amanha: 'seg, 09:00',
      proximaSemana: 'seg, 14/12',
    });
  });

  it('quandoAdiada: hoje 14:00 → "14h"; 14:30 → "14h30"; outro dia → "14/12"; sem data → null', () => {
    expect(
      quandoAdiada(new Date(2026, 11, 6, 14, 0).toISOString(), agora)
    ).toBe('14h');
    expect(
      quandoAdiada(new Date(2026, 11, 6, 14, 30).toISOString(), agora)
    ).toBe('14h30');
    expect(
      quandoAdiada(new Date(2026, 11, 14, 9, 0).toISOString(), agora)
    ).toBe('14/12');
    expect(quandoAdiada(null, agora)).toBeNull();
  });

  it('aparenciaDoStatus: pendente neutra no comercial e âmbar com motivo no escritório; aberta azul; resolvida verde', () => {
    expect(aparenciaDoStatus('pending', false)).toMatchObject({
      icone: 'i-lucide-clock',
      corIcone: 'text-n-slate-11',
      chave: 'RAMON.CABECALHO.STATUS.PENDENTE',
      motivo: false,
    });
    expect(aparenciaDoStatus('pending', true).motivo).toBe(true);
    expect(aparenciaDoStatus('pending', true).corIcone).toContain(
      '--ramon-atencao-texto'
    );
    expect(aparenciaDoStatus('open', false)).toMatchObject({
      icone: 'i-lucide-circle-dot',
      corIcone: 'text-n-blue-11',
    });
    expect(aparenciaDoStatus('resolved', false)).toMatchObject({
      icone: 'i-lucide-circle-check',
    });
    expect(aparenciaDoStatus('resolved', false).corIcone).toContain(
      '--ramon-sucesso-texto'
    );
    expect(aparenciaDoStatus('snoozed', false)).toMatchObject({
      icone: 'i-lucide-alarm-clock',
      corIcone: 'text-n-slate-10',
    });
  });
});

describe('acaoPrincipal e textoDoStatus (ResolveAction, ⋯ e pílula leem daqui)', () => {
  it('acaoPrincipal: aberta e Pendente do escritório resolvem; resolvida reabre; Pendente do comercial e Adiada abrem', () => {
    const resolver = {
      chave: 'CONVERSATION.HEADER.RESOLVE_ACTION',
      icone: 'i-lucide-circle-check',
      resolve: true,
    };
    expect(acaoPrincipal('open', false)).toEqual(resolver);
    expect(acaoPrincipal('pending', true)).toEqual(resolver);
    expect(acaoPrincipal('resolved', false)).toEqual({
      chave: 'CONVERSATION.HEADER.REOPEN_ACTION',
      icone: 'i-lucide-rotate-ccw',
      resolve: false,
    });
    const abrir = {
      chave: 'CONVERSATION.HEADER.OPEN_ACTION',
      icone: 'i-lucide-circle-dot',
      resolve: false,
    };
    expect(acaoPrincipal('pending', false)).toEqual(abrir);
    expect(acaoPrincipal('snoozed', true)).toEqual(abrir);
  });

  it('textoDoStatus: chave do status; Adiada leva o quando (ou sem data)', () => {
    expect(textoDoStatus('pending', null, agora)).toEqual({
      chave: 'RAMON.CABECALHO.STATUS.PENDENTE',
    });
    expect(textoDoStatus('open', null, agora)).toEqual({
      chave: 'RAMON.CABECALHO.STATUS.ABERTA',
    });
    expect(
      textoDoStatus('snoozed', new Date(2026, 11, 6, 16, 0).getTime(), agora)
    ).toEqual({
      chave: 'RAMON.CABECALHO.STATUS.ADIADA',
      params: { quando: '16h' },
    });
    expect(textoDoStatus('snoozed', null, agora)).toEqual({
      chave: 'RAMON.CABECALHO.STATUS.ADIADA_SEM_DATA',
    });
  });
});

describe('painel e dock', () => {
  it('painelDaCaixa: o mesmo ícone; "do lead" no comercial e "do cliente" no escritório (botão da barra e item do ⋯)', () => {
    expect(painelDaCaixa(false)).toEqual({
      icone: 'i-lucide-panel-right',
      chave: 'RAMON.CABECALHO.PAINEL.TITULO_LEAD',
    });
    expect(painelDaCaixa(true).chave).toBe(
      'RAMON.CABECALHO.PAINEL.TITULO_CLIENTE'
    );
  });

  it('CONVERSA_NO_DOCK é um Symbol (chave de provide que não colide)', () => {
    expect(typeof CONVERSA_NO_DOCK).toBe('symbol');
  });
});

describe('recolhimento', () => {
  const r = (l, o = {}) =>
    recolhimento(l, { escritorio: false, painelAberto: true, ...o });

  it('502 com o painel aberto: sem avatar e sem subtítulo; chip da IA, pílula, Macros e Abrir só ícone; nada no ⋯', () => {
    expect(r(502)).toMatchObject({
      semAvatar: true,
      subtitulo: false,
      iaSoIcone: true,
      pilulaSoIcone: true,
      macrosSoIcone: true,
      resolverSoIcone: true,
      pilulaEMacrosNoMais: false,
      resolverNoMais: false,
      etapaCompacta: false,
    });
  });

  it('842 com o painel fechado: subtítulo; chip só ícone; Resolver sem ⌄; o resto com rótulo', () => {
    expect(r(842, { painelAberto: false })).toMatchObject({
      subtitulo: true,
      iaSoIcone: true,
      resolverSemMenu: true,
      macrosSoIcone: false,
      pilulaSoIcone: false,
      resolverSoIcone: false,
      semAvatar: false,
    });
  });

  it('702 (menu recolhido): Macros só ícone; pílula e Abrir com rótulo', () => {
    expect(r(702)).toMatchObject({
      macrosSoIcone: true,
      pilulaSoIcone: false,
      resolverSoIcone: false,
    });
  });

  it('428 (1366 com painel aberto): pílula e Macros no ⋯; Resolver só ícone na barra', () => {
    expect(r(428)).toMatchObject({
      pilulaEMacrosNoMais: true,
      resolverSoIcone: true,
      resolverNoMais: false,
      etapaCompacta: false,
    });
  });

  it('342 (1280 com painel aberto): Resolver no ⋯ e etapa compacta', () => {
    expect(r(342)).toMatchObject({
      resolverNoMais: true,
      etapaCompacta: true,
      pilulaEMacrosNoMais: true,
    });
  });

  it('compacto (conversa no dock): o degrau mais estreito em qualquer largura, até sem medida', () => {
    [0, 438, 1000].forEach(l => {
      expect(r(l, { compacto: true })).toMatchObject({
        semAvatar: true,
        iaSoIcone: true,
        bannerCompacto: true,
        resolverSemMenu: true,
        pilulaEMacrosNoMais: true,
        resolverNoMais: true,
        etapaCompacta: true,
      });
    });
  });

  it('fronteiras exatas: 980 / 979, 720 / 719, 680 / 679, 640 / 639, 560 / 559, 480 / 479, 420 / 419', () => {
    const casos = [
      [980, 'iaSoIcone'],
      [720, 'macrosSoIcone'],
      [680, 'pilulaSoIcone'],
      [640, 'resolverSoIcone'],
      [560, 'semAvatar'],
      [480, 'pilulaEMacrosNoMais'],
      [420, 'resolverNoMais'],
    ];
    casos.forEach(([limite, chave]) => {
      expect(r(limite)[chave]).toBe(false);
      expect(r(limite - 1)[chave]).toBe(true);
    });
    expect(r(980).resolverSemMenu).toBe(false);
    expect(r(979).resolverSemMenu).toBe(true);
    expect(r(420).etapaCompacta).toBe(false);
    expect(r(419).etapaCompacta).toBe(true);
  });

  it('escritório: chip sem rótulo abaixo de 1040; Pendente abaixo de 780 com o painel FECHADO leva o motivo ao subtítulo', () => {
    const esc = { escritorio: true, status: 'pending' };
    expect(r(1039, { escritorio: true }).iaSoIcone).toBe(true);
    expect(r(1040, { escritorio: true }).iaSoIcone).toBe(false);
    expect(r(779, { ...esc, painelAberto: false })).toMatchObject({
      motivoNoSubtitulo: true,
      subtitulo: true,
    });
    expect(r(780, { ...esc, painelAberto: false }).motivoNoSubtitulo).toBe(
      false
    );
    // painel aberto (sem subtítulo): o motivo fica na pílula
    expect(r(702, { ...esc, painelAberto: true })).toMatchObject({
      motivoNoSubtitulo: false,
      subtitulo: false,
    });
    // só Pendente do escritório
    expect(
      r(779, { escritorio: true, status: 'open', painelAberto: false })
        .motivoNoSubtitulo
    ).toBe(false);
    expect(
      r(779, { status: 'pending', painelAberto: false }).motivoNoSubtitulo
    ).toBe(false);
  });

  it('banner de lead parado compacto abaixo de 980 (⋯ e botão do painel nunca saem da barra)', () => {
    expect(r(980).bannerCompacto).toBe(false);
    expect(r(979).bannerCompacto).toBe(true);
    // 1920 com o painel aberto (09/12): 904 compacta, e o botão do painel cabe
    expect(r(904)).toMatchObject({ bannerCompacto: true, iaSoIcone: true });
    expect(r(842, { painelAberto: false }).bannerCompacto).toBe(true);
    expect(r(792, { painelAberto: false }).bannerCompacto).toBe(true);
  });

  it('792 com o painel fechado (print da Ligação): chip só ícone, Resolver sem ⌄ e com rótulo, pílula e Macros com rótulo', () => {
    expect(r(792, { painelAberto: false })).toMatchObject({
      iaSoIcone: true,
      resolverSemMenu: true,
      resolverSoIcone: false,
      pilulaSoIcone: false,
      macrosSoIcone: false,
      subtitulo: true,
    });
  });

  it('resolverNoMais sempre implica resolverSemMenu (o ⌄ nunca fica oculto e montado: Alt+M)', () => {
    [true, false].forEach(escritorio =>
      [true, false].forEach(painelAberto => {
        for (let l = 0; l <= 1600; l += 1) {
          const d = recolhimento(l, { escritorio, painelAberto });
          if (d.resolverNoMais) expect(d.resolverSemMenu).toBe(true);
        }
      })
    );
  });

  it('largura 0 (sem medida): nenhum degrau', () => {
    const tudo = r(0, {
      escritorio: true,
      painelAberto: false,
      status: 'pending',
    });
    const { subtitulo, ...degraus } = tudo;
    expect(subtitulo).toBe(true);
    expect(Object.values(degraus).every(v => v === false)).toBe(true);
  });
});
