<script>
import { ref } from 'vue';

// O aviso da vez: um por vez. O novo toma o lugar (o anterior perde o Desfazer).
const atual = ref(null);
let seq = 0;

// Quem faz uma ação que volta (apagar regra, Feito, Adiar) faz na hora e chama
// isto: a frase do que aconteceu ("Skill apagada") e a volta (async; se falhar,
// o aviso diz que não deu). acao: rótulo no lugar do "Desfazer" (ex.: a volta
// que deu certo pela metade oferece "Tentar de novo" para o que faltou).
export const oferecerDesfazer = (mensagem, desfazer, { acao = '' } = {}) => {
  seq += 1;
  atual.value = { id: seq, mensagem, desfazer, acao };
};
</script>

<script setup>
// Aviso com "Desfazer" do kit (Padrões Astryx, "Confirmar ou desfazer"; mockup
// 7.3). Montado uma vez, no Dashboard.vue.
// - Fica até a pessoa decidir (regra 1): sai no "Desfazer", no "x" ou quando
//   outro aviso toma o lugar. Nada some com o tempo.
// - aria-live: o leitor de tela anuncia a frase.
// - Camada de cima (popover manual, reaberto a cada aviso): fica acima de uma
//   Janela que já estava aberta.
import { onMounted, watch, nextTick } from 'vue';
import { FOCO_ANEL, SOMBRA_FLOAT, TEXTO_UI } from '../helpers/ui';

const camada = ref(null);
const voltando = ref(false);
const falhou = ref(false);

const fechar = () => {
  atual.value = null;
};

// Hide + show: o popover volta ao topo da camada de cima (acima de uma Janela).
const subir = () => {
  try {
    const el = camada.value;
    if (el?.matches(':popover-open')) el.hidePopover();
    el?.showPopover();
  } catch (e) {
    // navegador sem popover (ou o teste): fica no fluxo normal da página
  }
};

watch(
  () => atual.value?.id,
  id => {
    voltando.value = false;
    falhou.value = false;
    if (id) nextTick(subir);
  }
);

const desfazer = async () => {
  if (voltando.value) return;
  const { id, desfazer: volta } = atual.value;
  voltando.value = true;
  try {
    await volta();
    // a volta pode ter posto outro aviso (ex.: "Tentar de novo"): esse fica
    if (atual.value?.id === id) fechar();
  } catch (e) {
    if (atual.value?.id !== id) return;
    falhou.value = true;
    voltando.value = false;
  }
};

onMounted(subir);
</script>

<template>
  <div
    ref="camada"
    popover="manual"
    class="fixed inset-auto bottom-4 left-4 m-0 overflow-visible border-0 bg-transparent p-0 md:left-[94px]"
  >
    <div role="status" aria-live="polite" aria-atomic="true">
      <div
        v-if="atual"
        :key="atual.id"
        data-testid="aviso-desfazer"
        class="flex h-11 items-center gap-3 rounded-lg bg-n-slate-12 pl-3.5 pr-2 font-medium text-n-background md:h-10"
        :class="[TEXTO_UI, SOMBRA_FLOAT]"
      >
        <span>
          {{ falhou ? $t('RAMON.DESFAZER.ERRO') : atual.mensagem }}
        </span>
        <button
          v-if="!falhou"
          type="button"
          data-testid="aviso-desfazer-acao"
          class="h-full rounded-md px-1 font-semibold underline underline-offset-[3px] disabled:cursor-wait"
          :class="FOCO_ANEL"
          :disabled="voltando"
          @click="desfazer"
        >
          {{ atual.acao || $t('RAMON.DESFAZER.ACAO') }}
        </button>
        <button
          type="button"
          data-testid="aviso-desfazer-fechar"
          class="grid size-7 place-items-center rounded-md"
          :class="FOCO_ANEL"
          :aria-label="$t('RAMON.DESFAZER.FECHAR')"
          :title="$t('RAMON.DESFAZER.FECHAR')"
          @click="fechar"
        >
          <span class="i-lucide-x size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>
