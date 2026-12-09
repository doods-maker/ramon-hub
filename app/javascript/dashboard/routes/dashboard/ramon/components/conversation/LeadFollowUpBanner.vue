<script setup>
import { computed, provide, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useIntervalFn } from '@vueuse/core';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { usePainelLead } from '../../composables/usePainelLead';
import { prazoDaConversa } from '../../helpers/listaConversas';
import { AVISO_TEXTO, BOTAO_CABECALHO } from '../../helpers/ui';
import SeloPrazo from './SeloPrazo.vue';

defineProps({
  // abaixo de 980 (recolhimento.bannerCompacto): só o ícone (texto no aria-label e no title)
  compacto: { type: Boolean, default: false },
});

defineOptions({ name: 'LeadFollowUpBanner' });

const { t } = useI18n();
const store = useStore();
// Mesmo efeito do LeadPanelToggle: abre e fecha o painel do lead.
const { alternar: alternarPainel } = usePainelLead();

const currentChat = useMapGetter('getSelectedChat');
const leadByConv = useMapGetter('leads/getLeadByConversationId');

const conversationId = computed(() => currentChat.value?.id ?? null);
// Lead achado por contato (fallback do peek) não casa com o getter por
// conversa — guardamos o retorno pra ele também acender o banner.
const peeked = ref(null);
const lead = computed(() => {
  const byConv = conversationId.value
    ? leadByConv.value(Number(conversationId.value))
    : undefined;
  return byConv || peeked.value || undefined;
});

// Consulta somente-leitura: nunca cria lead pra conversa fora do funil.
// Watch pelo id, não pelo objeto; falha na busca só silencia o banner.
watch(
  conversationId,
  async id => {
    peeked.value = null;
    if (!id || lead.value) return;
    try {
      const result = await store.dispatch('leads/peekForConversation', {
        conversationId: Number(id),
      });
      // guard contra resposta atrasada após troca de conversa
      if (conversationId.value === id) peeked.value = result;
    } catch (e) {
      // conversa sem lead: o banner simplesmente não aparece
    }
  },
  { immediate: true }
);

// Dias parado na etapa (mesma conta do LeadCard); null sem data.
const stalledDays = computed(() => {
  const entered = lead.value?.stage_entered_at;
  if (!entered) return null;
  const diff = Date.now() - new Date(entered).getTime();
  if (Number.isNaN(diff)) return null;
  return Math.max(0, Math.floor(diff / 86400000));
});

const label = computed(() => {
  const parts = [];
  if (lead.value?.stalled)
    parts.push(
      t('RAMON.FOLLOW_UP.BANNER_STALLED', { days: stalledDays.value ?? 0 })
    );
  const count = Number(lead.value?.follow_up_count) || 0;
  if (count > 0) parts.push(t('RAMON.FOLLOW_UP.BANNER_RETRIES', { count }));
  return parts.join(' · ');
});

// Prazo da 1ª resposta: a mesma regra (só aberta, até 24 h) e o mesmo selo da lista. O relógio de 1 s só anda
// enquanto há prazo; o selo lê o "agora" daqui (o nome do provide é o da lista). O corte de 24 h usa o mesmo
// relógio; parado, o "agora" velho só pode manter o selo, e o resume atualiza na hora (immediateCallback).
const inboxGetter = useMapGetter('inboxes/getInbox');
const agora = ref(Date.now());
const prazoEm = computed(() =>
  prazoDaConversa(
    currentChat.value,
    inboxGetter.value(currentChat.value?.inbox_id),
    agora.value
  )
);
const relogio = useIntervalFn(
  () => {
    agora.value = Date.now();
  },
  1000,
  { immediate: false, immediateCallback: true }
);
watch(prazoEm, prazo => (prazo ? relogio.resume() : relogio.pause()), {
  immediate: true,
});
provide('agoraDaLista', agora);
</script>

<template>
  <span
    v-if="label || prazoEm"
    class="hidden sm:inline-flex items-center gap-1.5"
  >
    <SeloPrazo v-if="prazoEm" :prazo-em="prazoEm" />
    <!-- botão do topo como os outros (BOTAO_CABECALHO); o âmbar fica só no ícone -->
    <button
      v-if="label"
      type="button"
      data-testid="lead-follow-up-banner"
      :title="label"
      :aria-label="label"
      :class="[
        BOTAO_CABECALHO,
        compacto ? 'w-8 justify-center !px-0' : 'max-w-48',
      ]"
      @click="alternarPainel"
    >
      <span class="i-lucide-history size-4 shrink-0" :class="AVISO_TEXTO" />
      <span v-if="!compacto" class="truncate">{{ label }}</span>
    </button>
  </span>
</template>
