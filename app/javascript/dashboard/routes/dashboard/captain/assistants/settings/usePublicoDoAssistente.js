import { computed, onMounted, ref } from 'vue';
import AssistenteDaBancaAPI from 'dashboard/api/captain/assistenteDaBanca';

// I-CF4: público do assistente (lead = tem caixa conectada; equipe = só Testar e Copiloto) — muda o que os
// formulários mostram. Sem resposta do servidor vale "lead", que mostra tudo.
export const usePublicoDoAssistente = assistantId => {
  const cartoes = ref([]);
  onMounted(async () => {
    try {
      const { data } = await AssistenteDaBancaAPI.stats();
      cartoes.value = data.payload;
    } catch {
      cartoes.value = [];
    }
  });
  return computed(
    () =>
      cartoes.value.find(({ id }) => id === assistantId.value)?.publico ||
      'lead'
  );
};
