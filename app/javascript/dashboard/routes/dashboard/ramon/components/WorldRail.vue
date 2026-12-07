<script setup>
import { computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAccount } from 'dashboard/composables/useAccount';
import { useUISettings } from 'dashboard/composables/useUISettings';
import SidebarProfileMenu from 'next/sidebar/SidebarProfileMenu.vue';
import SinoNotificacoes from './SinoNotificacoes.vue';
import { DEFAULT_EXTERNAL_SHORTCUTS } from '../externalShortcutsDefaults';
import { applyWorldChrome } from '../helpers/worldChrome';
import { FOCO_ANEL } from '../helpers/ui';

const { t } = useI18n();
const route = useRoute();
const { accountScopedRoute } = useAccount();
const { uiSettings } = useUISettings();

// Servido pelo Rails em /public — binding evita o Vite tentar resolver no build.
const monogramUrl = '/brand-assets/ramon-monogram.png';

const ROTULO =
  'mt-2 text-[10px] font-semibold uppercase leading-4 tracking-[0.06em] text-n-slate-11';
// Pele comum dos atalhos externos e do "+" (hover leve sobre o #121212).
const BOTAO_EXTERNO = [
  'flex h-10 w-14 items-center justify-center rounded-xl text-n-slate-10 hover:bg-n-alpha-1 hover:text-n-slate-12',
  FOCO_ANEL,
];

const isIntranet = computed(() => route.meta?.world === 'intranet');
watch(isIntranet, applyWorldChrome, { immediate: true });

const shortcuts = computed(
  () => uiSettings.value.external_shortcuts ?? DEFAULT_EXTERNAL_SHORTCUTS
);

const worlds = computed(() => [
  {
    key: 'conversas',
    label: t('RAMON.RAIL.CONVERSAS'),
    icon: 'i-lucide-messages-square',
    to: accountScopedRoute('home'),
    active: !isIntranet.value,
  },
  {
    key: 'intranet',
    label: t('RAMON.RAIL.INTRANET'),
    icon: 'i-lucide-scale',
    to: accountScopedRoute('ramon_index'),
    active: isIntranet.value,
  },
]);
</script>

<template>
  <aside
    class="hidden md:flex flex-col items-center flex-shrink-0 h-full gap-1 py-3 w-[78px] ramon-rail ltr:border-r rtl:border-l border-n-weak"
  >
    <img
      :src="monogramUrl"
      alt="Ramon Antonio"
      class="mb-3 rounded-lg size-9"
    />

    <p :class="ROTULO">
      {{ t('RAMON.RAIL.INTERNOS') }}
    </p>
    <nav class="flex flex-col items-center w-full gap-1">
      <router-link
        v-for="w in worlds"
        :key="w.key"
        :to="w.to"
        :title="w.label"
        :aria-label="w.label"
        :aria-current="w.active ? 'page' : undefined"
        class="flex items-center justify-center transition-colors duration-100 rounded-xl w-14 h-12"
        :class="[
          FOCO_ANEL,
          w.active
            ? 'bg-n-alpha-2 text-n-slate-12'
            : 'text-n-slate-10 hover:bg-n-alpha-1 hover:text-n-slate-12',
        ]"
      >
        <span :class="w.icon" class="size-[22px]" />
      </router-link>
    </nav>

    <template v-if="shortcuts.length">
      <p :class="ROTULO">
        {{ t('RAMON.RAIL.EXTERNOS') }}
      </p>
      <nav class="flex flex-col items-center w-full gap-1">
        <a
          v-for="s in shortcuts"
          :key="s.url"
          :href="s.url"
          target="_blank"
          rel="noopener noreferrer"
          :title="s.label"
          :aria-label="s.label"
          :class="BOTAO_EXTERNO"
        >
          <span
            :class="s.icon || 'i-lucide-external-link'"
            class="size-[18px]"
          />
        </a>
      </nav>
    </template>

    <router-link
      :to="accountScopedRoute('ramon_external_shortcuts')"
      :title="t('RAMON.RAIL.MANAGE')"
      :aria-label="t('RAMON.RAIL.MANAGE')"
      :class="BOTAO_EXTERNO"
    >
      <span class="i-lucide-plus size-4" />
    </router-link>

    <SinoNotificacoes class="mt-auto" />
    <div class="mt-1">
      <SidebarProfileMenu is-collapsed />
    </div>
  </aside>
</template>
