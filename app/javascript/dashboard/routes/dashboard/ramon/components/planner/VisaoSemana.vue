<script setup>
// Semana do Planner: 5 colunas (seg–sex), cartão grande com capa, buraco para soltar peça do "Sem data"
// e a linha do Story de chamada. Sáb/dom ficam no Mês.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CHIP, TITULO } from '../../helpers/ui';
import {
  TOM_FORMATO,
  horaBr,
  soltarNoSlot,
  textoStory,
  tomStatus,
} from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';

const props = defineProps({
  dias: { type: Array, default: () => [] },
  podeEditar: { type: Boolean, default: false },
  filtro: { type: String, default: '' },
});
const emit = defineEmits(['abrir', 'vincular', 'evento']);
const { t } = useI18n();

const uteis = computed(() => props.dias.slice(0, 5));
const slotsVisiveis = dia =>
  dia.slots.filter(s => !props.filtro || s.formato === props.filtro);
const abrir = s =>
  emit(
    'abrir',
    s.peca ? { tipo: 'peca', id: s.peca.id } : { tipo: 'slot', id: s.id }
  );
const aceita = slot => props.podeEditar && !slot.peca;
const soltar = (evento, slot) => soltarNoSlot(evento, slot, emit);
const ddmm = data => `${data.slice(8)}/${data.slice(5, 7)}`;
</script>

<template>
  <div
    class="grid grid-cols-1 gap-2.5 md:grid-cols-5"
    data-testid="visao-semana"
  >
    <section
      v-for="(dia, i) in uteis"
      :key="dia.data"
      data-testid="coluna-dia"
      :data-dia="dia.data"
      class="flex min-h-72 flex-col gap-2 rounded-2xl border border-n-weak bg-n-solid-2 p-2.5"
    >
      <h4 :class="TITULO" class="flex items-center justify-between">
        <span>
          {{ t(`RAMON.PLANNER.DIA_SEMANA.${i + 1}`) }} {{ ddmm(dia.data) }}
        </span>
        <button
          v-if="podeEditar"
          type="button"
          data-testid="evento-novo"
          class="rounded-md px-1 text-n-slate-10 hover:bg-n-alpha-2"
          :title="t('RAMON.PLANNER.EVENTO.NOVO')"
          :aria-label="t('RAMON.PLANNER.EVENTO.NOVO')"
          @click="emit('evento', { data: dia.data, evento: null })"
        >
          +
        </button>
      </h4>
      <button
        v-for="e in dia.eventos"
        :key="`e${e.id}`"
        type="button"
        data-testid="evento"
        :disabled="!podeEditar"
        class="break-words rounded-md bg-n-ruby-9/10 px-1.5 py-0.5 text-left text-[10.5px] font-medium text-n-ruby-11"
        @click="emit('evento', { data: dia.data, evento: e })"
      >
        {{ e.titulo }}
      </button>
      <div
        v-for="s in slotsVisiveis(dia)"
        :key="s.id"
        class="flex flex-col gap-1.5"
      >
        <button
          v-if="s.peca"
          type="button"
          data-testid="slot-cheio"
          class="flex flex-col gap-1.5 rounded-xl border border-n-weak bg-n-solid-1 p-2 text-left"
          @click="abrir(s)"
        >
          <span class="flex items-center gap-1">
            <span :class="[CHIP, TOM_FORMATO[s.formato]?.cheio]">
              {{ rotuloFormato(t, s.formato) }}
            </span>
            <span :class="[CHIP, tomStatus(s.peca.status)]" class="ms-auto">
              {{ t(`RAMON.PLANNER.STATUS.${s.peca.status.toUpperCase()}`) }}
            </span>
          </span>
          <img
            v-if="s.peca.capa"
            :src="s.peca.capa"
            alt=""
            class="h-24 w-full rounded-lg object-cover"
          />
          <span class="text-xs text-n-slate-12">{{ s.peca.gancho }}</span>
        </button>
        <button
          v-else
          type="button"
          data-testid="slot-vazio"
          :class="TOM_FORMATO[s.formato]?.vazio"
          class="flex flex-col items-center gap-0.5 rounded-xl px-2 py-4 text-center text-xs"
          @click="abrir(s)"
          @dragover="aceita(s) && $event.preventDefault()"
          @drop.prevent="aceita(s) && soltar($event, s)"
        >
          <span class="font-semibold">
            {{ t('RAMON.PLANNER.VAZIO_HORA', { hora: horaBr(s.inicio) }) }}
            · {{ rotuloFormato(t, s.formato) }}
          </span>
          <span class="text-n-slate-10">
            {{ t('RAMON.PLANNER.SEMANA.BURACO') }}
          </span>
        </button>
        <span
          v-if="s.formato !== 'trial_reel'"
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
        class="rounded-lg bg-n-alpha-black2 px-1.5 py-1 text-left text-xs text-n-slate-12"
        @click="emit('abrir', { tipo: 'peca', id: p.id })"
      >
        {{ p.gancho }}
      </button>
    </section>
  </div>
</template>
