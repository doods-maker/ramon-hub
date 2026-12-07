<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAdmin } from 'dashboard/composables/useAdmin';
import { secoesIntranet, grupoDaRota, linkDaAba } from '../helpers/navIntranet';
import { usePainelAgentes } from '../composables/usePainelAgentes';
import { useJuridico } from '../composables/useJuridico';
import {
  FOCO_ANEL,
  ICONE_LATERAL,
  ITEM_LATERAL,
  ITEM_LATERAL_ATIVO,
  ITEM_LATERAL_INATIVO,
  TITULO_GRUPO_LATERAL,
} from '../helpers/ui';

defineProps({
  isMobileSidebarOpen: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['closeMobileSidebar']);

const { t } = useI18n();
const route = useRoute();
const { accountScopedRoute } = useAccount();
const { isAdmin } = useAdmin();

// Grupos e abas: helpers/navIntranet.js. O item leva à 1ª aba visível e
// acende em qualquer rota das suas abas.
const { url: painelAgentes } = usePainelAgentes();
const juridico = useJuridico();
const sections = computed(() =>
  secoesIntranet(isAdmin.value, !!painelAgentes.value, juridico.value)
);

const ativo = computed(
  () =>
    grupoDaRota(
      route.name,
      isAdmin.value,
      !!painelAgentes.value,
      route.query,
      juridico.value
    )?.key
);
const isActive = grupo => grupo.key === ativo.value;

// Seções recolhíveis (chave = label). ponytail: não guarda entre recargas
// (o menu fica montado enquanto se navega na Intranet); localStorage se ele pedir.
const recolhidas = ref(new Set());
const aberta = secao => !recolhidas.value.has(secao.label);
const alternar = secao => {
  const novo = new Set(recolhidas.value);
  if (!novo.delete(secao.label)) novo.add(secao.label);
  recolhidas.value = novo;
};
// Entrar numa página de seção recolhida reabre a seção.
watch(ativo, chave => {
  const secao = sections.value.find(x => x.grupos.some(g => g.key === chave));
  if (secao && !aberta(secao)) alternar(secao);
});

const destino = grupo => {
  const { name, params, query } = linkDaAba(grupo.abas[0]);
  return accountScopedRoute(name, params, query);
};
</script>

<template>
  <!-- Backdrop mobile: toque fecha o drawer (desktop = sem backdrop) -->
  <div
    v-if="isMobileSidebarOpen"
    class="fixed inset-0 z-30 bg-black/40 md:hidden"
    @click="emit('closeMobileSidebar')"
  />
  <aside
    class="flex flex-col w-[200px] h-full py-2 overflow-y-auto bg-n-solid-1 border-r border-n-weak fixed top-0 ltr:left-0 rtl:right-0 z-40 md:relative md:flex-shrink-0 md:ltr:translate-x-0 md:rtl:translate-x-0 transition-transform duration-200 ease-out"
    :class="{
      'shadow-lg md:shadow-none': isMobileSidebarOpen,
      'ltr:-translate-x-full rtl:translate-x-full md:translate-x-0':
        !isMobileSidebarOpen,
    }"
  >
    <h2
      class="px-4 pt-1.5 pb-1 text-base font-semibold leading-6 text-n-slate-12"
    >
      {{ t('RAMON.NAV.TITLE') }}
    </h2>
    <!-- Mobile: a rail de mundos fica oculta — atalhos pro outro mundo e pro sino -->
    <router-link
      :to="accountScopedRoute('home')"
      class="md:hidden flex items-center gap-2 mx-2 mb-1 px-2 py-1.5 text-sm rounded-lg text-n-slate-11 border border-n-weak hover:bg-n-alpha-1"
      @click="emit('closeMobileSidebar')"
    >
      <span class="i-lucide-messages-square size-4" />
      {{ t('RAMON.RAIL.CONVERSAS') }}
    </router-link>
    <router-link
      :to="accountScopedRoute('inbox_view')"
      class="md:hidden flex items-center gap-2 mx-2 mb-3 px-2 py-1.5 text-sm rounded-lg text-n-slate-11 border border-n-weak hover:bg-n-alpha-1"
      @click="emit('closeMobileSidebar')"
    >
      <span class="i-lucide-bell size-4" />
      {{ t('RAMON.SINO.TITULO') }}
    </router-link>
    <div v-for="section in sections" :key="section.label" class="px-2">
      <button
        type="button"
        :class="[TITULO_GRUPO_LATERAL, FOCO_ANEL]"
        :aria-expanded="String(aberta(section))"
        @click="alternar(section)"
      >
        {{ t(section.label) }}
        <span
          class="i-lucide-chevron-down size-3 transition-transform duration-100"
          :class="{ '-rotate-90': !aberta(section) }"
        />
      </button>
      <nav v-show="aberta(section)" class="flex flex-col">
        <router-link
          v-for="grupo in section.grupos"
          :key="grupo.key"
          :to="destino(grupo)"
          :title="t(grupo.label)"
          :class="[
            ITEM_LATERAL,
            isActive(grupo) ? ITEM_LATERAL_ATIVO : ITEM_LATERAL_INATIVO,
          ]"
          :aria-current="isActive(grupo) ? 'page' : undefined"
        >
          <span :class="[grupo.icon, ICONE_LATERAL]" />
          <span class="truncate">{{ t(grupo.label) }}</span>
        </router-link>
      </nav>
    </div>
  </aside>
</template>
