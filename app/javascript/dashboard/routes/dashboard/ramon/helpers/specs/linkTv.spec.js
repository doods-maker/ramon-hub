import {
  esquecerTokenTv,
  pegarTokenTv,
  semTokenTv,
  tokenDoHash,
} from '../linkTv';

describe('linkTv', () => {
  it('lê o token do fragmento #t=', () => {
    expect(tokenDoHash('#t=abc-_123')).toBe('abc-_123');
    expect(tokenDoHash('')).toBe('');
    expect(tokenDoHash('#outra=1')).toBe('');
  });

  it('tira o token de uma URL antes de ir ao Sentry', () => {
    expect(semTokenTv('https://hub.test/app/tv#t=abc-_123')).toBe(
      'https://hub.test/app/tv'
    );
    expect(semTokenTv('/app/accounts/1/funil')).toBe('/app/accounts/1/funil');
  });

  it('pegarTokenTv: do #t= guarda e limpa a barra; sem #t= usa o guardado; esquecer apaga', () => {
    localStorage.clear();
    window.history.replaceState(null, '', '/app/tv?x=1#t=tok-1');
    expect(pegarTokenTv()).toBe('tok-1');
    expect(window.location.hash).toBe('');
    expect(window.location.search).toBe('?x=1');
    expect(pegarTokenTv()).toBe('tok-1'); // F5
    esquecerTokenTv();
    expect(pegarTokenTv()).toBe('');
  });
});
