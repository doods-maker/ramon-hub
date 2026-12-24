<script setup>
// Ctrl+K do Chatwoot + o que é do escritório: telas da Intranet (GL-03) e leads (FU-07).
// Registra no onMounted para entrar depois das fontes do Chatwoot (a ordem das seções é a do registro).
import { onBeforeUnmount, onMounted, watch } from 'vue';
import { useCommandBar } from '@chatwoot/jumpbar';
import CommandBar from 'dashboard/modules/command-bar/CommandBar.vue';
import { useComandosDaIntranet } from '../composables/useComandosDaIntranet';
import { useComandosDeLead } from '../composables/useComandosDeLead';

const props = defineProps({
  isPaywalled: { type: Boolean, default: false },
});

const bar = useCommandBar();
const { comandosDaIntranet } = useComandosDaIntranet();
const { comandosDeLead, buscarLeads, garantirLeads } = useComandosDeLead();

const liberado = () => !props.isPaywalled;
let remover = [];
onMounted(() => {
  remover = [
    {
      id: 'intranet',
      when: liberado,
      commands: () => comandosDaIntranet.value,
    },
    { id: 'leads', when: liberado, commands: comandosDeLead },
    {
      id: 'leads_servidor',
      when: ({ page }) => liberado() && !page,
      minQuery: 3,
      debounce: 300,
      search: buscarLeads,
    },
  ].map(bar.register);
});
onBeforeUnmount(() => remover.forEach(tirar => tirar()));

// A lista não é reativa: se os leads chegaram com o palette parado na raiz, refaz.
watch(bar.isOpen, async aberto => {
  if (!aberto) return;
  await garantirLeads().catch(() => {});
  if (bar.isOpen.value && !bar.page.value && !bar.query.value) {
    bar.setQuery('');
  }
});
</script>

<template>
  <CommandBar :is-paywalled="isPaywalled" />
</template>
