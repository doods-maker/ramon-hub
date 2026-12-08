import { ref } from 'vue';

// Conversas cujo lead foi descartado no painel ("Não é lead"): o painel volta ao
// ContactPanel e o cabeçalho não recria o lead nem mostra a etapa. Uma fonte só
// para os dois (antes era um Set local do ConversationSidebar).
// ponytail: em memória, some ao recarregar a página (como antes, não persiste).
const descartadas = ref(new Set());

export const useDescarteDoLead = () => ({
  descartada: id => descartadas.value.has(id),
  descartar: id => {
    descartadas.value.add(id);
  },
});
