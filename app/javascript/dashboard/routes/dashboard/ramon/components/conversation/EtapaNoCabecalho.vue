<script setup>
// Etapa do lead no cabeçalho da conversa: seletor dividido (etapa ⌄ | ›), menu
// de 248 e avanço. O cabeçalho NÃO decide gate nenhum: perda pede motivo, ganho
// pede valor etc. moram no useTrocaEtapa (o mesmo do Funil e do painel).
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { onKeyStroke } from '@vueuse/core';
import { vOnClickOutside } from '@vueuse/components';
import { useAlert } from 'dashboard/composables';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useTrocaEtapa } from '../../composables/useTrocaEtapa';
import { tipoDaTroca, DEFAULT_STAGE_COLOR } from '../../helpers/stage';
import WonValueModal from '../kanban/WonValueModal.vue';
import LostReasonModal from '../kanban/LostReasonModal.vue';
import {
  BOTAO_DIVIDIDO,
  SEGMENTO_DIVIDIDO,
  ABERTO_DIVIDIDO,
  ABERTO_SEGMENTO,
  MENU_FLUTUANTE,
  ITEM_POP,
  DIVISOR_MENU,
  TITULO_MENU,
  BUSCA_MENU,
  TEXTO_UI,
  TEXTO_META,
} from '../../helpers/ui';

const props = defineProps({
  conversationId: { type: Number, required: true },
  // degrau 420: só bolinha + nome truncado (sem ⌄ e sem ›)
  compacta: { type: Boolean, default: false },
});

const { t } = useI18n();
const store = useStore();
const etapas = useMapGetter('leadConfig/getStages');
const getLead = useMapGetter('leads/getLeadByConversationId');

const lead = computed(() => getLead.value(props.conversationId));
const atual = computed(() =>
  (etapas.value || []).find(e => e.id === lead.value?.lead_stage_id)
);
const corDe = etapa => etapa?.color || DEFAULT_STAGE_COLOR;

// O lead nasce pela store (uma promessa por conversa): 204/erro = sem seletor.
const garantirLead = async id => {
  if (getLead.value(id)) return;
  try {
    await store.dispatch('leads/ensureForConversation', { conversationId: id });
  } catch (e) {
    // sem lead (403, rede): o cabeçalho segue sem o seletor
  }
};
watch(() => props.conversationId, garantirLead, { immediate: true });
onMounted(() => {
  if (!etapas.value?.length) store.dispatch('leadConfig/get');
});

// Adaptador do useTrocaEtapa: o lote é sempre este lead; erro avisa e devolve false.
const salvar = async ({ destino, extra }) => {
  try {
    await store.dispatch('leads/update', {
      id: lead.value.id,
      lead_stage_id: destino.id,
      ...extra,
    });
    return true;
  } catch (e) {
    useAlert(t('RAMON.FUNIL.SAVE_ERROR'));
    return false;
  }
};
const troca = useTrocaEtapa({ salvar });
const lostReasons = useMapGetter('leadConfig/getLostReasons');
const pedido = computed(() => troca.pedido.value);

// ----- menu -----
const aberto = ref(false);
const busca = ref('');
const campoBusca = ref(null);
const fechar = () => {
  aberto.value = false;
};
const alternar = async () => {
  aberto.value = !aberto.value;
  if (!aberto.value) return;
  busca.value = '';
  await nextTick();
  campoBusca.value?.focus();
};
onKeyStroke('Escape', () => {
  if (aberto.value) fechar();
});

