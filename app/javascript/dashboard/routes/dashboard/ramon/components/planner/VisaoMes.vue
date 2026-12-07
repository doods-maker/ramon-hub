<script setup>
// Mês do Planner: 7 colunas (sáb/dom estreitos, só datas comemorativas), buraco tracejado por horário
// vazio, slot cheio com status e a linha do Story. Soltar peça do "Sem data" no buraco liga os dois.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CHIP, TITULO, TOM } from '../../helpers/ui';
import { TOM_FORMATO } from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';

const props = defineProps({
  dias: { type: Array, default: () => [] },
  mesAtual: { type: String, required: true }, // AAAA-MM
  hoje: { type: String, required: true }, // AAAA-MM-DD
  podeEditar: { type: Boolean, default: false },
  filtro: { type: String, default: '' },
});
const emit = defineEmits(['abrir', 'vincular']);
const { t } = useI18n();

const semanas = computed(() =>
  Array.from({ length: Math.ceil(props.dias.length / 7) }, (_, i) =>
    props.dias.slice(i * 7, i * 7 + 7)
  )
);
const TONS_STATUS = {
  publicado: TOM.teal,
  agendado: TOM.blue,
  montado: TOM.amber,
  publicando: TOM.amber,
  montando: TOM.iris,
  falhou: TOM.ruby,
};
const tomStatus = s => TONS_STATUS[s] || TOM.slate;
const textoStory = s => {
  const st = s.peca?.story?.status;
  return t('RAMON.PLANNER.STORY', {
    status: st ? t(`RAMON.PLANNER.STATUS.${st.toUpperCase()}`) : '—',
  });
};
const hora = inicio =>
  new Date(inicio).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  });
const slotsVisiveis = dia =>
  dia.slots.filter(s => !props.filtro || s.formato === props.filtro);
const abrir = s =>
  emit(
    'abrir',
    s.peca ? { tipo: 'peca', id: s.peca.id } : { tipo: 'slot', id: s.id }
  );
// Só buraco aceita drop, e só editor.
const aceita = slot => props.podeEditar && !slot.peca;
const soltar = (evento, slot) => {
  try {
    const { pecaId, formato } = JSON.parse(
      evento.dataTransfer.getData('text/plain')
    );
    if (formato === slot.formato) emit('vincular', { pecaId, slotId: slot.id });
  } catch {
    // arrastou outra coisa: ignora
  }
};
</script>

<template>
  <div
    class="overflow-hidden rounded-2xl border border-n-weak"
    data-testid="visao-mes"
  >
    <div
      v-for="(semana, i) in semanas"
      :key="i"
      class="grid grid-cols-[repeat(5,minmax(0,1fr))_5.5rem_5.5rem]"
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
        <span
          :class="
            dia.data === hoje
              ? 'self-start rounded-md bg-n-blue-9 px-1.5 font-semibold text-white'
              : 'text-n-slate-10'
          "
          class="text-[11px]"
        >
          {{ Number(dia.data.slice(8)) }}
        </span>
        <p
          v-for="e in dia.eventos"
          :key="`e${e.id}`"
          class="break-words rounded-md bg-n-ruby-9/10 px-1.5 py-0.5 text-[10.5px] font-medium text-n-ruby-11"
        >
          {{ e.titulo }}
        </p>
        <template v-if="j < 5">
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
                  : [TOM_FORMATO[s.formato]?.vazio, 'border-dashed']
              "
              class="flex flex-col gap-0.5 rounded-lg px-1.5 py-1 text-left text-[11.5px] leading-tight"
              @click="abrir(s)"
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
                  {{ t(`RAMON.PLANNER.STATUS.${s.peca.status.toUpperCase()}`) }}
                </span>
              </span>
              <span v-if="s.peca" class="text-n-slate-12">
                {{ s.peca.gancho }}
              </span>
              <span v-else class="text-n-slate-10">
                {{ t('RAMON.PLANNER.VAZIO_HORA', { hora: hora(s.inicio) }) }}
              </span>
            </button>
            <span
              v-if="s.formato !== 'trial_reel'"
              :class="
                s.peca?.story
                  ? TOM_FORMATO.story.cheio
                  : TOM_FORMATO.story.vazio
              "
              class="rounded-md px-1.5 py-0.5 text-[10.5px]"
            >
              {{ textoStory(s) }}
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
        </template>
      </div>
    </div>
  </div>
</template>
