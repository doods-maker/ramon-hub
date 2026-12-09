import { ref } from 'vue';

// Texto da busca da lista de conversas (CV-16): o campo (BuscaDaLista) escreve e a lista (ChatList) filtra
// as conversas já carregadas. Enter continua indo à busca completa.
// ponytail: estado de módulo, um por aba; o campo mostra o mesmo texto ao trocar de caixa.
const texto = ref('');

export const useBuscaDaLista = () => ({ texto });
