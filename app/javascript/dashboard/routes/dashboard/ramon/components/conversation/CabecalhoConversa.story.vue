<script setup>
// Story do cabeçalho da conversa (aprovação visual por print, claro/escuro).
// Sem rede: o store é semeado direto (etapas do Desenho 2, lead fictício).
// Cresce nas tasks seguintes do P05 (IA, status, macros, Resolver, ⋯).
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import EtapaNoCabecalho from './EtapaNoCabecalho.vue';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

// Cores da 5.5 do prompt. Até o E3, as duas reuniões seguem no banco.
const STAGES = [
  { id: 1, name: 'Novo', label: 'fase-novo', color: '#737373' },
  {
    id: 2,
    name: 'Qualificação',
    label: 'fase-qualificacao',
    color: '#0EA5E9',
  },
  {
    id: 3,
    name: 'Reunião agendada',
    label: 'fase-reuniao-agendada',
    color: '#6366F1',
  },
  {
    id: 4,
    name: 'Reunião realizada',
    label: 'fase-reuniao-realizada',
    color: '#8B5CF6',
  },
  { id: 5, name: 'Proposta', label: 'fase-negociacao', color: '#F59E0B' },
  {
    id: 6,
    name: 'Assinatura',
    label: 'fase-assinatura',
    color: '#8B5CF6',
  },
  {
    id: 7,
    name: 'Última chance',
    label: 'fase-ultima-chance',
    color: '#F97316',
  },
  {
    id: 8,
    name: 'Fechado',
    label: 'fase-fechado',
    color: '#14B8A6',
    is_won: true,
  },
  {
    id: 9,
    name: 'Documentos',
    label: 'fase-documentos',
    color: '#D946EF',
    is_won: true,
  },
  {
    id: 10,
    name: 'Jurídico',
    label: 'fase-juridico',
    color: '#0F766E',
    is_won: true,
  },
  {
    id: 11,
    name: 'Perdido',
    label: 'fase-perdido',
    color: '#E5484D',
    is_lost: true,
  },
].map((e, i) => ({ ...e, position: i + 1, probability: 0 }));

const store = useStore();
store.commit(`leadConfig/${types.SET_LEAD_CONFIG}`, {
  stages: STAGES,
  channels: [{ key: 'whatsapp', label: 'WhatsApp' }],
  lost_reasons: [{ id: 1, name: 'Sem documentos' }],
  priorities: [],
  sources: [],
});
const lead = etapa => ({
  id: 42,
  name: 'Valdir Rosa',
  conversation_id: 101,
  lead_stage_id: etapa,
});

// Semeia o lead; com `abrir`, clica no seletor depois do 1º render (print do menu).
const semear =
  (etapa, abrir = false) =>
  () => {
    store.commit(`leads/${types.MERGE_LEAD}`, lead(etapa));
    if (abrir) {
      setTimeout(
        () =>
          document
            .querySelector('[data-testid="etapa-cabecalho-abrir"]')
            ?.click(),
        800
      );
    }
    return {};
  };
</script>

<template>
  <Story
    title="Ramon/Cabeçalho da conversa"
    :layout="{ type: 'single', iframe: true }"
  >
    <Variant title="menu-etapa" :init-state="semear(2, true)">
      <div class="h-screen bg-n-background p-6">
        <div
          class="flex h-12 w-[502px] items-center border-b border-n-weak bg-n-surface-1 px-4"
        >
          <EtapaNoCabecalho :conversation-id="101" />
        </div>
      </div>
    </Variant>
    <Variant title="perdido" :init-state="semear(11)">
      <div class="h-screen bg-n-background p-6">
        <div
          class="flex h-12 w-[502px] items-center border-b border-n-weak bg-n-surface-1 px-4"
        >
          <EtapaNoCabecalho :conversation-id="101" />
        </div>
      </div>
    </Variant>
  </Story>
</template>
