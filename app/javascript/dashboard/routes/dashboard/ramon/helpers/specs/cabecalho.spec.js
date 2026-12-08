import {
  quandoAdiada,
  rotulosAdiar,
  aparenciaDoStatus,
  recolhimento,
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

  it('fronteiras exatas: 900 / 899, 720 / 719, 680 / 679, 640 / 639, 560 / 559, 480 / 479, 420 / 419', () => {
    const casos = [
      [900, 'iaSoIcone'],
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
    expect(r(900).resolverSemMenu).toBe(false);
    expect(r(899).resolverSemMenu).toBe(true);
    expect(r(420).etapaCompacta).toBe(false);
    expect(r(419).etapaCompacta).toBe(true);
  });

  it('escritório: chip sem rótulo abaixo de 960; motivo sai da pílula abaixo de 780, com painel aberto ou fechado', () => {
    expect(r(959, { escritorio: true }).iaSoIcone).toBe(true);
    expect(r(960, { escritorio: true }).iaSoIcone).toBe(false);
    expect(r(779, { escritorio: true, painelAberto: false })).toMatchObject({
      motivoNoSubtitulo: true,
      subtitulo: true,
    });
    expect(r(702, { escritorio: true, painelAberto: true })).toMatchObject({
      motivoNoSubtitulo: true,
      subtitulo: false,
    });
    expect(r(780, { escritorio: true }).motivoNoSubtitulo).toBe(false);
    expect(r(779).motivoNoSubtitulo).toBe(false);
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
    const tudo = r(0, { escritorio: true, painelAberto: false });
    const { subtitulo, ...degraus } = tudo;
    expect(subtitulo).toBe(true);
    expect(Object.values(degraus).every(v => v === false)).toBe(true);
  });
});
