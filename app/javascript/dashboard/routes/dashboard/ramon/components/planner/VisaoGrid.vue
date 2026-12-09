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
import { diaSp } from '../../helpers/dataLocal';
import { rotuloFormato } from '../../helpers/calendario';
import TituloSlot from './TituloSlot.vue';

const props = defineProps({
  dias: { type: Array, required: true },
  hoje: { type: String, default: undefined }, // AAAA-MM-DD; sem ele, o dia de hoje em São Paulo
  instagram: { type: Object, default: null }, // { conectado, erro?, posts } do ramon_planner/instagram
});
const emit = defineEmits(['abrir']);
const { t } = useI18n();
const tracejado = formato =>
  `${TOM_FORMATO[formato]?.vazio || 'border border-dashed border-n-slate-9'} bg-n-alpha-1`;
const diaDo = iso => ddmm(diaSp(iso));
const saldo = n => (n > 0 ? `+${n}` : String(n));
const numerosDo = post =>
  [
    {
      icone: 'i-lucide-heart',
      valor: post?.curtidas,
      rotulo: t('RAMON.PLANNER.GRID.CURTIDAS'),
    },
    {
      icone: 'i-lucide-message-circle',
      valor: post?.comentarios,
      rotulo: t('RAMON.PLANNER.GRID.COMENTARIOS'),
    },
    {
      icone: 'i-lucide-eye',
      valor: post?.alcance,
      rotulo: t('RAMON.PLANNER.GRID.ALCANCE'),
    },
    {
      icone: 'i-lucide-bookmark',
      valor: post?.salvamentos,
      rotulo: t('RAMON.PLANNER.GRID.SALVOS'),
    },
    // Leads que o post trouxe (comentário→Direct, story, post compartilhado): só aparece com 1+.
    {
      icone: 'i-lucide-user-plus',
      valor: post?.leads || null,
      rotulo: t('RAMON.PLANNER.GRID.LEADS'),
    },
    // Saldo de seguidores do dia em que o post saiu (Ramon::IgSeguidoresJob): só com dado e diferente de 0.
    {
      icone: 'i-lucide-user-round-plus',
      valor: post?.seguidores_dia ? saldo(post.seguidores_dia) : null,
      rotulo: t('RAMON.PLANNER.GRID.SEGUIDORES'),
    },
  ].filter(n => n.valor !== null && n.valor !== undefined);
const celulas = computed(() =>
  gradeInstagram(props.dias, props.hoje, props.instagram?.posts || []).map(
    c => ({ ...c, numeros: numerosDo(c.post) })
  )
);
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
    <p v-if="!celulas.length" class="text-sm text-n-slate-10">
      {{ t('RAMON.PLANNER.GRID.VAZIO') }}
    </p>
    <div v-else class="grid grid-cols-3 gap-1">
      <div
        v-for="celula in celulas"
        :key="celula.id"
        class="relative aspect-[4/5]"
      >
        <a
          v-if="celula.tipo === 'post'"
          data-testid="grid-post"
          :href="celula.post.permalink"
          target="_blank"
          rel="noopener noreferrer"
          :title="t('RAMON.PLANNER.GRID.ABRIR_POST')"
          class="relative flex size-full items-start overflow-hidden rounded-md bg-n-alpha-2 p-1.5"
        >
          <img
            v-if="celula.post.capa"
            :src="celula.post.capa"
            alt=""
            class="absolute inset-0 size-full object-cover"
          />
          <span
            class="relative rounded bg-n-solid-1 px-1.5 py-0.5 text-xs text-n-slate-12"
          >
            {{ diaDo(celula.quando) }}
          </span>
        </a>
        <button
          v-else-if="celula.tipo === 'slot'"
          type="button"
          data-testid="grid-slot"
          :class="tracejado(celula.slot.formato)"
          class="flex size-full flex-col items-start justify-between gap-1 overflow-hidden rounded-md p-1.5 text-start text-xs"
          @click="emit('abrir', alvoDoSlot(celula.slot))"
        >
          <span class="flex gap-1">
            <span>{{ rotuloFormato(t, celula.slot.formato) }}</span>
            <span>{{ diaDo(celula.quando) }}</span>
          </span>
          <TituloSlot :horario="celula.slot" />
        </button>
        <button
          v-else
          type="button"
          data-testid="grid-peca"
          :class="
            celula.planejada ? tracejado(celula.peca.formato) : 'bg-n-alpha-2'
          "
          class="relative flex size-full flex-col items-start justify-end gap-1 overflow-hidden rounded-md p-1.5 text-start"
          @click="emit('abrir', { tipo: 'peca', id: celula.peca.id })"
        >
          <img
            v-if="celula.peca.capa"
            :src="celula.peca.capa"
            alt=""
            :class="celula.planejada && 'opacity-50'"
            class="absolute inset-0 size-full object-cover"
          />
          <span
            v-if="celula.planejada"
            class="relative rounded bg-n-solid-1 px-1.5 py-0.5 text-xs text-n-slate-12"
          >
            {{
              celula.opcoes
                ? t('RAMON.PLANNER.GRID.OPCOES', { n: celula.opcoes })
                : t('RAMON.PLANNER.GRID.PLANEJADA')
            }}
          </span>
          <span
            v-if="!celula.peca.capa"
            class="relative line-clamp-4 text-xs text-n-slate-12"
          >
            {{ celula.peca.gancho }}
          </span>
        </button>
        <a
          v-if="
            celula.tipo === 'peca' && !celula.planejada && celula.peca.permalink
          "
          data-testid="grid-link"
          :href="celula.peca.permalink"
          target="_blank"
          rel="noopener noreferrer"
          class="absolute end-1 top-1 flex size-11 items-center justify-center rounded-full bg-n-solid-1 text-n-blue-11 underline"
          :title="t('RAMON.PLANNER.GRID.ABRIR_POST')"
        >
          <span class="i-lucide-external-link size-4" />
        </a>
        <ul
          v-if="celula.numeros.length"
          data-testid="grid-numeros"
          class="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap gap-x-2 rounded-b-md bg-n-solid-1/90 px-1.5 py-0.5 text-xs text-n-slate-12"
        >
          <li
            v-for="n in celula.numeros"
            :key="n.icone"
            class="flex items-center gap-0.5"
            :title="n.rotulo"
          >
            <span :class="n.icone" class="size-3" aria-hidden="true" />
            <span class="sr-only">{{ n.rotulo }}</span>
            {{ n.valor }}
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
