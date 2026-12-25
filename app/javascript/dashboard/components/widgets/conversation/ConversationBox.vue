<script>
import { mapGetters } from 'vuex';
import ConversationHeader from 'dashboard/routes/dashboard/ramon/components/cabecalhos/ConversationHeader.vue'; // FORK(ramon)
import DashboardAppFrame from '../DashboardApp/Frame.vue';
import EmptyState from './EmptyState/EmptyState.vue';
import MessagesView from './MessagesView.vue';
import CabecalhoEsqueleto from 'dashboard/routes/dashboard/ramon/components/conversation/CabecalhoEsqueleto.vue';

export default {
  components: {
    CabecalhoEsqueleto,
    ConversationHeader,
    DashboardAppFrame,
    EmptyState,
    MessagesView,
  },
  props: {
    inboxId: {
      type: [Number, String],
      default: '',
      required: false,
    },
    isInboxView: {
      type: Boolean,
      default: false,
    },
    isContactPanelOpen: {
      type: Boolean,
      default: true,
    },
    isOnExpandedLayout: {
      type: Boolean,
      default: true,
    },
  },
  data() {
    return { activeIndex: 0 };
  },
  computed: {
    ...mapGetters({
      currentChat: 'getSelectedChat',
      appsDaConta: 'dashboardApps/getRecords',
      getInbox: 'inboxes/getInbox',
      chatListLoading: 'getChatListLoadingStatus',
    }),
    // FORK(ramon, visual P05): a Equipe mantém o cabeçalho de hoje (com o !pt-2)
    cabecalhoEquipe() {
      return !!this.getInbox(this.currentChat.inbox_id)?.equipe;
    },
    // Mesma condição do ReplyBox (P07): conversa atual sem dataFetched; ou a conversa
    // aberta por link enquanto a lista ainda carrega.
    carregandoCabecalho() {
      if (this.currentChat.id) {
        return (
          !this.cabecalhoEquipe && this.currentChat.dataFetched === undefined
        );
      }
      return !!(this.$route?.params?.conversation_id && this.chatListLoading);
    },
    // FORK(ramon): o frame recebe o contexto da conversa; não abre no chat interno (ADR 0011)
    dashboardApps() {
      return this.getInbox(this.currentChat.inbox_id)?.equipe
        ? []
        : this.appsDaConta;
    },
    dashboardAppTabs() {
      return [
        {
          key: 'messages',
          index: 0,
          name: this.$t('CONVERSATION.DASHBOARD_APP_TAB_MESSAGES'),
        },
        ...this.dashboardApps.map((dashboardApp, index) => ({
          key: `dashboard-${dashboardApp.id}`,
          index: index + 1,
          name: dashboardApp.title,
        })),
      ];
    },
    showContactPanel() {
      return this.isContactPanelOpen && this.currentChat.id;
    },
  },
  watch: {
    'currentChat.inbox_id': {
      immediate: true,
      handler() {
        if (this.currentChat.inbox_id && this.currentChat.id) {
          this.$store.dispatch('inboxAssignableAgents/fetch', {
            inboxIds: [this.currentChat.inbox_id],
            includeAIAssignees: true,
          });
        }
      },
    },
    'currentChat.id'() {
      this.fetchLabels();
      this.activeIndex = 0;
    },
  },
  mounted() {
    this.fetchLabels();
    this.$store.dispatch('dashboardApps/get');
  },
  methods: {
    fetchLabels() {
      if (!this.currentChat.id) {
        return;
      }
      this.$store.dispatch('conversationLabels/get', this.currentChat.id);
    },
    onDashboardAppTabChange(index) {
      this.activeIndex = index;
    },
  },
};
</script>

<template>
  <div
    class="conversation-details-wrap flex flex-col min-w-0 w-full bg-n-surface-1 relative"
    :class="{
      'border-l rtl:border-l-0 rtl:border-r border-n-weak': !isOnExpandedLayout,
    }"
  >
    <ConversationHeader
      v-if="currentChat.id && !carregandoCabecalho"
      :chat="currentChat"
      :show-back-button="isOnExpandedLayout && !isInboxView"
      :class="{
        'border-b border-b-n-weak': !dashboardApps.length,
        '!pt-2': !dashboardApps.length && cabecalhoEquipe,
      }"
    />
    <CabecalhoEsqueleto v-else-if="carregandoCabecalho" />
    <woot-tabs
      v-if="dashboardApps.length && currentChat.id"
      :index="activeIndex"
      class="h-10"
      @change="onDashboardAppTabChange"
    >
      <woot-tabs-item
        v-for="tab in dashboardAppTabs"
        :key="tab.key"
        :index="tab.index"
        :name="tab.name"
        :show-badge="false"
        is-compact
      />
    </woot-tabs>
    <div v-show="!activeIndex" class="flex h-full min-h-0 m-0">
      <MessagesView
        v-if="currentChat.id"
        :inbox-id="inboxId"
        :is-inbox-view="isInboxView"
      />
      <EmptyState v-if="!currentChat.id && !isInboxView" />
      <slot />
    </div>
    <DashboardAppFrame
      v-for="(dashboardApp, index) in dashboardApps"
      v-show="activeIndex - 1 === index"
      :key="currentChat.id + '-' + dashboardApp.id"
      :is-visible="activeIndex - 1 === index"
      :config="dashboardApps[index].content"
      :position="index"
      :current-chat="currentChat"
    />
  </div>
</template>
