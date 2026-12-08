<script setup>
// "Limite por dia" do passo QUANDO: salva na hora (o Editor chama salvarSeguro), sem Publicar.
import { useId } from 'vue';
import { useI18n, I18nT } from 'vue-i18n';
import {
  AJUDA_CAMPO,
  CAMPO,
  ROTULO_CAMPO,
  TEXTO_META,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { valorDoLimite } from './fluxo';

const props = defineProps({
  limite: { type: Number, default: null },
  hoje: { type: Number, default: 0 },
});
const emit = defineEmits(['mudar']);
const K = 'CAPTAIN_RAMON.FLUXOS.LIMITE';
const { t } = useI18n();
const id = useId();

const mudou = event => {
  const valor = valorDoLimite(event.target.value);
  if (valor === undefined) event.target.value = props.limite ?? '';
  else emit('mudar', valor);
};
</script>

<template>
  <div>
    <label :for="id" :class="ROTULO_CAMPO">{{ t(`${K}.TITULO`) }}</label>
    <div class="mt-1.5 flex items-center gap-2 text-[13px] text-n-slate-11">
      <input
        :id="id"
        data-testid="limite-dia"
        type="number"
        min="1"
        :class="CAMPO"
        class="!w-[72px] text-center font-mono tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        :value="limite ?? ''"
        :aria-describedby="`${id}-hoje ${id}-vivo`"
        @change="mudou"
      />
      {{ t(`${K}.POR_DIA`) }}
      <span
        :id="`${id}-hoje`"
        :class="TEXTO_META"
        class="ml-auto whitespace-nowrap text-n-slate-11"
      >
        <I18nT
          :keypath="limite ? `${K}.HOJE` : `${K}.HOJE_SEM`"
          scope="global"
          tag="span"
        >
          <template #hoje>
            <b class="font-mono font-medium tabular-nums text-n-slate-12">{{
              hoje
            }}</b>
          </template>
          <template #limite>
            <span class="font-mono tabular-nums">{{ limite }}</span>
          </template>
        </I18nT>
      </span>
    </div>
    <p class="mt-2" :class="AJUDA_CAMPO">{{ t(`${K}.AJUDA`) }}</p>
    <p
      :id="`${id}-vivo`"
      :class="TEXTO_META"
      class="mt-2 flex gap-2 text-n-slate-11"
    >
      <i class="i-lucide-zap mt-0.5 size-3 shrink-0 text-n-slate-10" />
      {{ t(`${K}.NA_HORA`) }}
    </p>
  </div>
</template>
