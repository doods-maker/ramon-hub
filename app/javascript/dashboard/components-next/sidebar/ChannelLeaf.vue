<script setup>
import { computed } from 'vue';
import Icon from 'next/icon/Icon.vue';
import { iconeDoCanal } from 'dashboard/routes/dashboard/ramon/helpers/menuConversas'; // FORK(ramon)
import { ICONE_LATERAL } from 'dashboard/routes/dashboard/ramon/helpers/ui'; // FORK(ramon)
import SidebarUnreadBadge from './SidebarUnreadBadge.vue';

const props = defineProps({
  label: {
    type: String,
    required: true,
  },
  // eslint-disable-next-line vue/no-unused-properties
  active: {
    type: Boolean,
    default: false,
  },
  inbox: {
    type: Object,
    required: true,
  },
  badgeCount: {
    type: [Number, String],
    default: null,
  },
});

const reauthorizationRequired = computed(() => {
  return props.inbox.reauthorization_required;
});
</script>

<template>
  <span :class="ICONE_LATERAL">
    <Icon :icon="iconeDoCanal(inbox)" class="size-4" />
  </span>
  <div class="flex-1 truncate min-w-0">{{ label }}</div>
  <SidebarUnreadBadge :count="badgeCount" />
  <div
    v-if="reauthorizationRequired"
    v-tooltip.top-end="$t('SIDEBAR.REAUTHORIZE')"
    class="grid place-content-center size-5 bg-n-ruby-5/60 rounded-full"
  >
    <Icon icon="i-woot-alert" class="size-3 text-n-ruby-9" />
  </div>
</template>
