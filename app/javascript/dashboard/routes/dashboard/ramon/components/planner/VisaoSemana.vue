<script setup>
// Semana do Planner: 5 colunas (seg–sex). Peça = capa prevista (o gancho como card do feed) + formato, hora e o
// selo da ação; horário com tema = cartão tracejado do formato; buraco = quadrado tracejado com "+" (aceita a peça
// arrastada do "Sem data"); Story e Trial Reel em linha compacta. Sáb/dom ficam no Mês.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CHIP, TITULO, TOM } from '../../helpers/ui';
import {
  TOM_FORMATO,
  horaBr,
  mostraStory,
  notasDoSlot,
  opcoesDoSlot,
  rotuloStatus,
  slotsDoFiltro,
  temTemaOuRoteiro,
  textoStory,
  tituloDoSlot,
  tomStatus,
} from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';
import CapaPrevista from './CapaPrevista.vue';
import SeloNotas from './SeloNotas.vue';
import TituloSlot from './TituloSlot.vue';
import { useSlotsDoDia } from './useSlotsDoDia';

const props = defineProps({
  dias: { type: Array, default: () => [] },
  podeEditar: { type: Boolean, default: false },
  filtro: { type: String, default: '' },
});
const emit = defineEmits(['abrir', 'vincular', 'evento']);
const { t } = useI18n();

