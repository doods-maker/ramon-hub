// Rascunhos da IA na Visão geral: o número que decide se a IA responde sozinha (IA-09) e o rascunho
// que errou virando caso de teste (IA-08).

const AVALIADOS = ['igual', 'editado', 'descartado'];

// Régua da D7 (o mesmo cartão "% enviado sem edição" do Metabase): enviados sem edição ÷ rascunhos que
// a equipe usou ou jogou fora. Pendente e sem resposta ainda não dizem nada. Sem avaliado, null.
// Quantos rascunhos a equipe avaliou (usou como veio, editou ou jogou fora).
export const avaliados = (rascunhos = {}) =>
  AVALIADOS.reduce((soma, chave) => soma + (rascunhos[chave] ?? 0), 0);

export const aproveitamento = (rascunhos = {}) => {
  const total = avaliados(rascunhos);
  if (!total) return null;
  return Math.round((100 * (rascunhos.igual ?? 0)) / total);
};

// Caso de teste novo (sem id) para o formulário dos Casos: a fala do cliente é a fala do caso, e o que
// a equipe enviou no lugar do rascunho vira o critério de resposta boa. Os textos já chegam mascarados do
// servidor (LGPD); a conversa de origem vai junto para a eliminação do titular apagar o caso.
export const casoDoRascunho = (item, t) => ({
  conversation_id: item.conversation_id,
  titulo: t('INTEL.RASCUNHOS.CASO_TITULO', { id: item.conversa_display_id }),
  grupo: t('INTEL.RASCUNHOS.CASO_GRUPO'),
  ativo: true,
  mensagens: [{ role: 'user', content: item.fala_cliente || '' }],
  criterios: {
    rubrica: t('INTEL.RASCUNHOS.CASO_RUBRICA', {
      enviada: item.enviada || '',
      rascunho: item.rascunho || '',
    }),
  },
});
