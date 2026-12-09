<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import ComposeConversation from 'dashboard/components-next/NewConversation/ComposeConversation.vue';
import NextButton from 'dashboard/components-next/button/Button.vue';
import { ANEL_DENTRO } from '../../helpers/ui';
import { useBuscaDaLista } from '../../composables/useBuscaDaLista';

const router = useRouter();
const input = ref(null);
// digitar filtra a lista carregada (CV-16); Enter busca em tudo
const { texto } = useBuscaDaLista();

const buscar = () => {
  const q = texto.value.trim();
  router.push({ name: 'search', query: q ? { q } : {} });
};

// tinykeys compara com event.key ("/" também no ABNT2); o wrapper ignora o
// atalho dentro de campo.
useKeyboardEvents({
  '/': {
    action: e => {
      e.preventDefault();
      input.value?.focus();
    },
  },
});
</script>

<template>
  <div class="flex items-center gap-2">
    <div
      data-testid="lista-busca-campo"
      class="group relative flex h-[34px] min-w-0 flex-1 items-center rounded-lg border border-n-weak bg-n-alpha-black2 hover:border-n-strong focus-within:!border-n-brand"
      :class="ANEL_DENTRO"
    >
      <span
        class="i-lucide-search pointer-events-none absolute start-[11px] size-4 text-n-slate-10"
      />
      <input
        ref="input"
        v-model="texto"
        type="search"
        data-testid="lista-busca"
        :placeholder="$t('RAMON.LISTA.BUSCA')"
        :aria-label="$t('RAMON.LISTA.BUSCA_ROTULO')"
        class="reset-base !mb-0 h-full w-full min-w-0 border-0 bg-transparent !ps-[34px] !pe-[34px] text-[13px] text-n-slate-12 outline-none placeholder:text-n-slate-11"
        @keydown.enter="buscar"
      />
      <span
        class="pointer-events-none absolute end-[7px] inline-grid size-5 place-items-center rounded border border-n-weak bg-n-surface-1 text-[11px] font-medium text-n-slate-10"
      >
        {{ $t('RAMON.LISTA.ATALHO_BUSCA') }}
      </span>
    </div>
    <ComposeConversation align="start">
      <template #trigger>
        <NextButton
          data-testid="lista-nova-conversa"
          icon="i-lucide-plus"
          blue
          class="!size-[34px] shrink-0"
          :aria-label="$t('RAMON.LISTA.NOVA_CONVERSA')"
          :title="$t('RAMON.LISTA.NOVA_CONVERSA')"
        />
      </template>
    </ComposeConversation>
  </div>
</template>
