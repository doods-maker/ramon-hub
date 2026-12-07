import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ref } from 'vue';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';
import { useConteudoIndice } from '../useConteudoIndice';

vi.mock('dashboard/api/ramonConteudo', () => ({ default: { get: vi.fn() } }));

describe('useConteudoIndice', () => {
  beforeEach(() => vi.clearAllMocks());

  it('pendente: sem token e sem status (falha fechado)', () => {
    RamonConteudoAPI.get.mockReturnValue(new Promise(() => {}));
    const c = useConteudoIndice(ref({ tipo: 'peca', id: 5 }));
    c.carregar();
    expect(c.tokenIg.value).toBe(false);
    expect(c.tentou.value).toBe(true);
    expect(c.statusDoAlvo.value).toBe('');
  });

  it('rejeitado: continua sem token', async () => {
    RamonConteudoAPI.get.mockRejectedValue(new Error('x'));
    const c = useConteudoIndice(ref({ tipo: 'peca', id: 5 }));
    await c.carregar();
    expect(c.tokenIg.value).toBe(false);
    expect(c.tentou.value).toBe(true);
  });

  it('sucesso: token real e status do alvo (só para peça)', async () => {
    RamonConteudoAPI.get.mockResolvedValue({
      data: { token_ig: true, payload: [{ id: 5, status: 'montado' }] },
    });
    const alvo = ref({ tipo: 'peca', id: 5 });
    const c = useConteudoIndice(alvo);
    await c.carregar();
    expect(c.tokenIg.value).toBe(true);
    expect(c.statusDoAlvo.value).toBe('montado');
    alvo.value = { tipo: 'slot', id: 5 };
    expect(c.statusDoAlvo.value).toBe('');
  });

  it('receber (vindo do Quadro) atualiza o estado', () => {
    const c = useConteudoIndice(ref({ tipo: 'peca', id: 5 }));
    c.receber({ tokenIg: false, status: { 5: 'agendado' } });
    expect(c.tentou.value).toBe(true);
    expect(c.statusDoAlvo.value).toBe('agendado');
  });
});
