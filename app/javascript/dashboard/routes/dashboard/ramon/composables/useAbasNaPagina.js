import { computed, onMounted, onUnmounted, ref } from 'vue';

// 7.1 (Padrões Astryx): a página que monta a PaginaIntranet leva as abas do item para dentro
// do próprio cabeçalho, logo abaixo do título. Enquanto houver uma montada, a faixa de abas do
// topo (Dashboard) some; as telas nativas do Chatwoot, sem a peça, continuam com a faixa.
// ponytail: contador do módulo, não provide/inject; a Intranet tem um router-view só.
const paginas = ref(0);

export const abasNaPagina = computed(() => paginas.value > 0);

export const levarAbasParaAPagina = () => {
  onMounted(() => {
    paginas.value += 1;
  });
  onUnmounted(() => {
    paginas.value -= 1;
  });
};
