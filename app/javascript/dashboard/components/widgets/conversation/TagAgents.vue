<script setup>
import Avatar from 'next/avatar/Avatar.vue';
import AvatarIniciais from 'dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue';
import {
  POP_MENCAO,
  TEXTO_META,
  TEXTO_UI,
  TITULO,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { ref, computed, watch, nextTick } from 'vue';
import { useStoreGetters, useMapGetter } from 'dashboard/composables/store';
import { useKeyboardNavigableList } from 'dashboard/composables/useKeyboardNavigableList';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  searchKey: {
    type: String,
    default: '',
  },
  // FORK(ramon): caixa Equipe. A lista vem dos participantes, não de agentes e times.
  itens: {
    type: Array,
    default: null,
  },
});

const emit = defineEmits(['selectAgent']);

const { t } = useI18n();
const getters = useStoreGetters();
const agents = computed(() => getters['agents/getVerifiedAgents'].value);
const teams = useMapGetter('teams/getTeams');

const tagAgentsRef = ref(null);
const selectedIndex = ref(0);

const items = computed(() => {
  const search = props.searchKey?.trim().toLowerCase() || '';

  if (props.itens) {
    const outros = props.itens.length - 1;
    const achados = props.itens
      .filter(item => item.name.toLowerCase().includes(search))
      .map(item => ({
        ...item,
        displayName: item.name,
        displayInfo:
          item.type === 'todos' ? t('RAMON.EQUIPE.AVISA_TODOS', outros) : '',
      }));
    const pessoas = achados.filter(item => item.type !== 'todos');
    return [
      ...achados.filter(item => item.type === 'todos'),
      ...(pessoas.length
        ? [
            {
              type: 'header',
              title: t('RAMON.EQUIPE.NESTE_CHAT'),
              id: 'neste-chat-header',
            },
          ]
        : []),
      ...pessoas,
    ];
  }

  const buildItems = (list, type, infoKey) =>
    list
      .map(item => ({
        ...item,
        type,
        displayName: item.name,
        displayInfo: item[infoKey],
      }))
      .filter(item =>
        search ? item.displayName.toLowerCase().includes(search) : true
      );

  // FORK(ramon): na nota, o título "Mencionar" faz o papel do cabeçalho "Agentes".
  const categories = [
    {
      title: '',
      data: buildItems(agents.value, 'user', 'email'),
    },
    {
      title: t('CONVERSATION.MENTION.TEAMS'),
      data: buildItems(teams.value, 'team', 'description'),
    },
  ];

  return categories.flatMap(({ title, data }) =>
    data.length
      ? [
          ...(title
            ? [{ type: 'header', title, id: `${title.toLowerCase()}-header` }]
            : []),
          ...data,
        ]
      : []
  );
});

const selectableItems = computed(() => {
  return items.value.filter(item => item.type !== 'header');
});

const getSelectableIndex = item => {
  return selectableItems.value.findIndex(
    selectableItem =>
      selectableItem.type === item.type && selectableItem.id === item.id
  );
};

const adjustScroll = () => {
  nextTick(() => {
    if (tagAgentsRef.value) {
      const selectedElement = tagAgentsRef.value.querySelector(
        `#mention-item-${selectedIndex.value}`
      );
      if (selectedElement) {
        selectedElement.scrollIntoView({
          block: 'nearest',
          behavior: 'auto',
        });
      }
    }
  });
};

const onSelect = () => {
  emit('selectAgent', selectableItems.value[selectedIndex.value]);
};

useKeyboardNavigableList({
  items: selectableItems,
  onSelect,
  adjustScroll,
  selectedIndex,
});

watch(selectableItems, newListOfAgents => {
  if (newListOfAgents.length < selectedIndex.value + 1) {
    selectedIndex.value = 0;
  }
});

const onHover = index => {
  selectedIndex.value = index;
};

const onAgentSelect = index => {
  selectedIndex.value = index;
  onSelect();
};
</script>

