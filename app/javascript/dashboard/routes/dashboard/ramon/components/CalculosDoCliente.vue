<script setup>
// "Cálculos deste cliente" (CL-02): na tela Cálculos do lead, os cálculos que já rodaram nele, do mais
// novo para o mais velho. Não depende de "Salvar como valor": todo cálculo fica guardado no servidor.
// Clicar emite `reabrir` com a linha; quem chama reabre pelo fluxo do Histórico (pergunta do CNIS inclusa).
// `recarregar()` (exposto): quem chama avisa que entrou cálculo novo; a lista fica na tela, esmaecida.
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CalculosAPI from 'dashboard/api/calculos';
import AvisoFalha from './AvisoFalha.vue';
import {
  calculoTipoKey,
  quandoCalculo,
  valorCalculo,
} from '../helpers/calculos';
import { useUltimoPedido } from '../composables/useUltimoPedido';
import {
  CARTAO,
  ESQUELETO,
  FOCO_ANEL,
  LINHA,
  LINK,
  RECARREGANDO,
  TEXTO_META,
  TEXTO_UI,
  TITULO,
} from '../helpers/ui';

const props = defineProps({
  leadId: { type: [Number, String], required: true },
});
defineEmits(['reabrir']);

const { t } = useI18n();
// ponytail: mostra os 5 mais novos e abre o resto num clique; o servidor manda até 50.
const VISIVEIS = 5;

const itens = ref([]);
const carregando = ref(true);
const erro = ref(false);
const todos = ref(false);
const pedido = useUltimoPedido();

const carregar = async () => {
  const vale = pedido.novo();
  carregando.value = true;
  erro.value = false;
  try {
    const { data } = await CalculosAPI.historico('', props.leadId);
    if (!vale()) return;
    itens.value = data.payload || [];
  } catch {
    if (vale()) erro.value = true;
  } finally {
    if (vale()) carregando.value = false;
  }
};
watch(
  () => props.leadId,
  () => {
    todos.value = false;
    carregar();
  },
  { immediate: true }
);

const visiveis = computed(() =>
  todos.value ? itens.value : itens.value.slice(0, VISIVEIS)
);

defineExpose({ recarregar: carregar });
</script>

<template>
  <section
    data-testid="calculos-do-cliente"
    class="mb-4 flex flex-col gap-2"
    :class="CARTAO"
  >
    <h2 :class="TITULO">{{ t('RAMON.CALCULOS.DO_CLIENTE_TITULO') }}</h2>
    <AvisoFalha
      v-if="erro"
      :frase="t('RAMON.CALCULOS.DO_CLIENTE_ERRO')"
      @tentar="carregar"
    />
    <div
      v-else-if="carregando && !itens.length"
      class="flex flex-col gap-2"
      aria-hidden="true"
      data-testid="calculos-do-cliente-esqueleto"
    >
      <span class="h-4 w-2/3" :class="ESQUELETO" />
      <span class="h-4 w-1/2" :class="ESQUELETO" />
    </div>
    <p
      v-else-if="!itens.length"
      data-testid="calculos-do-cliente-vazio"
      class="m-0 text-n-slate-10"
      :class="TEXTO_UI"
    >
      {{ t('RAMON.CALCULOS.DO_CLIENTE_VAZIO') }}
    </p>
    <template v-else>
      <ul
        class="-mx-2 m-0 flex list-none flex-col p-0"
        :class="carregando ? RECARREGANDO : ''"
      >
        <li v-for="item in visiveis" :key="item.id">
          <button
            type="button"
            data-testid="calculos-do-cliente-item"
            class="flex items-center gap-3"
            :class="[LINHA, FOCO_ANEL]"
            @click="$emit('reabrir', item)"
          >
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="truncate text-n-slate-12" :class="TEXTO_UI">
                {{ t(calculoTipoKey(item.tipo)) }}
              </span>
              <span class="truncate text-n-slate-10" :class="TEXTO_META">
                <span class="font-mono tabular-nums">{{
                  quandoCalculo(item.created_at)
                }}</span>
                <template v-if="item.user_name">
                  · {{ t('RAMON.CALCULOS.HIST_POR', { nome: item.user_name }) }}
                </template>
              </span>
            </span>
            <span
              v-if="item.valor"
              class="shrink-0 font-mono tabular-nums text-n-slate-12"
              :class="TEXTO_UI"
            >
              {{ valorCalculo(item.valor) }}
            </span>
            <span
              class="i-lucide-chevron-right size-4 shrink-0 text-n-slate-10"
            />
          </button>
        </li>
      </ul>
      <button
        v-if="!todos && itens.length > VISIVEIS"
        type="button"
        data-testid="calculos-do-cliente-todos"
        class="self-start"
        :class="[LINK, TEXTO_META]"
        @click="todos = true"
      >
        {{ t('RAMON.CALCULOS.DO_CLIENTE_TODOS', { count: itens.length }) }}
      </button>
    </template>
  </section>
</template>