const semAcento = s =>
  (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const porPosicao = (a, b) =>
  (a.position ?? 0) - (b.position ?? 0) || a.id - b.id;
const filtradas = computed(() => {
  const q = semAcento(busca.value.trim());
  return [...(etapas.value || [])]
    .sort(porPosicao)
    .filter(e => !q || semAcento(e.name).includes(q));
});

const dica = etapa => {
  const tipo = tipoDaTroca(etapa, atual.value);
  if (tipo === 'ganho') return t('RAMON.CABECALHO.ETAPA.PEDE_VALOR');
  if (tipo === 'perda') return t('RAMON.CABECALHO.ETAPA.PEDE_MOTIVO');
  return '';
};

const escolher = etapa => {
  fechar();
  if (etapa.id === atual.value?.id) return;
  troca.trocar([lead.value], etapa);
};

// ----- "›" -----
const proxima = computed(() => (lead.value ? troca.proxima(lead.value) : null));
const avancar = () => {
  if (!proxima.value) return;
  troca.trocar([lead.value], proxima.value);
};
const tituloAvancar = computed(() =>
  proxima.value
    ? t('RAMON.CABECALHO.ETAPA.AVANCAR', { etapa: proxima.value.name })
    : t('RAMON.CABECALHO.ETAPA.ULTIMA', { etapa: atual.value?.name })
);

// ----- flash quando a etapa muda na mesma conversa (IA, automação, pessoa) -----
const piscando = ref(false);
let timer = null;
watch(
  [() => lead.value?.id, () => lead.value?.lead_stage_id],
  ([id, etapa], [idAntes, etapaAntes]) => {
    if (id == null || id !== idAntes || etapa === etapaAntes) return;
    piscando.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      piscando.value = false;
    }, 360);
  }
);
onBeforeUnmount(() => clearTimeout(timer));
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <div
    v-if="lead && atual"
    v-on-click-outside="fechar"
    data-testid="etapa-cabecalho"
    class="relative"
    :class="compacta ? 'flex min-w-24 shrink' : 'shrink-0'"
  >
    <div
      class="bg-n-alpha-black2"
      :class="[
        BOTAO_DIVIDIDO,
        aberto && ABERTO_DIVIDIDO,
        piscando && 'ramon-flash',
        compacta && 'min-w-0 !shrink',
      ]"
    >
      <button
        type="button"
        data-testid="etapa-cabecalho-abrir"
        aria-haspopup="menu"
        :aria-expanded="aberto"
        :aria-label="t('RAMON.CABECALHO.ETAPA.ARIA', { etapa: atual.name })"
        class="min-w-0 px-2.5"
        :class="[
          SEGMENTO_DIVIDIDO,
          aberto && ABERTO_SEGMENTO,
          compacta ? '!block truncate text-left' : 'gap-1.5',
        ]"
        @click="alternar"
      >
        <span
          class="size-2 shrink-0 rounded-full"
          :class="compacta && 'mr-1.5 inline-block'"
          :style="{ backgroundColor: corDe(atual) }"
        />
        <span
          class="font-medium text-n-slate-12"
          :class="[TEXTO_UI, !compacta && 'truncate']"
        >
          {{ atual.name }}
        </span>
        <span
          v-if="!compacta"
          class="i-lucide-chevron-down size-3 shrink-0 text-n-slate-10"
        />
      </button>
      <button
        v-if="!compacta && !atual.is_lost"
        type="button"
        data-testid="etapa-avancar"
        :aria-disabled="!proxima"
        :title="tituloAvancar"
        :aria-label="tituloAvancar"
        class="w-[30px] justify-center border-0 border-l border-solid border-n-weak"
        :class="[
          proxima
            ? SEGMENTO_DIVIDIDO
            : 'inline-flex cursor-not-allowed items-center',
        ]"
        @click="avancar"
      >
        <span
          class="i-lucide-chevron-right size-3.5"
          :class="proxima ? 'text-n-slate-12' : 'text-n-slate-8'"
        />
      </button>
    </div>

    <div
      v-if="aberto"
      role="menu"
      :aria-label="t('RAMON.CABECALHO.ETAPA.MENU_ARIA')"
      class="absolute left-0 top-full mt-1.5 w-[248px]"
      :class="MENU_FLUTUANTE"
    >
      <div class="relative mb-1">
        <span
          class="i-lucide-search pointer-events-none absolute start-[11px] top-2 size-4 text-n-slate-10"
        />
        <input
          ref="campoBusca"
          v-model="busca"
          type="text"
          data-testid="etapa-busca"
          :placeholder="t('RAMON.CABECALHO.ETAPA.BUSCAR')"
          :aria-label="t('RAMON.CABECALHO.ETAPA.BUSCAR')"
          :class="BUSCA_MENU"
        />
      </div>
      <p :class="TITULO_MENU">{{ t('RAMON.CABECALHO.ETAPA.FUNIL') }}</p>
      <template v-for="(e, i) in filtradas" :key="e.id">
        <div
          v-if="e.is_lost && i > 0 && !filtradas[i - 1].is_lost"
          data-testid="etapa-divisor"
          :class="DIVISOR_MENU"
        />
        <button
          type="button"
          role="menuitemradio"
          data-testid="etapa-opcao"
          :aria-checked="e.id === atual.id"
          :class="[ITEM_POP, e.id === atual.id && 'bg-n-alpha-2']"
          @click="escolher(e)"
        >
          <span
            class="size-2 shrink-0 rounded-full"
            :style="{ backgroundColor: corDe(e) }"
          />
          <span :class="TEXTO_UI">{{ e.name }}</span>
          <span
            v-if="dica(e)"
            data-testid="etapa-dica"
            class="ml-auto"
            :class="[
              TEXTO_META,
              e.id === atual.id ? 'text-n-slate-11' : 'text-n-slate-10',
            ]"
          >
            {{ dica(e) }}
          </span>
          <span
            v-if="e.id === atual.id"
            class="i-lucide-check size-3.5 shrink-0 text-n-slate-12"
            :class="!dica(e) && 'ml-auto'"
          />
        </button>
      </template>
      <p
        v-if="!filtradas.length"
        class="px-2 py-1.5 text-n-slate-10"
        :class="TEXTO_META"
      >
        {{ t('RAMON.CABECALHO.ETAPA.VAZIO') }}
      </p>
    </div>

    <WonValueModal
      v-if="pedido?.tipo === 'ganho'"
      :initial-value="pedido.valorInicial"
      :pede-motivo="pedido.pedeMotivo"
      @confirm-value="troca.confirmarGanho"
      @cancel-value="troca.cancelar"
    />
    <LostReasonModal
      v-if="pedido?.tipo === 'perda'"
      :lost-reasons="lostReasons || []"
      @confirm-move="troca.confirmarPerda"
      @cancel-move="troca.cancelar"
    />
  </div>
</template>