<template>
  <div>
    <!-- ponytail: medida fixa até a moldura; com a citação (ReplyToMessage) aberta na nota a lista cobre a citação, aceito -->
    <div
      v-if="itens || items.length"
      :data-testid="itens ? undefined : 'mencao-pop'"
      :class="
        itens
          ? ''
          : `absolute bottom-full -start-px mb-[45px] z-20 ${POP_MENCAO}`
      "
    >
      <p v-if="!itens" :class="TITULO" class="px-2 pt-2 pb-1">
        {{ t('RAMON.CAIXA.MENCIONAR') }}
      </p>
      <ul
        v-if="items.length"
        ref="tagAgentsRef"
        class="vertical dropdown menu mention--box text-sm overflow-auto leading-[1.2]"
        :class="
          itens
            ? 'bg-n-solid-1 p-1 rounded-xl absolute w-full z-20 shadow-md left-0 bottom-full border border-solid border-n-strong max-w-[18.75rem] mb-2 max-h-[18rem]'
            : 'max-h-[12.5rem]'
        "
        role="listbox"
      >
        <li
          v-for="item in items"
          :id="
            item.type === 'header'
              ? undefined
              : `mention-item-${getSelectableIndex(item)}`
          "
          :key="`${item.type}-${item.id}`"
        >
          <!-- Section Header -->
          <div
            v-if="item.type === 'header'"
            :class="
              itens
                ? 'px-2 py-2 text-xs font-medium tracking-wide text-n-slate-11 uppercase'
                : `${TITULO} px-2 pt-2 pb-1`
            "
          >
            {{ item.title }}
          </div>
          <!-- Selectable Item (Equipe) -->
          <div
            v-else-if="itens"
            :class="{
              'bg-n-alpha-black2': getSelectableIndex(item) === selectedIndex,
            }"
            class="flex items-center px-2 py-1 rounded-md cursor-pointer"
            role="option"
            @click="onAgentSelect(getSelectableIndex(item))"
            @mouseover="onHover(getSelectableIndex(item))"
          >
            <div class="ltr:mr-2 rtl:ml-2">
              <Avatar
                :src="item.thumbnail"
                :name="item.displayName"
                :icon-name="
                  item.type === 'todos' ? 'i-lucide-at-sign' : undefined
                "
                rounded-full
              />
            </div>
            <div
              class="overflow-hidden flex-1 max-w-full whitespace-nowrap text-ellipsis"
            >
              <h5
                class="overflow-hidden mb-0 text-sm whitespace-nowrap text-n-slate-12 text-ellipsis"
                :class="{ capitalize: item.type !== 'todos' }"
              >
                {{ item.displayName }}
              </h5>
              <div
                class="overflow-hidden text-xs whitespace-nowrap text-ellipsis text-n-slate-10"
                :class="{
                  'text-n-slate-11': getSelectableIndex(item) === selectedIndex,
                }"
              >
                {{ item.displayInfo }}
              </div>
            </div>
          </div>
          <!-- Selectable Item (nota) -->
          <div
            v-else
            :class="[
              TEXTO_UI,
              getSelectableIndex(item) === selectedIndex ? 'bg-n-alpha-2' : '',
            ]"
            class="flex h-8 items-center gap-2.5 rounded-md px-2 cursor-pointer hover:bg-n-hover"
            role="option"
            @click="onAgentSelect(getSelectableIndex(item))"
            @mouseover="onHover(getSelectableIndex(item))"
          >
            <AvatarIniciais :nome="item.displayName" :tamanho="24" />
            <h5
              class="mb-0 flex-1 truncate capitalize text-n-slate-12"
              :class="TEXTO_UI"
            >
              {{ item.displayName }}
            </h5>
            <span
              class="ms-auto max-w-[45%] truncate whitespace-nowrap"
              :class="[
                TEXTO_META,
                getSelectableIndex(item) === selectedIndex
                  ? 'text-n-slate-11'
                  : 'text-n-slate-10',
              ]"
            >
              {{ item.displayInfo }}
            </span>
          </div>
        </li>
      </ul>
      <p
        v-if="!itens"
        class="-mx-1 -mb-1 mt-1 border-t border-n-weak px-3 py-2 text-n-slate-10"
        :class="TEXTO_META"
      >
        {{ t('RAMON.CAIXA.MENCAO_RODAPE') }}
      </p>
    </div>
  </div>
</template>