const uteis = computed(() => props.dias.slice(0, 5));
const slotsVisiveis = dia => slotsDoFiltro(dia, props.filtro);
const { abrir, aceita, sobre, entrar, sair, soltar } = useSlotsDoDia(
  props,
  emit,
  t
);
// Fundo do cartão tracejado: o tom do formato, mais forte enquanto a peça arrastada está em cima.
const fundoTracejado = s =>
  sobre.value === s.id
    ? TOM_FORMATO[s.formato]?.alvo
    : TOM_FORMATO[s.formato]?.cheio;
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
      class="flex min-h-72 flex-col gap-2.5 rounded-2xl border border-n-weak bg-n-solid-2 p-2.5"
    >
      <h4 class="flex items-baseline gap-1.5">
        <span
          class="text-2xl font-semibold leading-none tracking-[-0.02em] text-n-slate-12"
        >
          {{ Number(dia.data.slice(8)) }}
        </span>
        <span :class="TITULO">
          {{ t(`RAMON.PLANNER.DIA_SEMANA.${i + 1}`) }}
        </span>
        <button
          v-if="podeEditar"
          type="button"
          data-testid="evento-novo"
          class="ms-auto rounded-md px-1 text-n-slate-10 hover:bg-n-alpha-2 max-sm:flex max-sm:size-11 max-sm:items-center max-sm:justify-center max-sm:text-base"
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
        class="break-words rounded-md bg-n-ruby-9/10 px-1.5 py-0.5 text-left text-[11px] font-medium text-n-ruby-11"
        @click="emit('evento', { data: dia.data, evento: e })"
      >
        {{ e.titulo }}
      </button>
      <div
        v-for="s in slotsVisiveis(dia)"
        :key="s.id"
        class="flex flex-col gap-1.5"
      >
        <!-- Trial Reel: linha compacta tracejada (cheia ou buraco) -->
        <button
          v-if="s.formato === 'trial_reel'"
          type="button"
          :data-testid="s.peca ? 'slot-cheio' : 'slot-vazio'"
          :class="[
            TOM_FORMATO.trial_reel.vazio,
            sobre === s.id && TOM_FORMATO.trial_reel.alvo,
          ]"
          class="flex flex-wrap items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-[11px]"
          @click="abrir(s)"
          @dragenter="entrar(s)"
          @dragleave="sair($event, s)"
          @dragover="aceita(s) && $event.preventDefault()"
          @drop.prevent="aceita(s) && soltar($event, s)"
        >
          <span :class="TOM_FORMATO.trial_reel.icone" class="size-3.5" />
          <span class="font-semibold">{{ rotuloFormato(t, s.formato) }}</span>
          <span class="font-mono tabular-nums">{{ horaBr(s.inicio) }}</span>
          <span
            v-if="s.peca?.gancho || tituloDoSlot(s)"
            class="w-full text-n-slate-12"
          >
            {{ s.peca?.gancho || tituloDoSlot(s) }}
          </span>
          <span
            v-if="s.peca"
            :class="[CHIP, tomStatus(s.peca.status)]"
            class="!px-1.5 !py-0 !text-[11px]"
          >
            {{ rotuloStatus(t, s.peca.status) }}
          </span>
          <SeloNotas
            :notas="notasDoSlot(s).notas"
            :novas="notasDoSlot(s).novas"
            :opcoes="opcoesDoSlot(s)"
          />
        </button>
        <!-- Peça: capa prevista + formato, hora e o selo da ação -->
        <button
          v-else-if="s.peca"
          type="button"
          data-testid="slot-cheio"
          class="flex flex-col overflow-hidden rounded-xl border border-solid border-n-weak bg-n-solid-1 p-0 text-left transition hover:-translate-y-px hover:border-n-blue-9"
          @click="abrir(s)"
        >
          <CapaPrevista
            :gancho="s.peca.gancho"
            :formato="s.formato"
            :tese="s.tese"
            :capa="s.peca.capa"
          />
          <span class="flex flex-col gap-1.5 p-2">
            <span class="flex flex-wrap items-center gap-1.5">
              <span :class="[CHIP, TOM_FORMATO[s.formato]?.cheio]">
                <span :class="TOM_FORMATO[s.formato]?.icone" class="size-3" />
                {{ rotuloFormato(t, s.formato) }}
              </span>
              <span class="font-mono text-xs tabular-nums text-n-slate-10">
                {{ horaBr(s.inicio) }}
              </span>
            </span>
            <span class="flex flex-wrap items-center gap-1">
              <span
                v-if="opcoesDoSlot(s)"
                data-testid="cartao-opcoes"
                :class="[CHIP, TOM.amber]"
              >
                <span class="i-lucide-layers-3 size-3" />
                {{ t('RAMON.PLANNER.OPCOES_ESCOLHER', { n: opcoesDoSlot(s) }) }}
              </span>
              <span v-else :class="[CHIP, tomStatus(s.peca.status)]">
                <span
                  v-if="s.peca.status === 'aprovado'"
                  data-testid="selo-aprovada"
                  class="i-lucide-check size-3"
                />
                {{ rotuloStatus(t, s.peca.status) }}
              </span>
              <SeloNotas
                :notas="notasDoSlot(s).notas"
                :novas="notasDoSlot(s).novas"
              />
            </span>
          </span>
        </button>
        <!-- Sem peça: com tema = cartão tracejado do formato; sem = buraco com "+" -->
        <button
          v-else
          type="button"
          data-testid="slot-vazio"
          :class="
            temTemaOuRoteiro(s)
              ? [
                  TOM_FORMATO[s.formato]?.vazio,
                  fundoTracejado(s),
                  'items-start text-left',
                ]
              : [
                  TOM_FORMATO[s.formato]?.vazio,
                  sobre === s.id && TOM_FORMATO[s.formato]?.alvo,
                  'min-h-36 items-center justify-center text-center',
                ]
          "
          class="flex flex-col gap-1.5 rounded-xl p-2.5 text-xs"
          @click="abrir(s)"
          @dragenter="entrar(s)"
          @dragleave="sair($event, s)"
          @dragover="aceita(s) && $event.preventDefault()"
          @drop.prevent="aceita(s) && soltar($event, s)"
        >
          <template v-if="temTemaOuRoteiro(s)">
            <span class="flex flex-wrap items-center gap-1.5">
              <span :class="[CHIP, TOM_FORMATO[s.formato]?.cheio]">
                <span :class="TOM_FORMATO[s.formato]?.icone" class="size-3" />
                {{ rotuloFormato(t, s.formato) }}
              </span>
              <span class="font-mono tabular-nums text-n-slate-10">
                {{ horaBr(s.inicio) }}
              </span>
            </span>
            <span class="flex flex-col gap-1.5 text-[13px] font-medium">
              <TituloSlot :horario="s" />
            </span>
          </template>
          <template v-else>
            <span class="i-lucide-plus size-5" />
            <span class="font-semibold">
              {{ t('RAMON.PLANNER.VAZIO_HORA', { hora: horaBr(s.inicio) }) }}
              · {{ rotuloFormato(t, s.formato) }}
            </span>
            <span class="text-n-slate-10">
              {{ t('RAMON.PLANNER.SEMANA.BURACO') }}
            </span>
          </template>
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
        </button>
        <span
          v-if="mostraStory(s)"
          data-testid="linha-story"
          :class="
            s.peca?.story ? TOM_FORMATO.story.cheio : TOM_FORMATO.story.vazio
          "
          class="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px]"
        >
          <span :class="TOM_FORMATO.story.icone" class="size-3.5 flex-none" />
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
