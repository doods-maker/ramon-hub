import { quandoAdiada, rotulosAdiar, aparenciaDoStatus } from '../cabecalho';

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
