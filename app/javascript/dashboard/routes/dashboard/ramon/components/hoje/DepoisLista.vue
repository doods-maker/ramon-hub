<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from 'dashboard/components-next/button/Button.vue';
import IconeDoGrupo from './IconeDoGrupo.vue';
import { motivoDoItem } from '../../helpers/esteira';
import {
  CARTAO,
  FOCO_ANEL,
  TEXTO_META,
  TEXTO_UI,
  TITULO_CARTAO,
  TOQUE_CELULAR,
} from '../../helpers/ui';

// Quem vem depois do lead da vez; clicar traz para a frente.
const props = defineProps({
  itens: { type: Array, required: true },
  agora: { type: Number, required: true },
});
const emit = defineEmits(['escolher']);
const { t } = useI18n();

const POR_VEZ = 6;
const tudo = ref(false);
const lista = computed(() =>
  tudo.value ? props.itens : props.itens.slice(0, POR_VEZ)
);
const resto = computed(() => props.itens.length - lista.value.length);
</script>

<template>
  <section data-testid="depois" class="flex flex-col gap-2">
    <h2 class="m-0" :class="TITULO_CARTAO">{{ t('RAMON.HOJE.DEPOIS') }}</h2>
    <button
      v-for="item in lista"
      :key="item.lead_id"
      type="button"
      data-testid="depois-item"
      class="flex w-full items-center gap-3 !border !border-solid !border-n-weak !px-4 !py-2.5 !text-left hover:!border-n-strong !rounded-xl"
      :class="[CARTAO, FOCO_ANEL]"
      @click="emit('escolher', item)"
    >
      <IconeDoGrupo :grupo="item.grupo" />
      <span class="min-w-0 flex-1">
        <span
          class="block truncate font-medium text-n-slate-12"
          :class="TEXTO_UI"
        >
          {{ item.name }}
        </span>
        <span class="block truncate text-n-slate-11" :class="TEXTO_META">
          {{ motivoDoItem(t, item, agora) }}
        </span>
      </span>
      <span
        class="hidden max-w-[40%] shrink-0 truncate text-n-slate-11 sm:block"
        :class="TEXTO_META"
      >
        {{ item.thesis_name || t('RAMON.HOJE.SEM_TESE') }}
      </span>
    </button>
    <Button
      v-if="resto > 0"
      data-testid="depois-mais"
      class="self-start"
      :class="TOQUE_CELULAR"
      sm
      ghost
      slate
      :label="t('RAMON.HOJE.VER_MAIS', { count: resto }, resto)"
      @click="tudo = true"
    />
  </section>
</template>
