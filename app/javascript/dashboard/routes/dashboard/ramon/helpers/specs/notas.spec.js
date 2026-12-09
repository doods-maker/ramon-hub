import { chaveDaOrigem, rascunhoDoLead } from '../notas';

describe('notas (CV-10)', () => {
  it('origem → chave do i18n; sem origem é do lead', () => {
    expect(chaveDaOrigem({ origem: 'conversa' })).toBe(
      'RAMON.LEAD_PANEL.NOTES.ORIGEM.CONVERSA'
    );
    expect(chaveDaOrigem({ origem: 'lead' })).toBe(
      'RAMON.LEAD_PANEL.NOTES.ORIGEM.LEAD'
    );
    expect(chaveDaOrigem({})).toBe('RAMON.LEAD_PANEL.NOTES.ORIGEM.LEAD');
  });

  it('só a nota-rascunho do lead ganha "Usar no editor"', () => {
    const corpo = 'RASCUNHO (revisar antes de enviar) — retomada nº 1:\nOi';
    expect(rascunhoDoLead({ body: corpo })).toBe(true);
    expect(rascunhoDoLead({ body: corpo, origem: 'conversa' })).toBe(false);
    expect(rascunhoDoLead({ body: 'nota comum' })).toBe(false);
  });
});
