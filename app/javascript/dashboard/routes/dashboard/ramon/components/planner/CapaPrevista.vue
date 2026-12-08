<script setup>
// Capa prevista: o gancho desenhado como card do feed (fundo escuro por formato, tese no alto, marca embaixo). Com
// capa real, a imagem. Tamanhos: grande (Semana, 4:5), mini (Mês, 30×37) e opcao (gaveta, 34×42); os pequenos
// são só o fundo + o ícone do formato. A arte de verdade continua vindo do motor depois de aprovar.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { TOM_FORMATO } from '../../helpers/planner';

const props = defineProps({
  gancho: { type: String, default: '' },
  formato: { type: String, default: '' },
  tese: { type: String, default: '' },
  capa: { type: String, default: '' },
  tamanho: { type: String, default: 'grande' }, // grande | mini | opcao
});
const { t } = useI18n();
const TAMANHO = {
  grande: 'aspect-[4/5] w-full',
  mini: 'h-[37px] w-[30px] rounded-[5px]',
  opcao: 'h-[42px] w-[34px] rounded-md',
};
// Formato sem capa (story, desconhecido) cai no estático.
const tom = computed(() =>
  TOM_FORMATO[props.formato]?.capa
    ? TOM_FORMATO[props.formato]
    : TOM_FORMATO.estatico
);
const fundo = computed(() => tom.value.capa);
const icone = computed(() => tom.value.icone);
</script>

<template>
  <img
    v-if="capa"
    data-testid="capa-prevista"
    :data-tamanho="tamanho"
    :src="capa"
    :alt="tamanho === 'grande' ? gancho : ''"
    :class="TAMANHO[tamanho]"
    class="flex-none object-cover"
  />
  <span
    v-else-if="tamanho === 'grande'"
    data-testid="capa-prevista"
    data-tamanho="grande"
    :class="[TAMANHO.grande, fundo]"
    class="relative flex flex-col justify-end overflow-hidden p-3.5 text-white"
  >
    <span
      v-if="tese"
      data-testid="capa-tese"
      class="absolute start-3.5 top-3 max-w-[75%] truncate text-[10px] font-semibold uppercase tracking-[0.12em] opacity-80"
    >
      {{ tese }}
    </span>
    <span class="absolute end-2.5 top-2.5 flex rounded-md bg-black/40 p-1">
      <span :class="icone" class="size-3.5" />
    </span>
    <span
      class="line-clamp-6 text-[15px] font-semibold leading-[1.18] tracking-[-0.01em]"
    >
      {{ gancho }}
    </span>
    <span class="mt-2.5 text-[9px] font-semibold tracking-[0.14em] opacity-60">
      {{ t('RAMON.PLANNER.CAPA_MARCA') }}
    </span>
  </span>
  <span
    v-else
    data-testid="capa-prevista"
    :data-tamanho="tamanho"
    :class="[TAMANHO[tamanho], fundo]"
    class="grid flex-none place-items-center text-white"
  >
    <span :class="icone" class="size-3.5 opacity-80" />
  </span>
</template>
