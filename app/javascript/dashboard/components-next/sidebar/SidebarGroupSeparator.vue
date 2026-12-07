<script setup>
import SidebarSortMenu from './SidebarSortMenu.vue';
import { TITULO_GRUPO_LATERAL } from 'dashboard/routes/dashboard/ramon/helpers/ui'; // FORK(ramon)

defineProps({
  collapsible: {
    type: Boolean,
    default: false,
  },
  isExpanded: {
    type: Boolean,
    default: true,
  },
  label: {
    type: String,
    default: '',
  },
  sortOptions: {
    type: Array,
    default: () => [],
  },
  activeSort: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['toggle', 'update-sort']);
</script>

<template>
  <div class="relative min-w-0">
    <component
      :is="collapsible ? 'button' : 'div'"
      :type="collapsible ? 'button' : undefined"
      :aria-expanded="collapsible ? isExpanded : undefined"
      :title="label"
      class="select-none"
      :class="[
        TITULO_GRUPO_LATERAL,
        {
          'pointer-events-none': !collapsible,
          'cursor-pointer hover:bg-n-alpha-1': collapsible,
          'pe-8': sortOptions.length,
        },
      ]"
      @click.stop="collapsible ? emit('toggle') : undefined"
    >
      <span class="truncate text-start">{{ label }}</span>
      <span
        v-if="collapsible"
        class="i-lucide-chevron-down size-3 shrink-0 transition-transform duration-100"
        :class="{ '-rotate-90': !isExpanded }"
      />
    </component>
    <div
      v-if="sortOptions.length"
      class="absolute end-2 top-1/2 flex -translate-y-1/2 items-center gap-1"
    >
      <SidebarSortMenu
        :active-sort="activeSort"
        :options="sortOptions"
        @sort="sortBy => emit('update-sort', sortBy)"
      />
    </div>
  </div>
</template>
