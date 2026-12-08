<script setup>
// Prévia do grid do Instagram: 3 colunas, mais nova no topo. O que vem (rascunho com opções, peça em andamento,
// horário vazio) fica tracejado na cor do formato; embaixo, o feed: publicadas pelo hub + posts reais com números.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  TOM_FORMATO,
  alvoDoSlot,
  ddmm,
  gradeInstagram,
} from '../../helpers/planner';
import { rotuloFormato } from '../../helpers/calendario';
import TituloSlot from './TituloSlot.vue';

const props = defineProps({
  dias: { type: Array, required: true },
  hoje: { type: String, default: undefined }, // AAAA-MM-DD; sem ele, o dia de hoje em São Paulo
  instagram: { type: Object, default: null }, // { conectado, erro?, posts } do ramon_planner/instagram
});
const emit = defineEmits(['abrir']);
const { t } = useI18n();
const grade = computed(() =>
  gradeInstagram(props.dias, props.hoje, props.instagram?.posts || [])
);
const tracejado = formato =>
  `${TOM_FORMATO[formato]?.vazio || 'border border-dashed border-n-slate-9'} bg-n-alpha-1`;
const diaDo = iso =>
  ddmm(
    new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  );
const numeros = post =>
  post
    ? [
        ['i-lucide-heart', post.curtidas, t('RAMON.PLANNER.GRID.CURTIDAS')],
        [
          'i-lucide-message-circle',
          post.comentarios,
          t('RAMON.PLANNER.GRID.COMENTARIOS'),
        ],
        ['i-lucide-eye', post.alcance, t('RAMON.PLANNER.GRID.ALCANCE')],
        ['i-lucide-bookmark', post.salvamentos, t('RAMON.PLANNER.GRID.SALVOS')],
      ].filter(([, valor]) => valor !== null && valor !== undefined)
    : [];
</script>

<template>
  <div data-testid="visao-grid" class="mx-auto w-full max-w-xl">
    <p
      v-if="instagram && (!instagram.conectado || instagram.erro)"
      data-testid="grid-faixa"
      class="mb-3 rounded-md bg-n-amber-9/10 px-3 py-2 text-sm text-n-amber-11"
    >
      {{
        instagram.conectado
          ? t('RAMON.PLANNER.GRID.ERRO', { motivo: instagram.erro })
          : t('RAMON.PLANNER.GRID.NAO_CONECTADO')
      }}
    </p>
    <p v-if="!grade.length" class="text-sm text-n-slate-10">
      {{ t('RAMON.PLANNER.GRID.VAZIO') }}
    </p>
    <div v-else class="grid grid-cols-3 gap-1">
      <div
        v-for="g in grade"
        :key="`${g.tipo}-${(g.peca || g.slot || g.post).id}`"
        class="relative aspect-[4/5]"
      >
        <a
          v-if="g.tipo === 'post'"
          data-testid="grid-post"
          :href="g.post.permalink"
          target="_blank"
          rel="noopener noreferrer"
          :title="t('RAMON.PLANNER.GRID.ABRIR_POST')"
          class="relative flex size-full items-start overflow-hidden rounded-md bg-n-alpha-2 p-1.5"
        >
          <img
            v-if="g.post.capa"
            :src="g.post.capa"
            alt=""
            class="absolute inset-0 size-full object-cover"
          />
          <span
            class="relative rounded bg-n-solid-1 px-1.5 py-0.5 text-xs text-n-slate-12"
          >
            {{ diaDo(g.quando) }}
          </span>
        </a>
        <button
          v-else-if="g.tipo === 'slot'"
          type="button"
          data-testid="grid-slot"
          :class="tracejado(g.slot.formato)"
          class="flex size-full flex-col items-start justify-between gap-1 overflow-hidden rounded-md p-1.5 text-start text-xs"
          @click="emit('abrir', alvoDoSlot(g.slot))"
        >
          <span class="flex gap-1">
            <span>{{ rotuloFormato(t, g.slot.formato) }}</span>
            <span>{{ diaDo(g.quando) }}</span>
          </span>
          <TituloSlot :horario="g.slot" />
        </button>
        <button
          v-else
          type="button"
          data-testid="grid-peca"
          :class="g.planejada ? tracejado(g.peca.formato) : 'bg-n-alpha-2'"
          class="relative flex size-full flex-col items-start justify-end gap-1 overflow-hidden rounded-md p-1.5 text-start"
          @click="emit('abrir', { tipo: 'peca', id: g.peca.id })"
        >
          <img
            v-if="g.peca.capa"
            :src="g.peca.capa"
            alt=""
            :class="g.planejada && 'opacity-50'"
            class="absolute inset-0 size-full object-cover"
          />
          <span
            v-if="g.planejada"
            class="relative rounded bg-n-solid-1 px-1.5 py-0.5 text-xs text-n-slate-12"
          >
            {{
              g.opcoes
                ? t('RAMON.PLANNER.GRID.OPCOES', { n: g.opcoes })
                : t('RAMON.PLANNER.GRID.PLANEJADA')
            }}
          </span>
          <span
            v-if="!g.peca.capa"
            class="relative line-clamp-4 text-xs text-n-slate-12"
          >
            {{ g.peca.gancho }}
          </span>
        </button>
        <a
          v-if="g.tipo === 'peca' && !g.planejada && g.peca.permalink"
          data-testid="grid-link"
          :href="g.peca.permalink"
          target="_blank"
          rel="noopener noreferrer"
          class="absolute end-1 top-1 flex size-11 items-center justify-center rounded-full bg-n-solid-1 text-n-blue-11 underline"
          :title="t('RAMON.PLANNER.GRID.ABRIR_POST')"
        >
          <span class="i-lucide-external-link size-4" />
        </a>
        <ul
          v-if="numeros(g.post).length"
          data-testid="grid-numeros"
          class="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap gap-x-2 rounded-b-md bg-n-solid-1/90 px-1.5 py-0.5 text-xs text-n-slate-12"
        >
          <li
            v-for="[icone, valor, rotulo] in numeros(g.post)"
            :key="rotulo"
            class="flex items-center gap-0.5"
            :title="rotulo"
          >
            <span :class="icone" class="size-3" aria-hidden="true" />
            <span class="sr-only">{{ rotulo }}</span>
            {{ valor }}
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
