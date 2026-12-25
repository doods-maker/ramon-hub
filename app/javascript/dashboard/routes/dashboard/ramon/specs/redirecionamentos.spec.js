import { createRouter, createMemoryHistory } from 'vue-router';
import { routes } from '../ramon.routes';

// Radar, Pós-venda e Validação viraram filas do Funil (25/12/2026): favoritos, links e
// notificações antigas continuam chegando, na conta certa.
describe('rotas antigas que viraram fila do Funil', () => {
  it.each([
    ['ramon_radar', 'radar', 'prescrevendo'],
    ['ramon_pos_venda', 'pos-venda', 'falta_documento'],
    ['ramon_validacao_apto', 'validacao-apto', 'para_validar'],
  ])('%s abre a fila', (name, caminho, fila) => {
    const router = createRouter({ history: createMemoryHistory(), routes });
    const destino = router.resolve({ name, params: { accountId: 7 } });
    expect(destino.path).toBe(`/app/accounts/7/ramon/${caminho}`);
    const { redirect } = destino.matched[0];
    expect(redirect(destino)).toEqual({
      name: 'ramon_funil',
      params: { accountId: '7' },
      query: { fila },
    });
  });
});
