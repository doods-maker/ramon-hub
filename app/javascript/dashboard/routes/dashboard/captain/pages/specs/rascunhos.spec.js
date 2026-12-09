import { aproveitamento, casoDoRascunho } from '../rascunhos';

describe('aproveitamento dos rascunhos (régua da D7, IA-09)', () => {
  it('é o % enviado sem edição entre os avaliados (igual + editado + descartado)', () => {
    expect(
      aproveitamento({
        igual: 31,
        editado: 6,
        descartado: 3,
        pendente: 9,
        sem_resposta: 4,
      })
    ).toBe(78);
  });

  it('sem nenhum avaliado não inventa número', () => {
    expect(aproveitamento({ pendente: 2 })).toBeNull();
    expect(aproveitamento({})).toBeNull();
  });
});

describe('casoDoRascunho (IA-08)', () => {
  const t = (chave, params) => `${chave} ${JSON.stringify(params || {})}`;

  it('a fala do cliente vira a fala do caso e o que a equipe enviou entra no critério', () => {
    const caso = casoDoRascunho(
      {
        conversa_display_id: 482,
        fala_cliente: 'Quero saber do auxílio',
        rascunho: 'Pode mandar o laudo',
        enviada: 'Pode mandar o laudo e a CTPS',
      },
      t
    );

    expect(caso.id).toBeUndefined();
    expect(caso.ativo).toBe(true);
    expect(caso.mensagens).toEqual([
      { role: 'user', content: 'Quero saber do auxílio' },
    ]);
    expect(caso.titulo).toContain('482');
    expect(caso.criterios.rubrica).toContain('Pode mandar o laudo e a CTPS');
  });
});
