<script setup>
// Janela do kit (Padrões Astryx, "Janela e ficha lateral"): <dialog> nativo
// aberto com showModal(). O navegador dá a camada de cima, o fundo inerte e o
// foco preso. Quem usa controla a vida da janela com v-if.
// - Esc fecha só esta janela: emite `cancel` e o keydown não sobe para as
//   escutas de Esc da ficha do lead, da gaveta, do dock ou da barra de lote.
// - Clicar fora não fecha.
// - Foco: vai para o título ao abrir (quem usa pode mudar no seu onMounted) e
//   volta ao elemento de origem ao fechar.
import { ref, nextTick, onMounted, onBeforeUnmount, useId } from 'vue';
import { JANELA, TITULO_JANELA } from '../helpers/ui';

defineProps({
  titulo: { type: String, required: true },
});
const emit = defineEmits(['cancel']);

const dialogo = ref(null);
const tituloEl = ref(null);
const tituloId = useId();
let origem = null;
let saindo = false;

onMounted(() => {
  origem = document.activeElement;
  dialogo.value.showModal();
  tituloEl.value.focus();
});

onBeforeUnmount(() => {
  saindo = true;
  if (dialogo.value?.open) dialogo.value.close();
  if (origem?.isConnected) origem.focus?.();
});

// Esc: quem usa decide (ex.: não descartar o texto digitado). Se o navegador
// não deixa segurar (Esc repetido sem outro gesto), ele fecha e o `close` avisa.
const aoCancelar = evento => {
  if (!evento.cancelable) return;
  evento.preventDefault();
  emit('cancel');
};
// Fechou sem ser pelo v-if: avisa, e se quem usa segurou a janela (não a
// desmontou), ela volta a abrir em vez de ficar invisível.
const aoFechar = async () => {
  if (saindo) return;
  emit('cancel');
  await nextTick();
  if (!saindo && dialogo.value && !dialogo.value.open) {
    dialogo.value.showModal();
  }
};
</script>

<template>
  <dialog
    ref="dialogo"
    :aria-labelledby="tituloId"
    :class="JANELA"
    class="text-n-slate-12 backdrop:bg-modal-backdrop-light dark:backdrop:bg-modal-backdrop-dark"
    @cancel="aoCancelar"
    @close="aoFechar"
    @keydown.esc.stop
  >
    <h3
      :id="tituloId"
      ref="tituloEl"
      tabindex="-1"
      :class="TITULO_JANELA"
      class="outline-none"
    >
      {{ titulo }}
    </h3>
    <slot />
  </dialog>
</template>
