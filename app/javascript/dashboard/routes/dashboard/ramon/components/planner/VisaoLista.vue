<script setup>
// Lista do Planner (padrão no celular): uma linha por horário ou peça avulsa, na ordem dos dias.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CHIP, TITULO, TOM } from '../../helpers/ui';
import {
  TOM_FORMATO,
  alvoDoSlot,
  horaBr,
  notasDoSlot,
  opcoesDoSlot,
  estadoRoteiro,
  rotuloStatus,
  tituloDoSlot,
  tomStatus,
} from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';
import { diaCurto } from '../../helpers/dataLocal';
import SeloNotas from './SeloNotas.vue';
import SeloRoteiro from './SeloRoteiro.vue';

const props = defineProps({
  dias: { type: Array, default: () => [] },
  filtro: { type: String, default: '' },
  podeEditar: { type: Boolean, default: false },
});
const emit = defineEmits(['abrir', 'evento']);
const { t } = useI18n();

const linhas = computed(() =>
  props.dias.flatMap(dia => [
    ...(dia.eventos || []).map(e => ({
      chave: `e${e.id}`,
      data: dia.data,
      evento: e,
    })),
    ...dia.slots.map(s => ({
      chave: `s${s.id}`,
      data: dia.data,
      hora: horaBr(s.inicio),
      formato: s.formato,
      peca: s.peca,
      titulo: tituloDoSlot(s),
      roteiro: estadoRoteiro(s),
      ...notasDoSlot(s),
      opcoes: opcoesDoSlot(s),
      alvo: alvoDoSlot(s),
    })),
    ...dia.avulsas.map(p => ({
      chave: `a${p.id}`,
      data: dia.data,
      hora: p.agendado_para ? horaBr(p.agendado_para) : '',
      formato: p.formato,
      peca: p,
      notas: p.notas,
      novas: p.notas_novas,
      alvo: { tipo: 'peca', id: p.id },
    })),
  ])
);
const visiveis = computed(() =>
  linhas.value.filter(
    l => l.evento || !props.filtro || l.formato === props.filtro
  )
);
const COLUNAS = ['DIA', 'HORA', 'FORMATO', 'TEMA', 'STATUS'];
</script>

<template>
  <div
    class="overflow-x-auto rounded-2xl border border-n-weak"
    data-testid="visao-lista"
  >
    <table class="w-full border-collapse text-sm max-sm:block">
      <thead class="max-sm:hidden">
        <tr class="bg-n-solid-2 text-left">
          <th v-for="c in COLUNAS" :key="c" :class="TITULO" class="p-2.5">
            {{ t(`RAMON.PLANNER.LISTA.${c}`) }}
          </th>
        </tr>
      </thead>
      <tbody class="max-sm:block">
        <tr
          v-for="l in visiveis"
          :key="l.chave"
          :data-testid="l.evento ? 'evento-lista' : 'linha-lista'"
          class="min-h-11 border-t border-n-weak hover:bg-n-alpha-2 max-sm:flex max-sm:min-h-14 max-sm:flex-wrap max-sm:items-center max-sm:gap-x-2 max-sm:gap-y-1 max-sm:p-3"
          :class="(!l.evento || podeEditar) && 'cursor-pointer'"
          @click="
            l.evento
              ? podeEditar && emit('evento', { data: l.data, evento: l.evento })
              : emit('abrir', l.alvo)
          "
        >
          <td class="whitespace-nowrap p-2.5 text-n-slate-12 max-sm:p-0">
            {{ diaCurto(l.data) }}
          </td>
          <td
            v-if="l.evento"
            colspan="4"
            class="p-2.5 max-sm:min-w-0 max-sm:flex-1 max-sm:p-0"
          >
            <span :class="[CHIP, TOM.ruby]" :title="l.evento.titulo">
              {{ l.evento.titulo }}
            </span>
          </td>
          <td
            v-if="!l.evento"
            class="p-2.5 font-mono tabular-nums text-n-slate-11 max-sm:p-0"
          >
            {{ l.hora }}
          </td>
          <td v-if="!l.evento" class="p-2.5 max-sm:p-0">
            <span :class="[CHIP, TOM_FORMATO[l.formato]?.cheio]">
              {{ rotuloFormato(t, l.formato) }}
            </span>
          </td>
          <td
            v-if="!l.evento"
            class="h-11 p-2.5 max-sm:order-last max-sm:h-auto max-sm:w-full max-sm:p-0"
          >
            <button
              type="button"
              class="text-left"
              :class="l.peca ? 'text-n-slate-12' : 'italic text-n-slate-10'"
            >
              {{
                l.peca
                  ? l.peca.gancho
                  : l.titulo || t('RAMON.PLANNER.LISTA.VAZIO')
              }}
            </button>
            <span class="ms-1.5 inline-flex items-center gap-1">
              <SeloRoteiro v-if="!l.peca" :estado="l.roteiro" />
              <SeloNotas :notas="l.notas" :novas="l.novas" :opcoes="l.opcoes" />
            </span>
          </td>
          <td v-if="!l.evento" class="p-2.5 max-sm:p-0">
            <span v-if="l.peca" :class="[CHIP, tomStatus(l.peca.status)]">
              {{ rotuloStatus(t, l.peca.status) }}
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
