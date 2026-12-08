import { MODELOS } from '../modelos';
import { validar } from '../validar';
import { deVueFlow, paraVueFlow } from '../fluxo';

describe('modelos prontos', () => {
  it('são os 5 da B2, com "em branco" primeiro', () => {
    expect(MODELOS.map(m => m.chave)).toEqual([
      'branco',
      'pos_contrato',
      'fora_do_horario',
      'rodar_na_mao',
      'lead_ganho',
    ]);
  });

  it.each(MODELOS.map(m => [m.chave, m]))(
    '%s publica sem erro e reabre idêntico',
    (_chave, modelo) => {
      expect(validar(modelo.desenho)).toEqual([]);
      const { nodes, edges } = paraVueFlow(modelo.desenho);
      const { nos, setas } = deVueFlow(nodes, edges);
      const semPos = l => l.map(({ posicao, ...n }) => n);
      expect(semPos(nos)).toEqual(semPos(modelo.desenho.nos));
      expect(setas).toEqual(modelo.desenho.setas);
    }
  );

  it('todo texto ao cliente é rascunho_texto (nunca envio)', () => {
    const tipos = MODELOS.flatMap(m => m.desenho.nos.map(n => n.tipo));
    expect(tipos).not.toContain('acao_chatwoot');
    expect(tipos).not.toContain('webhook');
  });

  it('Pós-contrato: contrato assinado → … → se documentos completos, senão rascunho da IA + push', () => {
    const { desenho } = MODELOS.find(m => m.chave === 'pos_contrato');
    expect(desenho.nos[0].config).toEqual({
      tipo: 'contrato_assinado',
      cancelar_se_sair_da_etapa: false,
    });
    const se = desenho.nos.find(n => n.tipo === 'se');
    expect(se.config.condicoes).toEqual([
      { campo: 'documentos_completos', operador: 'igual', valor: 'sim' },
    ]);
    const nao = desenho.setas.find(s => s.de === se.id && s.saida === 'nao');
    expect(desenho.nos.find(n => n.id === nao.para).tipo).toBe('rascunho_ia');
    const sim = desenho.setas.find(s => s.de === se.id && s.saida === 'sim');
    expect(desenho.nos.find(n => n.id === sim.para).tipo).toBe('avisar_sino');
  });
});
