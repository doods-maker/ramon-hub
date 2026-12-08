import { describe, expect, it } from 'vitest';
import { canalDaCaixa } from '../canal';

const t = k => k;

describe('canalDaCaixa', () => {
  it('caixa WhatsApp: "WhatsApp · nome"', () => {
    expect(
      canalDaCaixa({ channel_type: 'Channel::Whatsapp', name: 'Escritório' }, t)
    ).toBe('RAMON.LEAD_PANEL.CANAL_WHATSAPP · Escritório');
  });

  it('caixa de outro canal: só o nome', () => {
    expect(
      canalDaCaixa({ channel_type: 'Channel::Email', name: 'Contato' }, t)
    ).toBe('Contato');
  });

  it('sem caixa: vazio', () => {
    expect(canalDaCaixa(undefined, t)).toBe('');
  });
});
