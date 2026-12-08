<script setup>
// Segmentado "Responder | Nota privada" da caixa de resposta (6.1.7, P07).
// Substitui o EditorModeToggle; a regra de "nota forçada" é a mesma dele.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { REPLY_EDITOR_MODES } from 'dashboard/components/widgets/WootWriter/constants';
import {
  CAIXA_NOTA_TRILHO,
  FOCO_ANEL,
  SOMBRA_XS,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';

const props = defineProps({
  mode: { type: String, default: REPLY_EDITOR_MODES.REPLY },
  disabled: { type: Boolean, default: false },
  isReplyRestricted: { type: Boolean, default: false },
});

const emit = defineEmits(['escolher']);
const { t } = useI18n();

const isPrivate = computed(
  () => props.isReplyRestricted || props.mode === REPLY_EDITOR_MODES.NOTE
);

const BASE = `inline-flex items-center gap-1 rounded-md px-3 text-xs disabled:cursor-not-allowed ${FOCO_ANEL}`;
const ATIVO = `font-semibold text-n-slate-12 bg-n-solid-1 dark:bg-n-alpha-2 ${SOMBRA_XS}`;

const classeBotao = ativo => {
  if (ativo) return `${BASE} ${ATIVO}`;
  return `${BASE} ${isPrivate.value ? 'text-n-slate-12' : 'text-n-slate-11 enabled:hover:text-n-slate-12'} font-medium`;
};
</script>

<template>
  <div
    role="group"
    data-testid="caixa-modo"
    :aria-label="t('RAMON.CAIXA.TIPO')"
    class="flex h-7 gap-0.5 rounded-lg p-0.5"
    :class="isPrivate ? CAIXA_NOTA_TRILHO : 'bg-n-sunken'"
  >
    <button
      type="button"
      :class="classeBotao(!isPrivate)"
      :aria-pressed="!isPrivate"
      :disabled="disabled || isReplyRestricted"
      @click="emit('escolher', REPLY_EDITOR_MODES.REPLY)"
    >
      {{ t('RAMON.CAIXA.RESPONDER') }}
    </button>
    <button
      type="button"
      :class="classeBotao(isPrivate)"
      :aria-pressed="isPrivate"
      :disabled="disabled"
      @click="emit('escolher', REPLY_EDITOR_MODES.NOTE)"
    >
      <span class="i-lucide-lock size-3" />
      {{ t('RAMON.NOTA_PRIVADA_ROTULO') }}
    </button>
  </div>
</template>
