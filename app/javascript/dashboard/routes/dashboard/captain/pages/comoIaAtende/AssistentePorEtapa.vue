<script setup>
// "Quem atende nas etapas de ganho": o assistente de cada Etapa de ganho (Etapa
// Documentos); vazio = o da caixa. Vale para o escritório todo (é da Etapa, não
// do Perfil), por isso fica ao lado dos Limites gerais. Veio da Configuração do
// Funil (Inteligência num lugar só, 2026-11-22). Sem Captain/assistentes ou com
// a chave da etapa Documentos desligada, o bloco nem aparece.
// IA-06: a escolha é rascunho da página (v-model = só o que mudou, id da etapa → assistente ou null); quem grava é o
// "Salvar alterações" da página, junto com o resto.
import { computed, onMounted, ref } from 'vue';
import { useStore } from 'dashboard/composables/store';
import { useI18n } from 'vue-i18n';
import CaptainAssistantAPI from 'dashboard/api/captain/assistant';
import { CAMPO, TEXTO_UI } from 'dashboard/routes/dashboard/ramon/helpers/ui';

const mudancas = defineModel({ type: Object, default: () => ({}) });

const store = useStore();
const { t } = useI18n();
const K = 'RAMON.COMO_IA.ASSISTENTE_ETAPA';

const assistentes = ref([]);
const etapasDeGanho = computed(() =>
  (store.getters['leadConfig/getStages'] || []).filter(s => s.is_won)
);
const visivel = computed(
  () =>
    !!store.getters['leadConfig/getEtapaDocumentos'] &&
    assistentes.value.length > 0 &&
    etapasDeGanho.value.length > 0
);

onMounted(() => {
  if (!(store.getters['leadConfig/getStages'] || []).length)
    store.dispatch('leadConfig/get');
  CaptainAssistantAPI.get()
    .then(({ data }) => {
      assistentes.value = data.payload || [];
    })
    .catch(() => {});
});

const naTela = stage =>
  (stage.id in mudancas.value
    ? mudancas.value[stage.id]
    : stage.captain_assistant_id) ?? '';
const escolher = (stage, raw) => {
  const id = raw === '' ? null : Number(raw);
  const { [stage.id]: _antes, ...resto } = mudancas.value;
  mudancas.value =
    id === (stage.captain_assistant_id ?? null)
      ? resto
      : { ...resto, [stage.id]: id };
};
</script>

<template>
  <div v-if="visivel" data-testid="assistente-por-etapa">
    <div class="flex flex-wrap items-baseline gap-2.5 mb-2.5">
      <h3 class="text-sm font-semibold text-n-slate-12">
        {{ t(`${K}.TITULO`) }}
      </h3>
      <span class="text-n-slate-10" :class="TEXTO_UI">{{
        t(`${K}.DICA`)
      }}</span>
    </div>
    <div
      class="flex flex-col gap-2 p-4 border border-solid rounded-xl border-n-weak"
    >
      <label
        v-for="s in etapasDeGanho"
        :key="s.id"
        class="flex items-center justify-between gap-3 text-[13px] text-n-slate-12"
      >
        <span class="truncate">{{ s.name }}</span>
        <select
          :value="naTela(s)"
          data-testid="stage-assistente"
          class="!w-52"
          :class="CAMPO"
          @change="e => escolher(s, e.target.value)"
        >
          <option value="">{{ t(`${K}.DA_CAIXA`) }}</option>
          <option v-for="a in assistentes" :key="a.id" :value="a.id">
            {{ a.name }}
          </option>
        </select>
      </label>
    </div>
  </div>
</template>
