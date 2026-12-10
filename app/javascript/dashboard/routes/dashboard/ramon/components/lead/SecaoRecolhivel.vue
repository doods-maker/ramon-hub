<script setup>
import { SECAO_TITULO } from '../../helpers/ui';

defineProps({
  titulo: { type: String, default: '' },
  botaoTestid: { type: String, default: undefined },
});

// v-model:aberta deixa o pai abrir/fechar (ex.: Dados do contato nasce fechada)
const aberta = defineModel('aberta', { type: Boolean, default: true });
</script>

<template>
  <section>
    <button
      type="button"
      :data-testid="botaoTestid"
      :class="SECAO_TITULO"
      :aria-expanded="aberta"
      @click="aberta = !aberta"
    >
      <span
        class="i-lucide-chevron-down size-3 shrink-0 text-n-slate-10 transition-transform duration-100 motion-reduce:transition-none"
        :class="{ '-rotate-90': !aberta }"
        aria-hidden="true"
      />
      {{ titulo }}
      <!-- aviso que não pode sumir quando a seção recolhe (ex.: "Risco" nos Sinais) -->
      <slot name="selo" />
    </button>
    <div v-show="aberta">
      <slot />
    </div>
  </section>
</template>
