<script>
import { defineAsyncComponent, ref, computed } from 'vue';

import NextSidebar from 'next/sidebar/Sidebar.vue';
import WorldRail from './ramon/components/WorldRail.vue';
import IntranetSidebar from './ramon/components/IntranetSidebar.vue';
import AbasIntranet from './ramon/components/AbasIntranet.vue';
import AlertaChegada from './ramon/components/equipe/AlertaChegada.vue';
import ChegouCliente from './ramon/components/equipe/ChegouCliente.vue';
import AvisoDesfazer from './ramon/components/AvisoDesfazer.vue'; // FORK(ramon)
import WootKeyShortcutModal from 'dashboard/components/widgets/modal/WootKeyShortcutModal.vue';
import AddAccountModal from 'dashboard/components/app/AddAccountModal.vue';
import UpgradePage from 'dashboard/routes/dashboard/upgrade/UpgradePage.vue';

import { useUISettings } from 'dashboard/composables/useUISettings';
import { useAccount } from 'dashboard/composables/useAccount';
import { useRingingCallsOnLoad } from 'dashboard/composables/useRingingCallsOnLoad';
import { useWindowSize } from '@vueuse/core';
import { useMenuConversas } from './ramon/composables/useMenuConversas'; // FORK(ramon)
import { useSidebarKeyboardShortcuts } from 'next/sidebar/useSidebarKeyboardShortcuts'; // FORK(ramon): GL-01

import wootConstants from 'dashboard/constants/globals';
import { isUpgradePageBypassRoute } from 'dashboard/helper/routeHelpers';

const CommandBar = defineAsyncComponent(
  () => import('./ramon/components/BarraDeComandos.vue')
);

const FloatingCallWidget = defineAsyncComponent(
  () => import('dashboard/components-next/call/FloatingCallWidget.vue')
);

import CopilotLauncher from 'dashboard/components-next/copilot/CopilotLauncher.vue';
import CopilotContainer from 'dashboard/components/copilot/CopilotContainer.vue';

import MobileSidebarLauncher from 'dashboard/components-next/sidebar/MobileSidebarLauncher.vue';
import { useCallsStore } from 'dashboard/stores/calls';

export default {
  components: {
    NextSidebar,
    WorldRail,
    IntranetSidebar,
    AbasIntranet,
    CommandBar,
    WootKeyShortcutModal,
    AddAccountModal,
    UpgradePage,
    CopilotLauncher,
    CopilotContainer,
    FloatingCallWidget,
    AlertaChegada,
    ChegouCliente,
    AvisoDesfazer,
    MobileSidebarLauncher,
  },
  setup() {
    const upgradePageRef = ref(null);
    const { uiSettings, updateUISettings } = useUISettings();
    const { accountId } = useAccount();
    const { width: windowWidth } = useWindowSize();
    const callsStore = useCallsStore();
    const { recolhido: menuConversasRecolhido } = useMenuConversas(); // FORK(ramon): D24
    // FORK(ramon) GL-01: Ctrl+/ e Alt+C/V/R/S valem nos dois mundos; eram do
    // menu das Conversas, que não monta na Intranet.
    const showShortcutModal = ref(false);
    useSidebarKeyboardShortcuts(show => {
      showShortcutModal.value = show;
    });
    useRingingCallsOnLoad();

    return {
      showShortcutModal,
      menuConversasRecolhido,
      uiSettings,
      updateUISettings,
      accountId,
      upgradePageRef,
      windowWidth,
      hasActiveCall: computed(() => callsStore.hasActiveCall),
      hasIncomingCall: computed(() => callsStore.hasIncomingCall),
    };
  },
  data() {
    return {
      showAccountModal: false,
      showCreateAccountModal: false,
      isMobileSidebarOpen: false,
    };
  },
  computed: {
    isSmallScreen() {
      return this.windowWidth < wootConstants.SMALL_SCREEN_BREAKPOINT;
    },
    isIntranetWorld() {
      return this.$route.meta?.world === 'intranet';
    },
    showUpgradePage() {
      return this.upgradePageRef?.shouldShowUpgradePage;
    },
    isAccountPaywalled() {
      return this.upgradePageRef?.isAccountPaywalled;
    },
    bypassUpgradePage() {
      return isUpgradePageBypassRoute(this.$route.name);
    },
    previouslyUsedDisplayType() {
      const {
        previously_used_conversation_display_type: conversationDisplayType,
      } = this.uiSettings;
      return conversationDisplayType;
    },
  },
  watch: {
    isSmallScreen: {
      handler() {
        const { LAYOUT_TYPES } = wootConstants;
        if (window.innerWidth <= wootConstants.SMALL_SCREEN_BREAKPOINT) {
          this.updateUISettings({
            conversation_display_type: LAYOUT_TYPES.EXPANDED,
          });
        } else {
          this.updateUISettings({
            conversation_display_type: this.previouslyUsedDisplayType,
          });
        }
      },
      immediate: true,
    },
  },
  methods: {
    toggleMobileSidebar() {
      this.isMobileSidebarOpen = !this.isMobileSidebarOpen;
    },
    closeMobileSidebar() {
      this.isMobileSidebarOpen = false;
    },
    openCreateAccountModal() {
      this.showAccountModal = false;
      this.showCreateAccountModal = true;
    },
    closeCreateAccountModal() {
      this.showCreateAccountModal = false;
    },
    toggleAccountModal() {
      this.showAccountModal = !this.showAccountModal;
    },
    toggleKeyShortcutModal() {
      this.showShortcutModal = true;
    },
    closeKeyShortcutModal() {
      this.showShortcutModal = false;
    },
  },
};
</script>

