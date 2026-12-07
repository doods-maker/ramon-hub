<script setup>
// Lista do Planner (padrão no celular): uma linha por horário ou peça avulsa, na ordem dos dias.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CHIP, TITULO } from '../../helpers/ui';
import { TOM_FORMATO, horaBr, tomStatus } from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';

const props = defineProps({
  dias: { type: Array, default: () => [] },
  filtro: { type: String, default: '' },
});
const emit = defineEmits(['abrir']);
const { t } = useI18n();

const ddmm = data => `${data.slice(8)}/${data.slice(5, 7)}`;
const linhas = computed(() =>
  props.dias.flatMap(dia => [
    ...dia.slots.map(s => ({
      chave: `s${s.id}`,
      data: dia.data,
      hora: horaBr(s.inicio),
      formato: s.formato,
      peca: s.peca,
      alvo: s.peca
        ? { tipo: 'peca', id: s.peca.id }
        : { tipo: 'slot', id: s.id },
    })),
    ...dia.avulsas.map(p => ({
      chave: `a${p.id}`,
      data: dia.data,
      hora: p.agendado_para ? horaBr(p.agendado_para) : '',
      formato: p.formato,
      peca: p,
      alvo: { tipo: 'peca', id: p.id },
    })),
  ])
);
const visiveis = computed(() =>
  linhas.value.filter(l => !props.filtro || l.formato === props.filtro)
);
const COLUNAS = ['DIA', 'HORA', 'FORMATO', 'TEMA', 'STATUS'];
</script>

<template>
  <div
    class="overflow-x-auto rounded-2xl border border-n-weak"
    data-testid="visao-lista"
  >
    <table class="w-full border-collapse text-sm">
      <thead>
        <tr class="bg-n-solid-2 text-left">
          <th v-for="c in COLUNAS" :key="c" :class="TITULO" class="p-2.5">
            {{ t(`RAMON.PLANNER.LISTA.${c}`) }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="l in visiveis"
          :key="l.chave"
          data-testid="linha-lista"
          class="min-h-11 cursor-pointer border-t border-n-weak hover:bg-n-alpha-2"
          @click="emit('abrir', l.alvo)"
        >
          <td class="whitespace-nowrap p-2.5 text-n-slate-12">
            {{ ddmm(l.data) }}
          </td>
          <td class="p-2.5 font-mono tabular-nums text-n-slate-11">
            {{ l.hora }}
          </td>
          <td class="p-2.5">
            <span :class="[CHIP, TOM_FORMATO[l.formato]?.cheio]">
              {{ rotuloFormato(t, l.formato) }}
            </span>
          </td>
          <td class="h-11 p-2.5">
            <button
              type="button"
              class="text-left"
              :class="l.peca ? 'text-n-slate-12' : 'italic text-n-slate-10'"
            >
              {{ l.peca ? l.peca.gancho : t('RAMON.PLANNER.LISTA.VAZIO') }}
            </button>
          </td>
          <td class="p-2.5">
            <span v-if="l.peca" :class="[CHIP, tomStatus(l.peca.status)]">
              {{ t(`RAMON.PLANNER.STATUS.${l.peca.status.toUpperCase()}`) }}
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
