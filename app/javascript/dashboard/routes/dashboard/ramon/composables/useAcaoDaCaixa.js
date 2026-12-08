import { computed } from 'vue';
import { useMapGetter } from 'dashboard/composables/store';

// Quando a caixa de resposta tem ação própria: "Sugerir horários" (conversa com lead) e
// "Andamento" (caixa do escritório). O divisor da linha só existe se houver alguma.
export function useAcaoDaCaixa() {
  const currentChat = useMapGetter('getSelectedChat');
  const leadByConv = useMapGetter('leads/getLeadByConversationId');
  const inboxGetter = useMapGetter('inboxes/getInbox');

  const lead = computed(() =>
    currentChat.value?.id
      ? leadByConv.value(Number(currentChat.value.id))
      : undefined
  );
  const escritorio = computed(
    () => !!inboxGetter.value(currentChat.value?.inbox_id)?.portaria_enabled
  );
  const temAcao = computed(() => !!lead.value || escritorio.value);

  return { currentChat, lead, escritorio, temAcao };
}
