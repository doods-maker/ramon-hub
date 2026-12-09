<script>
// Pilha das Janelas abertas. Enquanto houver uma, o Esc é parado no window em
// captura: não chega às escutas de Esc da ficha do lead, da gaveta, do dock ou
// da barra de lote, nem quando o foco caiu no body (botão que ficou
// desabilitado). Parar a propagação não cancela o Esc nativo: o navegador
// ainda dispara `cancel` só no <dialog> de cima.
const pilha = [];
const pararEsc = evento => {
  if (evento.key === 'Escape') evento.stopPropagation();
};
const empilhar = el => {
  if (!pilha.length) window.addEventListener('keydown', pararEsc, true);
  pilha.push(el);
};
const desempilhar = el => {
  const i = pilha.indexOf(el);
  if (i === -1) return;
  pilha.splice(i, 1);
  if (!pilha.length) window.removeEventListener('keydown', pararEsc, true);
};

// Para atalhos de tela: "tem Janela aberta?" sem procurar dialog[open].
export const haJanelaAberta = () => pilha.length > 0;
</script>

<script setup>
// Janela do kit (Padrões Astryx, "Janela e ficha lateral"): <dialog> nativo
// aberto com showModal(). O navegador dá a camada de cima, o fundo inerte e o
// foco preso. Quem usa controla a vida da janela com v-if.
// - Esc fecha só esta janela (emite `cancel`). Com uma Janela aberta, nenhum
//   Esc chega a escutas, nem às de dentro dela; quem precisa do Esc usa o
//   evento `cancel`.
// - Clicar fora não fecha.
// - Foco: vai para o título ao abrir (quem usa pode mudar no seu onMounted) e
//   volta ao elemento de origem ao fechar. Aberta de um menu que some junto
//   (o ⋯ da linha), quem usa passa `origem` (o gatilho) para o foco ter onde voltar.
//   Pela ConfirmModal, `origem` passa como atributo.
import { ref, nextTick, onMounted, onBeforeUnmount, useId } from 'vue';
import { JANELA, TITULO_JANELA } from '../helpers/ui';

const props = defineProps({
  titulo: { type: String, required: true },
  // Elemento que recebe o foco ao fechar; sem ele, o que tinha o foco ao abrir.
  origem: { type: null, default: null },
});
const emit = defineEmits(['cancel']);

const dialogo = ref(null);
const tituloEl = ref(null);
const tituloId = useId();
let voltarPara = null;
let saindo = false;

onMounted(() => {
  voltarPara = props.origem ?? document.activeElement;
  empilhar(dialogo.value);
  dialogo.value.showModal();
  tituloEl.value.focus();
});

onBeforeUnmount(() => {
  saindo = true;
  desempilhar(dialogo.value);
  if (dialogo.value?.open) dialogo.value.close();
  if (voltarPara?.isConnected) voltarPara.focus?.();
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
