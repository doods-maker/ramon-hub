<script setup>
// Mês do Planner: 7 colunas (sáb/dom estreitos, com o mesmo conteúdo), buraco tracejado por horário
// vazio, slot cheio com status e a linha do Story. Soltar peça do "Sem data" no buraco liga os dois.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CHIP, TITULO } from '../../helpers/ui';
import {
  TOM_FORMATO,
  horaBr,
  mostraStory,
  notasDoSlot,
  opcoesDoSlot,
  rotuloStatus,
  slotsDoFiltro,
  estadoRoteiro,
  tituloDoSlot,
  textoStory,
  tomStatus,
} from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';
import SeloNotas from './SeloNotas.vue';
import SeloRoteiro from './SeloRoteiro.vue';
import { useSlotsDoDia } from './useSlotsDoDia';

const props = defineProps({
  dias: { type: Array, default: () => [] },
  mesAtual: { type: String, required: true }, // AAAA-MM
  hoje: { type: String, required: true }, // AAAA-MM-DD
  podeEditar: { type: Boolean, default: false },
  filtro: { type: String, default: '' },
});
const emit = defineEmits(['abrir', 'vincular', 'evento']);
const { t } = useI18n();

const semanas = computed(() =>
  Array.from({ length: Math.ceil(props.dias.length / 7) }, (_, i) =>
    props.dias.slice(i * 7, i * 7 + 7)
  )
);
const slotsVisiveis = dia => slotsDoFiltro(dia, props.filtro);
const { abrir, aceita, sobre, entrar, sair, soltar } = useSlotsDoDia(
  props,
  emit,
  t
);
</script>

<template>
  <div
    class="overflow-hidden rounded-2xl border border-n-weak"
    data-testid="visao-mes"
  >
    <div
      v-for="(semana, i) in semanas"
      :key="i"
      class="grid grid-cols-[repeat(5,minmax(0,1fr))_6.5rem_6.5rem]"
    >
      <template v-if="i === 0">
        <div
          v-for="n in 7"
          :key="`cab-${n}`"
          :class="TITULO"
          class="border-b border-n-weak bg-n-solid-2 p-2"
        >
          {{ t(`RAMON.PLANNER.DIA_SEMANA.${n}`) }}
        </div>
      </template>
      <div
        v-for="(dia, j) in semana"
        :key="dia.data"
        data-testid="dia"
        :data-dia="dia.data"
        :class="[
          j > 4 && 'bg-n-solid-2',
          dia.data.slice(0, 7) !== mesAtual && 'opacity-40',
        ]"
        class="flex min-h-28 flex-col gap-1 border-b border-r border-n-weak p-1.5"
      >
        <div class="flex items-center justify-between">
          <span
            :class="
              dia.data === hoje
                ? 'rounded-md bg-n-blue-9 px-1.5 font-semibold text-white'
                : 'text-n-slate-10'
            "
            class="text-[11px]"
          >
            {{ Number(dia.data.slice(8)) }}
          </span>
          <button
            v-if="podeEditar"
            type="button"
            data-testid="evento-novo"
            class="rounded-md px-1 text-[11px] text-n-slate-10 hover:bg-n-alpha-2 max-sm:flex max-sm:size-11 max-sm:items-center max-sm:justify-center max-sm:text-base"
            :title="t('RAMON.PLANNER.EVENTO.NOVO')"
            :aria-label="t('RAMON.PLANNER.EVENTO.NOVO')"
            @click="emit('evento', { data: dia.data, evento: null })"
          >
            +
          </button>
        </div>
        <button
          v-for="e in dia.eventos"
          :key="`e${e.id}`"
          type="button"
          data-testid="evento"
          :disabled="!podeEditar"
          class="line-clamp-3 break-words rounded-md bg-n-ruby-9/10 px-1.5 py-0.5 text-left text-[10.5px] font-medium text-n-ruby-11"
          :title="e.titulo"
          @click="emit('evento', { data: dia.data, evento: e })"
        >
          {{ e.titulo }}
        </button>
        <div
          v-for="s in slotsVisiveis(dia)"
          :key="s.id"
          class="flex flex-col gap-0.5"
        >
          <button
            type="button"
            :data-testid="s.peca ? 'slot-cheio' : 'slot-vazio'"
            :class="
              s.peca
                ? TOM_FORMATO[s.formato]?.cheio
                : [
                    TOM_FORMATO[s.formato]?.vazio,
                    'border-dashed',
                    sobre === s.id && TOM_FORMATO[s.formato]?.alvo,
                  ]
            "
            class="flex flex-col gap-0.5 rounded-lg px-1.5 py-1 text-left text-[11.5px] leading-tight"
            @click="abrir(s)"
            @dragenter="entrar(s)"
            @dragleave="sair($event, s)"
            @dragover="aceita(s) && $event.preventDefault()"
            @drop.prevent="aceita(s) && soltar($event, s)"
          >
            <span
              class="flex items-center gap-1 text-[10.5px] font-semibold uppercase"
            >
              {{ rotuloFormato(t, s.formato) }}
              <span
                v-if="s.peca"
                :class="[CHIP, tomStatus(s.peca.status)]"
                class="ms-auto !px-1.5 !py-0 !text-[10px] normal-case"
              >
                {{ rotuloStatus(t, s.peca.status) }}
              </span>
            </span>
            <span
              v-if="notasDoSlot(s).notas || opcoesDoSlot(s)"
              class="flex flex-wrap items-center gap-1"
            >
              <SeloNotas
                :notas="notasDoSlot(s).notas"
                :novas="notasDoSlot(s).novas"
                :opcoes="opcoesDoSlot(s)"
              />
            </span>
            <span v-if="s.peca" class="text-n-slate-12">
              {{ s.peca.gancho }}
            </span>
            <template v-else-if="tituloDoSlot(s) || estadoRoteiro(s)">
              <span v-if="tituloDoSlot(s)" class="line-clamp-2 text-n-slate-12">
                {{ tituloDoSlot(s) }}
              </span>
              <SeloRoteiro :estado="estadoRoteiro(s)" />
            </template>
            <span v-else class="text-n-slate-10">
              {{ t('RAMON.PLANNER.VAZIO_HORA', { hora: horaBr(s.inicio) }) }}
            </span>
          </button>
          <span
            v-if="mostraStory(s)"
            :class="
              s.peca?.story ? TOM_FORMATO.story.cheio : TOM_FORMATO.story.vazio
            "
            class="rounded-md px-1.5 py-0.5 text-[10.5px]"
          >
            {{ textoStory(t, s) }}
          </span>
        </div>
        <button
          v-for="p in dia.avulsas"
          :key="`a${p.id}`"
          type="button"
          data-testid="peca-avulsa"
          class="rounded-lg bg-n-alpha-black2 px-1.5 py-1 text-left text-[11px] text-n-slate-12"
          @click="emit('abrir', { tipo: 'peca', id: p.id })"
        >
          {{ p.gancho }}
        </button>
      </div>
    </div>
  </div>
</template>
