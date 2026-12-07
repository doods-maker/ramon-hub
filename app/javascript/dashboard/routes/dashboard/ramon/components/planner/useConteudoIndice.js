// Índice do Conteúdo (token do IG + status das peças) que a gaveta do Planner precisa.
// Falha fechado: sem saber (busca pendente ou falha), assume sem token.
import { computed, ref } from 'vue';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';

// Único lugar que monta { tokenIg, status } a partir da resposta do índice.
export const indiceDe = data => ({
  tokenIg: data.token_ig !== false,
  status: Object.fromEntries(data.payload.map(p => [p.id, p.status])),
});

export const useConteudoIndice = alvo => {
  const estado = ref({ tentou: false, tokenIg: false, status: {} });
  const receber = indice => {
    estado.value = { tentou: true, ...indice };
  };
  const carregar = async () => {
    estado.value.tentou = true; // falha não repete a cada peça aberta; só no próximo `changed`
    try {
      const { data } = await RamonConteudoAPI.get();
      receber(indiceDe(data));
    } catch {
      // sem o índice: segue sem token e sem status (o painel carrega o status por conta própria)
    }
  };
  return {
    tokenIg: computed(() => estado.value.tokenIg),
    tentou: computed(() => estado.value.tentou),
    statusDoAlvo: computed(() =>
      alvo.value?.tipo === 'peca'
        ? estado.value.status[alvo.value.id] || ''
        : ''
    ),
    receber,
    carregar,
  };
};
