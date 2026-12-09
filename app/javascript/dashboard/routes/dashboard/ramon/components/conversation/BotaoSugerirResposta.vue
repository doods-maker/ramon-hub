<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import RamonCopilotAPI from 'dashboard/api/ramonCopilot';
import NextButton from 'dashboard/components-next/button/Button.vue';
import { CAIXA_ICONE } from '../../helpers/ui';
import { useAcaoDaCaixa } from '../../composables/useAcaoDaCaixa';

// "Sugerir resposta" do copiloto na barra da caixa de resposta, ao lado do "Sugerir horários" (CV-07).
// Só aparece quando a conversa tem lead; o texto cai no editor e quem revisa e envia é a pessoa.
// ponytail: sempre só o ícone (nome no tooltip e no aria-label): com os dois rótulos a linha não cabe em 528;
// ganhar rótulo próprio pede um degrau novo no degrausDaCaixa.
defineOptions({ name: 'BotaoSugerirResposta' });

const { t } = useI18n();
const { currentChat, lead } = useAcaoDaCaixa();
const loading = ref(false);

const sugerir = async () => {
  if (loading.value) return;
  loading.value = true;
  try {
    const { data } = await RamonCopilotAPI.generate(
      currentChat.value.id,
      'draft'
    );
    emitter.emit(BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR, data.content);
    useAlert(t('RAMON.COPILOT.DRAFT_READY'));
  } catch (error) {
    useAlert(error?.response?.data?.error || t('RAMON.COPILOT.ERROR'));
  } finally {
    loading.value = false;
  }
};
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <div v-if="lead" class="contents">
    <NextButton
      v-tooltip.top-end="t('RAMON.COPILOT.SUGGEST')"
      data-testid="copilot-suggest"
      ghost
      slate
      sm
      :class="CAIXA_ICONE"
      :aria-label="t('RAMON.COPILOT.SUGGEST')"
      :is-loading="loading"
      @click="sugerir"
    >
      <template #icon>
        <span class="i-lucide-sparkles size-4 text-n-slate-10" />
      </template>
    </NextButton>
  </div>
</template>
