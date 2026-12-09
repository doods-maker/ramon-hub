<script setup>
import { computed, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useMapGetter } from 'dashboard/composables/store';
import { useQuemAtende } from '../../composables/useQuemAtende';
import { DICA_INVERTIDA, FOCO_ANEL } from '../../helpers/ui';
import { ehEscritorio } from '../../helpers/escritorio';

defineProps({
  // Conversa >= 640 (caixa >= 608): mostra "Manter a IA" ao lado do ícone.
  comRotulo: { type: Boolean, default: false },
});
// Intervenção pontual (decisão Eduardo 20/10): com a IA na conversa, a mensagem da equipe pode sair SEM tirar a IA
// (content_attributes.ramon_manter_ia — Enterprise::Message não abre a conversa). Padrão: ligada quando a IA atende
// sozinha, desligada no Só rascunho (lá o rascunho ajuda o humano a assumir). Não fica lembrada: volta ao padrão a cada
// conversa/estado.
const manter = defineModel({ type: Boolean, default: false });
defineOptions({ name: 'ChaveManterIa' });
const idDica = useId();
const { t } = useI18n();
const { chat, estado } = useQuemAtende();

// Caixa do escritório (portaria): mensagem de pessoa para a IA de vez (backend ignora ramon_manter_ia) — sem a opção.
const inboxGetter = useMapGetter('inboxes/getInbox');
const escritorio = computed(() =>
  ehEscritorio(inboxGetter.value(chat.value?.inbox_id))
);
const visivel = computed(
  () => !escritorio.value && ['ia', 'rascunho'].includes(estado.value)
);

watch(
  () => [chat.value?.id, estado.value, escritorio.value],
  () => {
    manter.value = estado.value === 'ia' && !escritorio.value;
  },
  { immediate: true }
);
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <div
    v-if="visivel"
    data-testid="chave-manter-ia"
    class="group relative me-1.5"
  >
    <button
      type="button"
      data-testid="chave-manter-ia-input"
      :aria-pressed="manter"
      :aria-label="t('RAMON.CAIXA.MANTER_IA_ARIA')"
      :aria-describedby="idDica"
      class="relative inline-flex h-7 items-center rounded-lg text-xs font-medium"
      :class="[
        FOCO_ANEL,
        comRotulo ? 'gap-1.5 ps-2 pe-[9px]' : 'w-7 justify-center',
        manter
          ? 'bg-n-alpha-2 text-n-slate-12'
          : 'text-n-slate-11 hover:bg-n-hover hover:text-n-slate-12',
      ]"
      @click="manter = !manter"
    >
      <span class="relative grid size-4 place-items-center">
        <i
          class="i-lucide-bot size-4"
          :class="manter ? 'text-n-slate-12' : 'text-n-slate-10'"
        />
        <span
          class="absolute -bottom-[5px] -right-1.5 grid size-3 place-items-center rounded-full p-[1.5px]"
          :class="
            manter
              ? 'bg-n-slate-12 text-n-solid-1'
              : 'bg-n-solid-1 text-n-slate-10'
          "
        >
          <i class="i-lucide-pin size-[9px]" />
        </span>
      </span>
      <span v-if="comRotulo">{{ t('RAMON.CAIXA.MANTER_IA_ROTULO') }}</span>
    </button>
    <span
      :id="idDica"
      role="tooltip"
      data-testid="chave-manter-ia-dica"
      class="pointer-events-none absolute bottom-full start-1/2 mb-2 hidden w-max max-w-[248px] -translate-x-1/2 group-focus-within:block group-hover:block"
      :class="DICA_INVERTIDA"
    >
      {{ t('RAMON.CAIXA.MANTER_IA_DICA') }}
      <small
        v-if="manter"
        class="mt-0.5 block text-xs font-normal opacity-[.72]"
      >
        {{ t('RAMON.CAIXA.MANTER_IA_LIGADO') }}
      </small>
      <span
        class="absolute start-1/2 top-full -mt-1 size-2 -translate-x-1/2 rotate-45 bg-n-slate-12"
      />
    </span>
  </div>
</template>
