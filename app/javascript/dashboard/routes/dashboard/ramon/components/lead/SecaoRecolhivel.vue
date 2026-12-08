<script setup>
import { ref } from 'vue';
import { SECAO_TITULO } from '../../helpers/ui';

defineProps({ titulo: { type: String, default: '' } });

const aberta = ref(true);
</script>

<template>
  <section>
    <button
      type="button"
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
    </button>
    <div v-show="aberta">
      <slot />
    </div>
  </section>
</template>
