<script setup>
// Mês do Planner: 7 colunas (sáb/dom com metade da largura, nunca abaixo de 3.5rem). Cada horário é uma linha mini
// (miniatura da capa prevista + título numa linha + bolinha de status, legenda embaixo); buraco tracejado aceita a
// peça arrastada do "Sem data". O Story de chamada fica só na Semana e na Lista (limpa o Mês).
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { TITULO, TEXTO_META } from '../../helpers/ui';
import {
  TOM_FORMATO,
  horaBr,
  notasDoSlot,
  opcoesDoSlot,
  pontoDoSlot,
  rotuloStatus,
  slotsDoFiltro,
  temTemaOuRoteiro,
  tituloDoSlot,
} from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';
import CapaPrevista from './CapaPrevista.vue';
import SeloNotas from './SeloNotas.vue';
import TituloSlot from './TituloSlot.vue';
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
const legenda = computed(() => [
  ['bg-n-amber-9', t('RAMON.PLANNER.LEGENDA.OPCOES')],
  ['bg-n-violet-9', t('RAMON.PLANNER.LEGENDA.ROTEIRO')],
  ['bg-n-teal-9', t('RAMON.PLANNER.LEGENDA.APROVADA')],
]);
</script>

<template>
  <div data-testid="visao-mes">
    <div class="overflow-hidden rounded-2xl border border-n-weak">
      <div
        v-for="(semana, i) in semanas"
        :key="i"
        class="grid grid-cols-[repeat(5,minmax(0,2fr))_repeat(2,minmax(3.5rem,1fr))]"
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
            class="line-clamp-3 break-words rounded-md bg-n-ruby-9/10 px-1.5 py-0.5 text-left text-[11px] font-medium text-n-ruby-11"
            :title="e.titulo"
            @click="emit('evento', { data: dia.data, evento: e })"
          >
            {{ e.titulo }}
          </button>
          <template v-for="s in slotsVisiveis(dia)" :key="s.id">
            <!-- Trial Reel: linha compacta tracejada -->
            <button
              v-if="s.formato === 'trial_reel'"
              type="button"
              :data-testid="s.peca ? 'slot-cheio' : 'slot-vazio'"
              :class="[
                TOM_FORMATO.trial_reel.vazio,
                sobre === s.id && TOM_FORMATO.trial_reel.alvo,
              ]"
              class="flex min-w-0 items-center gap-1 rounded-lg px-1.5 py-1 text-left text-[11px]"
              :title="s.peca?.gancho || tituloDoSlot(s) || ''"
              @click="abrir(s)"
              @dragenter="entrar(s)"
              @dragleave="sair($event, s)"
              @dragover="aceita(s) && $event.preventDefault()"
              @drop.prevent="aceita(s) && soltar($event, s)"
            >
              <span
                :class="TOM_FORMATO.trial_reel.icone"
                class="size-3 flex-none"
              />
              <span class="truncate">{{ rotuloFormato(t, s.formato) }}</span>
              <span class="font-mono tabular-nums">{{ horaBr(s.inicio) }}</span>
              <SeloNotas
                :notas="notasDoSlot(s).notas"
                :novas="notasDoSlot(s).novas"
              />
            </button>
            <!-- Linha mini: miniatura + título numa linha + bolinha de status -->
            <button
              v-else
              type="button"
              :data-testid="s.peca ? 'slot-cheio' : 'slot-vazio'"
              :class="[
                TEXTO_META,
                s.peca
                  ? [
                      s.formato === 'reel'
                        ? TOM_FORMATO.reel.vazio
                        : 'border border-solid border-n-weak',
                      j > 4 ? 'bg-n-solid-1' : 'bg-n-solid-2',
                    ]
                  : [
                      TOM_FORMATO[s.formato]?.vazio,
                      sobre === s.id && TOM_FORMATO[s.formato]?.alvo,
                    ],
              ]"
              class="flex min-w-0 items-center gap-1.5 rounded-lg p-1 text-left"
              :title="s.peca?.gancho || tituloDoSlot(s) || ''"
              @click="abrir(s)"
              @dragenter="entrar(s)"
              @dragleave="sair($event, s)"
              @dragover="aceita(s) && $event.preventDefault()"
              @drop.prevent="aceita(s) && soltar($event, s)"
            >
              <CapaPrevista
                v-if="s.peca || temTemaOuRoteiro(s)"
                tamanho="mini"
                :gancho="s.peca?.gancho"
                :formato="s.formato"
                :capa="s.peca?.capa"
              />
              <span v-else class="i-lucide-plus size-3.5 flex-none" />
              <span class="flex min-w-0 flex-col gap-0.5">
                <template v-if="s.peca">
                  <span class="truncate text-xs font-medium text-n-slate-12">
                    {{ s.peca.gancho }}
                  </span>
                  <span
                    class="flex min-w-0 flex-wrap items-center gap-1 text-[11px] text-n-slate-10"
                  >
                    <span
                      data-testid="ponto-status"
                      :class="pontoDoSlot(s)"
                      class="size-[7px] flex-none rounded-full"
                    />
                    <span class="truncate">
                      {{
                        opcoesDoSlot(s)
                          ? t('RAMON.PLANNER.OPCOES', { n: opcoesDoSlot(s) })
                          : rotuloStatus(t, s.peca.status)
                      }}
                    </span>
                    <SeloNotas
                      :notas="notasDoSlot(s).notas"
                      :novas="notasDoSlot(s).novas"
                    />
                  </span>
                </template>
                <template v-else>
                  <TituloSlot :horario="s" vazio-com-hora compacto />
                  <span
                    v-if="notasDoSlot(s).notas"
                    class="flex flex-wrap items-center gap-1"
                  >
                    <SeloNotas
                      :notas="notasDoSlot(s).notas"
                      :novas="notasDoSlot(s).novas"
                    />
                  </span>
                </template>
              </span>
            </button>
          </template>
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
    <p
      data-testid="legenda-mes"
      class="mt-2.5 flex flex-wrap gap-3.5 text-xs text-n-slate-10"
    >
      <span
        v-for="[cor, texto] in legenda"
        :key="cor"
        class="flex items-center gap-1.5"
      >
        <span :class="cor" class="size-[7px] rounded-full" />
        {{ texto }}
      </span>
    </p>
  </div>
</template>
