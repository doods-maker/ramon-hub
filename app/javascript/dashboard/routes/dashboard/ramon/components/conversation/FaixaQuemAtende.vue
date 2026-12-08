<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import Button from 'dashboard/components-next/button/Button.vue';
import AvatarIniciais from '../AvatarIniciais.vue';
import { useQuemAtende } from '../../composables/useQuemAtende';

const emit = defineEmits(['agindo']);
// Valor da linha Atendente do painel do lead (conversa): quem atende agora — a IA, uma pessoa ou ninguém — e o atalho
// Devolver à IA / Assumir (o mesmo do botão da IA no cabeçalho).
defineOptions({ name: 'FaixaQuemAtende' });
const { t } = useI18n();
const store = useStore();
const currentUser = useMapGetter('getCurrentUser');
const { chat, pessoa, estado, podeDevolver, devolver } = useQuemAtende();
const ocupado = ref(false);

const texto = computed(() =>
  estado.value === 'pessoa'
    ? pessoa.value
    : t(`RAMON.LEAD_PANEL.ATENDENTE.${estado.value}`)
);

const agir = async acao => {
  if (ocupado.value) return;
  emit('agindo');
  ocupado.value = true;
  try {
    await acao();
  } finally {
    ocupado.value = false;
  }
};

// Assumir: atribui a mim, pausa a IA e abre a conversa (igual ao botão da IA).
const assumir = async () => {
  const id = chat.value.id;
  await store.dispatch('assignAgent', {
    conversationId: id,
    agentId: currentUser.value.id,
  });
  await store.dispatch('updateCustomAttributes', {
    conversationId: id,
    customAttributes: {
      ...(chat.value.custom_attributes || {}),
      ia_pausa: 'pausada',
    },
  });
  if (chat.value?.status === 'pending')
    await store.dispatch('toggleStatus', {
      conversationId: id,
      status: 'open',
    });
};
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <span
    v-if="chat?.id"
    data-testid="faixa-quem-atende"
    :data-estado="estado"
    class="flex min-w-0 items-center gap-1.5"
  >
    <span v-if="estado === 'equipe'" class="truncate text-n-slate-10">
      {{ t('RAMON.LEAD_PANEL.VAZIO.ATENDENTE') }}
    </span>
    <template v-else>
      <AvatarIniciais
        :nome="estado === 'pessoa' ? pessoa : 'IA'"
        :tipo="estado === 'pessoa' ? 'pessoa' : 'ia'"
        :tamanho="20"
        class="shrink-0"
      />
      <span class="truncate">{{ texto }}</span>
    </template>
    <span class="shrink-0 text-n-slate-10" aria-hidden="true">·</span>
    <Button
      v-if="podeDevolver"
      data-testid="faixa-devolver"
      link
      xs
      class="shrink-0 !text-n-blue-11 hover:underline"
      :label="t('RAMON.IA_CONVERSA.DEVOLVER')"
      :disabled="ocupado"
      @click.stop="agir(devolver)"
    />
    <Button
      v-else
      data-testid="faixa-assumir"
      link
      xs
      class="shrink-0 !text-n-blue-11 hover:underline"
      :label="t('RAMON.IA_CONVERSA.ASSUMIR')"
      :disabled="ocupado"
      @click.stop="agir(assumir)"
    />
  </span>
</template>
