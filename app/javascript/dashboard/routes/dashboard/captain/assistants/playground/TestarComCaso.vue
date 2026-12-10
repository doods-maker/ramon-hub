<script setup>
// "Testar com o caso…" (I-PG4): acha o lead pelo nome e devolve para a página pôr o nº do caso na mensagem.
import { ref } from 'vue';
import { useUltimoPedido } from 'dashboard/routes/dashboard/ramon/composables/useUltimoPedido';
import { useI18n } from 'vue-i18n';
import { useDebounceFn } from '@vueuse/core';
import LeadsAPI from 'dashboard/api/leads';
import {
  CAMPO,
  ITEM_MENU,
  MENU,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';

const emit = defineEmits(['escolher']);
const { t } = useI18n();

const busca = ref('');
const leads = ref([]);
const buscou = ref(false);

// só a última busca vale (mesmo cuidado do "Testar com um lead" das Automações)
const pedidos = useUltimoPedido();
const buscar = useDebounceFn(async () => {
  const vale = pedidos.novo();
  const termo = busca.value.trim();
  if (termo.length < 2) {
    leads.value = [];
    buscou.value = false;
    return;
  }
  try {
    const { data } = await LeadsAPI.get({ q: termo });
    if (!vale()) return;
    leads.value = data.payload.slice(0, 6);
    buscou.value = true;
  } catch (e) {
    if (vale()) leads.value = [];
  }
}, 300);

const escolher = lead => {
  emit('escolher', lead);
  busca.value = '';
  leads.value = [];
  buscou.value = false;
};
</script>

<template>
  <div class="relative">
    <input
      v-model="busca"
      data-testid="testar-caso-busca"
      :class="CAMPO"
      :placeholder="t('INTEL.TESTAR.CASO_PLACEHOLDER')"
      :title="t('INTEL.TESTAR.CASO_AJUDA')"
      @input="buscar"
    />
    <ul v-if="buscou" class="absolute w-full mt-1 list-none" :class="MENU">
      <li v-for="lead in leads" :key="lead.id">
        <button
          type="button"
          data-testid="testar-caso-opcao"
          :class="ITEM_MENU"
          @click="escolher(lead)"
        >
          {{ lead.name }}
          <span class="font-mono text-xs text-n-slate-10">#{{ lead.id }}</span>
        </button>
      </li>
      <li v-if="!leads.length" class="px-2 py-1.5 text-xs text-n-slate-10">
        {{ t('INTEL.TESTAR.CASO_NENHUM') }}
      </li>
    </ul>
  </div>
</template>
