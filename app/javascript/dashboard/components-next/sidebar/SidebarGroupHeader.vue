<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useMapGetter } from 'dashboard/composables/store.js';
import Icon from 'next/icon/Icon.vue';
import {
  ITEM_LATERAL,
  ITEM_LATERAL_ATIVO,
  ITEM_LATERAL_INATIVO,
  ICONE_LATERAL,
  CONTADOR_LATERAL,
} from 'dashboard/routes/dashboard/ramon/helpers/ui'; // FORK(ramon)

const props = defineProps({
  to: { type: [Object, String], default: '' },
  label: { type: String, default: '' },
  icon: { type: [String, Object], default: '' },
  expandable: { type: Boolean, default: false },
  isExpanded: { type: Boolean, default: false },
  isActive: { type: Boolean, default: false },
  hasActiveChild: { type: Boolean, default: false },
  getterKeys: { type: Object, default: () => ({}) },
});

const emit = defineEmits(['toggle']);

const router = useRouter();
const showBadge = useMapGetter(props.getterKeys.badge);
const dynamicCount = useMapGetter(props.getterKeys.count);
const count = computed(() =>
  dynamicCount.value > 99 ? '99+' : dynamicCount.value
);

// A real link so Cmd/Ctrl-click opens it in a new tab; a plain click keeps
// the in-app toggle instead of following the href.
const href = computed(() => (props.to ? router.resolve(props.to).href : null));

const onClick = event => {
  if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  emit('toggle');
};
</script>

<template>
  <component
    :is="to ? 'a' : 'div'"
    role="button"
    draggable="false"
    :href="href"
    :title="label"
    :class="[
      ITEM_LATERAL,
      isActive && !hasActiveChild
        ? ITEM_LATERAL_ATIVO
        : hasActiveChild
          ? 'text-n-slate-12'
          : ITEM_LATERAL_INATIVO,
    ]"
    @click.stop="onClick"
  >
    <div v-if="icon" class="relative" :class="[ICONE_LATERAL]">
      <Icon :icon="icon" class="size-4" />
      <span
        v-if="showBadge"
        class="size-2 -top-px ltr:-right-px rtl:-left-px bg-n-brand absolute rounded-full border border-n-solid-2"
      />
    </div>
    <div
      class="flex items-center gap-1.5 flex-grow justify-between min-w-0 flex-1"
    >
      <span class="truncate">{{ label }}</span>
      <span v-if="dynamicCount && !expandable" :class="CONTADOR_LATERAL">
        {{ count }}
      </span>
    </div>
    <span
      v-if="expandable"
      v-show="isExpanded"
      class="i-lucide-chevron-up size-3"
      @click.stop.prevent="emit('toggle')"
    />
  </component>
</template>
