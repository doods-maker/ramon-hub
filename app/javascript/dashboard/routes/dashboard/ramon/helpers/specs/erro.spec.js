import { erroAoSalvarLead } from '../erro';

const t = k => k;
const falha = (status, data) => ({ response: { status, data } });

describe('erroAoSalvarLead', () => {
  it('401 da LeadPolicy ({ error }) = lead de outro vendedor', () => {
    expect(
      erroAoSalvarLead(
        falha(401, { error: 'You are not authorized to do this action' }),
        t
      )
    ).toBe('RAMON.FUNIL.OUTRO_VENDEDOR');
  });

  it('401 de sessão expirada ({ errors: [...] }) fica com a mensagem genérica', () => {
    expect(
      erroAoSalvarLead(
        falha(401, {
          errors: ['You need to sign in or sign up before continuing.'],
        }),
        t
      )
    ).toBe('RAMON.FUNIL.SAVE_ERROR');
  });

  it('outra falha fica com a mensagem genérica', () => {
    expect(erroAoSalvarLead(new Error('rede'), t)).toBe(
      'RAMON.FUNIL.SAVE_ERROR'
    );
  });
});