<template>
  <div class="flex flex-grow overflow-hidden text-n-slate-12">
    <WorldRail @open-key-shortcut-modal="toggleKeyShortcutModal" />
    <NextSidebar
      v-if="!isIntranetWorld"
      :class="{ 'md:!hidden': menuConversasRecolhido }"
      :is-mobile-sidebar-open="isMobileSidebarOpen"
      @toggle-account-modal="toggleAccountModal"
      @open-key-shortcut-modal="toggleKeyShortcutModal"
      @show-create-account-modal="openCreateAccountModal"
      @close-mobile-sidebar="closeMobileSidebar"
    />
    <IntranetSidebar
      v-else
      :is-mobile-sidebar-open="isMobileSidebarOpen"
      @close-mobile-sidebar="closeMobileSidebar"
    />

    <main
      class="relative flex flex-1 h-full w-full min-h-0 px-0 overflow-hidden bg-n-surface-1"
    >
      <UpgradePage
        v-show="showUpgradePage"
        ref="upgradePageRef"
        :bypass-upgrade-page="bypassUpgradePage"
      >
        <MobileSidebarLauncher
          :is-mobile-sidebar-open="isMobileSidebarOpen"
          @toggle="toggleMobileSidebar"
        />
      </UpgradePage>
      <!-- FORK(ramon): sino no WorldRail (pergunta 10, 07/12); a faixa de 40 saiu. -->
      <div v-if="!showUpgradePage" class="flex flex-1 min-w-0 min-h-0">
        <!-- Intranet: faixa de abas do item do menu sobre a página; as páginas
             usam h-full com rolagem interna, então a coluna dá a altura. -->
        <div
          v-if="isIntranetWorld"
          class="flex flex-col flex-1 min-w-0 min-h-0"
        >
          <AbasIntranet />
          <div class="flex flex-1 min-h-0">
            <router-view />
          </div>
        </div>
        <router-view v-else />
        <CopilotLauncher />
        <MobileSidebarLauncher
          :is-mobile-sidebar-open="isMobileSidebarOpen"
          @toggle="toggleMobileSidebar"
        />
        <CopilotContainer />
        <FloatingCallWidget v-if="hasActiveCall || hasIncomingCall" />
        <AlertaChegada />
        <ChegouCliente />
        <AvisoDesfazer />
      </div>
      <CommandBar :is-paywalled="isAccountPaywalled" />
      <AddAccountModal
        :show="showCreateAccountModal"
        @close-account-create-modal="closeCreateAccountModal"
      />
      <WootKeyShortcutModal
        v-model:show="showShortcutModal"
        @close="closeKeyShortcutModal"
        @clickaway="closeKeyShortcutModal"
      />
    </main>
  </div>
</template>
