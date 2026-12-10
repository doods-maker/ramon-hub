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
import { BOTAO_TRILHO, FOCO_ANEL, ROTULO_TRILHO } from '../helpers/ui';

// GL-01: "Atalhos de teclado" do avatar sobe para o Dashboard, dono da lista.
// GL-15: o nome de cada ícone vem na dica do kit (v-tooltip, no mouse e no foco,
// na hora e no tema), não no title nativo, que demora e não aparece no Tab.
const emit = defineEmits(['openKeyShortcutModal']);

const { t } = useI18n();
const route = useRoute();
const { accountScopedRoute } = useAccount();
const { uiSettings } = useUISettings();

// Servido pelo Rails em /public — binding evita o Vite tentar resolver no build.
const monogramUrl = '/brand-assets/ramon-monogram.png';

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

    <p :class="ROTULO_TRILHO">
      {{ t('RAMON.RAIL.INTERNOS') }}
    </p>
    <nav class="flex flex-col items-center w-full gap-1">
      <router-link
        v-for="w in worlds"
        :key="w.key"
        v-tooltip.right="w.label"
        :to="w.to"
        :aria-label="w.label"
        :aria-current="w.active ? 'page' : undefined"
        class="flex items-center justify-center transition-colors duration-100 rounded-xl w-14 h-12"
        :class="[
          FOCO_ANEL,
          w.active
            ? 'bg-n-alpha-2 text-n-slate-12'
            : 'text-n-slate-10 hover:bg-n-hover hover:text-n-slate-12',
        ]"
      >
        <span :class="w.icon" class="size-[22px]" />
      </router-link>
    </nav>

    <template v-if="shortcuts.length">
      <p :class="ROTULO_TRILHO">
        {{ t('RAMON.RAIL.EXTERNOS') }}
      </p>
      <nav class="flex flex-col items-center w-full gap-1">
        <a
          v-for="s in shortcuts"
          :key="s.url"
          v-tooltip.right="s.label"
          :href="s.url"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="s.label"
          :class="BOTAO_TRILHO"
        >
          <span
            :class="s.icon || 'i-lucide-external-link'"
            class="size-[18px]"
          />
        </a>
      </nav>
    </template>

    <router-link
      v-tooltip.right="t('RAMON.RAIL.MANAGE')"
      :to="accountScopedRoute('ramon_external_shortcuts')"
      :aria-label="t('RAMON.RAIL.MANAGE')"
      :class="BOTAO_TRILHO"
    >
      <span class="i-lucide-plus size-4" />
    </router-link>

    <SinoNotificacoes class="mt-auto" />
    <div class="mt-1">
      <SidebarProfileMenu
        is-collapsed
        @open-key-shortcut-modal="emit('openKeyShortcutModal')"
      />
    </div>
  </aside>
</template>
