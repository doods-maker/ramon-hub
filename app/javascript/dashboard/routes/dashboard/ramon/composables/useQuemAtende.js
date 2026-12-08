import { computed } from 'vue';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { TOM } from '../helpers/ui';

// Quem atende a conversa aberta agora (decisão Eduardo 20/10): uma pessoa (responsável da conversa), a IA (conversa
// pendente) ou ninguém (aberta sem responsável = fila da equipe, IA parada). Usado no botão da IA e na faixa do painel.
// pausaServidor: lead em Perdido também cala a IA (o servidor responde pausa = 'pausada').
// ponto: bolinha do chip da conversa (cor só ali, a pele do chip é neutra).
// chip/chipEscritorio: rótulo do chip (pessoa usa o primeiro nome).
export const ESTADOS = {
  ia: {
    tom: 'teal',
    icone: 'i-lucide-bot',
    ponto: 'bg-n-ia',
    chip: 'RAMON.IA_CONVERSA.CHIP.IA',
    chipEscritorio: 'RAMON.IA_CONVERSA.CHIP.IA_ANDAMENTO',
  },
  rascunho: {
    tom: 'amber',
    icone: 'i-lucide-file-pen-line',
    ponto: 'bg-[rgb(var(--ramon-atencao-texto))]',
    chip: 'RAMON.IA_CONVERSA.CHIP.RASCUNHO',
  },
  pausada: {
    tom: 'slate',
    icone: 'i-lucide-circle-pause',
    ponto: 'bg-n-slate-10',
    chip: 'RAMON.IA_CONVERSA.CHIP.PAUSADA',
  },
  pessoa: { tom: 'blue', icone: 'i-lucide-user-round', ponto: 'bg-n-brand' },
  equipe: {
    tom: 'ruby',
    icone: 'i-lucide-users',
    ponto: 'bg-[rgb(var(--ramon-perigo-texto))]',
    chip: 'RAMON.IA_CONVERSA.CHIP.EQUIPE',
  },
};

// Regra pura (a lista de conversas lê a mesma): pessoa > pausa > equipe (não pendente) > rascunho/ia.
export const estadoQuemAtende = (chat, pausaServidor = null) => {
  if (chat?.meta?.assignee?.name) return 'pessoa';
  const pausa = chat?.custom_attributes?.ia_pausa || null;
  if (pausa === 'pausada' || pausaServidor === 'pausada') return 'pausada';
  if (chat?.status !== 'pending') return 'equipe';
  return pausa === 'rascunho' ? 'rascunho' : 'ia';
};

export function useQuemAtende(pausaServidor = computed(() => null)) {
  const store = useStore();
  const chat = useMapGetter('getSelectedChat');

  const pausa = computed(() => chat.value?.custom_attributes?.ia_pausa || null);
  const pessoa = computed(() => chat.value?.meta?.assignee?.name || null);
  const estado = computed(() =>
    estadoQuemAtende(chat.value, pausaServidor.value)
  );
  const visual = computed(() => ({
    ...ESTADOS[estado.value],
    classe: TOM[ESTADOS[estado.value].tom],
  }));
  // IA parada por pessoa, pausa ou fila da equipe: dá pra devolver.
  const podeDevolver = computed(() =>
    ['pessoa', 'pausada', 'equipe'].includes(estado.value)
  );

  // Devolver à IA: tira o responsável, a pausa e põe a conversa de volta na fila da IA (pendente).
  const devolver = async () => {
    const id = chat.value.id;
    if (pessoa.value)
      await store.dispatch('assignAgent', { conversationId: id, agentId: 0 });
    if (pausa.value) {
      const { ia_pausa: _antes, ...resto } = chat.value.custom_attributes || {};
      await store.dispatch('updateCustomAttributes', {
        conversationId: id,
        customAttributes: resto,
      });
    }
    if (chat.value?.status !== 'pending')
      await store.dispatch('toggleStatus', {
        conversationId: id,
        status: 'pending',
      });
  };

  return { chat, pausa, pessoa, estado, visual, podeDevolver, devolver };
}
