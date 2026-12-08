<script setup>
// Estados da lista de conversas (mockup conversas.html #vazio, #carregando, #erro): aviso sobre as linhas,
// esqueleto, vazio com ilustração e falha sem linhas. Nunca spinner no meio.
import { I18nT } from 'vue-i18n';
import NextButton from 'dashboard/components-next/button/Button.vue';
import EstadoVazio from 'dashboard/routes/dashboard/ramon/components/EstadoVazio.vue';

defineProps({
  estado: {
    type: String,
    required: true,
    validator: v => ['aviso', 'carregando', 'erro', 'vazio'].includes(v),
  },
  frase: { type: String, default: '' },
  podeLimpar: { type: Boolean, default: false },
  horaUltima: { type: String, default: '' },
});
defineEmits(['limpar', 'tentar']);

// Barra do nome, da prévia e da tese de cada esqueleto (larguras do mockup).
const ESQUELETOS = [
  ['w-[112px]', 'w-[92%]', 'w-16'],
  ['w-[136px]', 'w-[78%]', 'w-[88px]'],
  ['w-24', 'w-[86%]', 'w-[72px]'],
  ['w-[124px]', 'w-[70%]', 'w-16'],
  ['w-[104px]', 'w-[90%]', 'w-24'],
  ['w-[140px]', 'w-[74%]', 'w-16'],
  ['w-[116px]', 'w-[82%]', 'w-20'],
  ['w-[100px]', 'w-[88%]', 'w-[72px]'],
];
const BARRA =
  'block h-2.5 shrink-0 rounded bg-n-sunken animate-ramon-pulso motion-reduce:animate-none';
// p-0: o _base.scss dá px-2.5 py-1 a todo <button>; com ele o aviso quebrava em 3 linhas a 296 px (mockup: 2).
// Sublinha só no hover, como o mockup (exceção registrada em docs/regras-de-design.md).
const LINK =
  'p-0 whitespace-nowrap text-xs font-medium leading-4 text-n-blue-11 hover:underline';
</script>

<template>
  <p
    v-if="estado === 'aviso'"
    data-testid="lista-aviso-falha"
    role="alert"
    class="flex items-center gap-2 rounded-lg bg-n-sunken px-2.5 py-2 text-xs leading-4 text-n-slate-11"
  >
    <span
      class="i-lucide-cloud-off size-3.5 shrink-0 text-[rgb(var(--ramon-perigo-texto))]"
    />
    <I18nT keypath="RAMON.LISTA.ERRO.AVISO" tag="span" class="min-w-0 flex-1">
      <template #hora>
        <span class="font-mono tabular-nums">{{ horaUltima }}</span>
      </template>
    </I18nT>
    <button type="button" :class="LINK" @click="$emit('tentar')">
      {{ $t('RAMON.LISTA.ERRO.TENTAR') }}
    </button>
  </p>

  <div
    v-else-if="estado === 'carregando'"
    data-testid="lista-carregando"
    aria-busy="true"
    :aria-label="$t('RAMON.LISTA.CARREGANDO')"
  >
    <div
      v-for="(barras, i) in ESQUELETOS"
      :key="i"
      class="grid h-[88px] grid-cols-[40px_minmax(0,1fr)] items-center gap-x-3 border-b border-n-weak px-3"
    >
      <span
        class="size-10 rounded-full bg-n-sunken animate-ramon-pulso motion-reduce:animate-none"
      />
      <span class="flex min-w-0 flex-col gap-2.5">
        <span class="flex items-center justify-between gap-2">
          <span :class="[BARRA, barras[0]]" />
          <span class="w-8" :class="[BARRA]" />
        </span>
        <span :class="[BARRA, barras[1]]" />
        <span class="flex items-center gap-1.5">
          <span class="h-3.5 w-[72px]" :class="[BARRA]" />
          <span :class="[BARRA, barras[2]]" />
        </span>
      </span>
    </div>
  </div>

  <div
    v-else-if="estado === 'erro'"
    data-testid="lista-erro"
    class="flex flex-col items-center gap-2 p-6 pt-[72px] text-center"
  >
    <p class="text-[13px] leading-5 text-[rgb(var(--ramon-perigo-texto))]">
      {{ $t('RAMON.LISTA.ERRO.SEM_LISTA') }}
    </p>
    <NextButton
      slate
      ghost
      xs
      class="!h-7 !px-2.5"
      :label="$t('RAMON.LISTA.ERRO.TENTAR')"
      @click="$emit('tentar')"
    />
  </div>

  <div v-else data-testid="lista-vazia" class="pt-[72px]">
    <EstadoVazio :titulo="$t('RAMON.LISTA.VAZIO.TITULO')" :texto="frase" largo>
      <template #visual>
        <svg
          width="120"
          height="88"
          viewBox="0 0 120 88"
          class="mb-4 fill-none stroke-[1.5]"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path
            class="stroke-n-strong"
            d="M18 52 30 24h52l12 28v20a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6Z"
          />
          <path class="stroke-n-strong" d="M18 52h22l4 8h24l4-8h22" />
          <path
            class="stroke-n-strong [stroke-dasharray:3_4]"
            d="M40 34h28M44 42h20"
          />
          <circle class="stroke-n-slate-10" cx="92" cy="26" r="11" />
          <path class="stroke-n-slate-10" d="m100 34 9 9" />
        </svg>
      </template>
      <NextButton
        v-if="podeLimpar"
        slate
        xs
        class="mt-4 !h-7 !gap-1.5 !px-2.5"
        icon="i-lucide-filter-x"
        :label="$t('RAMON.LISTA.VAZIO.LIMPAR')"
        @click="$emit('limpar')"
      />
    </EstadoVazio>
  </div>
</template>
