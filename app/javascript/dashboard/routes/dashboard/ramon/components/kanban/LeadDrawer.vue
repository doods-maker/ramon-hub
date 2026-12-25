<script setup>
import { computed, watch } from 'vue';
import { onKeyStroke } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import LeadsAPI from 'dashboard/api/leads';
import LeadPanelBody from 'dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue';
import Button from 'dashboard/components-next/button/Button.vue';

const emit = defineEmits(['openConversation']);
const store = useStore();
const getters = useStoreGetters();

const { t } = useI18n();
const lead = computed(() => getters['leads/getSelectedLead'].value);

// Busca o lead completo pelo id ao abrir: o índice do Kanban vem slim (sem
// custom_attributes) e o lead pode nem estar no quadro (ganho antigo, perdido
// da fila Prescrevendo, fora do filtro salvo — "Abrir lead" de outras telas, FU-01).
// Broadcasts seguem atualizando ao vivo por cima.
watch(
  () => getters['leads/getSelectedId'].value,
  async id => {
    if (!id) return;
    try {
      const { data } = await LeadsAPI.show(id);
      // Resposta atrasada com a gaveta já em outro lead: descarta.
      if (getters['leads/getSelectedId'].value !== id) return;
      store.dispatch('leads/hydrateSelected', data);
    } catch (e) {
      useAlert(t('RAMON.FUNIL.DRAWER_LOAD_ERROR'));
    }
  },
  { immediate: true }
);

const close = () => store.dispatch('leads/select', null);

const openConversation = id => {
  emit('openConversation', id);
};

// Esc em pilha: com o dock aberto por cima, o Esc é dele — a gaveta ignora.
onKeyStroke('Escape', () => {
  if (!getters['leads/getDockConversationId'].value) close();
});
</script>

<template>
  <Transition
    enter-active-class="transition duration-150"
    leave-active-class="transition duration-150"
    enter-from-class="opacity-0 translate-x-4"
    leave-to-class="opacity-0 translate-x-4"
  >
    <div v-if="lead" class="fixed inset-0 z-40 flex justify-end">
      <div
        class="absolute inset-0 bg-modal-backdrop-light dark:bg-modal-backdrop-dark"
        data-testid="drawer-overlay"
        @click="close"
      />
      <aside
        class="relative z-10 flex flex-col w-96 max-w-full h-full bg-n-solid-1 border-l border-n-weak shadow-xl"
      >
        <!-- corpo compartilhado com o painel da conversa (redesign 1f) -->
        <LeadPanelBody
          :lead="lead"
          context="drawer"
          @open-conversation="openConversation"
          @navigate="close"
        >
          <template #fechar>
            <Button
              v-tooltip.top="$t('RAMON.LEAD_PANEL.CLOSE')"
              :aria-label="$t('RAMON.LEAD_PANEL.CLOSE')"
              data-testid="drawer-close"
              sm
              ghost
              slate
              icon="i-lucide-x"
              @click="close"
            />
          </template>
        </LeadPanelBody>
      </aside>
    </div>
  </Transition>
</template>
