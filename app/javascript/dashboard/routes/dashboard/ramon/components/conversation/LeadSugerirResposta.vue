<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import RamonCopilotAPI from 'dashboard/api/ramonCopilot';
import { BOTAO_SEC_28 } from '../../helpers/ui';

// "Sugerir resposta" do copiloto, na linha de ações do cabeçalho do painel.
// Pele: secundário de 28 do kit (BOTAO_SEC_28).
const props = defineProps({
  conversationId: { type: [Number, String], required: true },
});
defineOptions({ name: 'LeadSugerirResposta' });

const { t } = useI18n();
const loading = ref(false);

const sugerir = async () => {
  if (loading.value) return;
  loading.value = true;
  try {
    const { data } = await RamonCopilotAPI.generate(
      props.conversationId,
      'draft'
    );
    // Cai como rascunho no editor de resposta (ReplyBox escuta este evento);
    // nada é enviado — quem envia é o Eduardo.
    emitter.emit(BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR, data.content);
    useAlert(t('RAMON.COPILOT.DRAFT_READY'));
  } catch (error) {
    useAlert(error?.response?.data?.error || t('RAMON.COPILOT.ERROR'));
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <button
    type="button"
    data-testid="copilot-suggest"
    :class="BOTAO_SEC_28"
    :disabled="loading"
    @click="sugerir"
  >
    <span class="i-lucide-sparkles size-3.5" aria-hidden="true" />
    {{ loading ? $t('RAMON.COPILOT.WORKING') : $t('RAMON.COPILOT.SUGGEST') }}
  </button>
</template>
