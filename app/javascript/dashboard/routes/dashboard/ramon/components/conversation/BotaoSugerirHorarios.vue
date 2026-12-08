<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useMapGetter } from 'dashboard/composables/store';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import LeadsAPI from 'dashboard/api/leads';
import NextButton from 'dashboard/components-next/button/Button.vue';
import { CAIXA_ACAO, CAIXA_ICONE } from '../../helpers/ui';

defineProps({ comRotulo: { type: Boolean, default: false } });

// "Sugerir horários" na caixa de resposta: rascunho com os horários livres do Closer do lead.
// Só aparece quando a conversa tem lead; quem revisa e envia é a pessoa.
defineOptions({ name: 'BotaoSugerirHorarios' });

// texto aprovado pelo Eduardo (16/10)
const montarRascunho = texto =>
  `Posso te atender em: ${texto}. Qual fica melhor pra você?`;

const { t } = useI18n();
const currentChat = useMapGetter('getSelectedChat');
const leadByConv = useMapGetter('leads/getLeadByConversationId');
const lead = computed(() =>
  currentChat.value?.id
    ? leadByConv.value(Number(currentChat.value.id))
    : undefined
);
const loading = ref(false);

const sugerir = async () => {
  if (loading.value) return;
  loading.value = true;
  try {
    const { data } = await LeadsAPI.horariosLivres(lead.value.id);
    if (!data.texto) {
      useAlert(t('RAMON.AGENDA.SEM_HORARIOS'));
      return;
    }
    emitter.emit(
      BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR,
      montarRascunho(data.texto)
    );
  } catch (error) {
    useAlert(t('RAMON.AGENDA.ERRO'));
  } finally {
    loading.value = false;
  }
};
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <div v-if="lead" class="contents">
    <span
      data-testid="caixa-divisor"
      aria-hidden="true"
      class="mx-1 h-4 w-px bg-n-weak"
    />
    <NextButton
      v-tooltip.top-end="$t('RAMON.AGENDA.SUGERIR_HORARIOS')"
      data-testid="sugerir-horarios"
      ghost
      slate
      sm
      :class="comRotulo ? CAIXA_ACAO : CAIXA_ICONE"
      :label="comRotulo ? t('RAMON.AGENDA.SUGERIR_HORARIOS') : undefined"
      :aria-label="t('RAMON.AGENDA.SUGERIR_HORARIOS')"
      :is-loading="loading"
      @click="sugerir"
    >
      <template #icon>
        <span class="i-lucide-calendar-clock size-4 text-n-slate-10" />
      </template>
    </NextButton>
  </div>
</template>
