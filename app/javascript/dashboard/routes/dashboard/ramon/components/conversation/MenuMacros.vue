<script setup>
// Conteúdo do popover de Macros (busca, lista, rodapé). Usado pelo BotaoMacros
// e pelo ⋯ do cabeçalho. Executa igual ao MacroItem do core (macros/execute).
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert, useTrack } from 'dashboard/composables';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useAccount } from 'dashboard/composables/useAccount';
import { useUISettings } from 'dashboard/composables/useUISettings';
import { CONVERSATION_EVENTS } from 'dashboard/helper/AnalyticsHelper/events';
import {
  resolveActionName,
  resolveLabels,
} from 'dashboard/routes/dashboard/settings/macros/macroHelper';
import Spinner from 'dashboard/components-next/spinner/Spinner.vue';
import {
  BUSCA_MENU,
  ITEM_POP_ALTO,
  TEXTO_META,
  TEXTO_UI,
} from '../../helpers/ui';
import { semAcento } from '../../helpers/texto';

const props = defineProps({
  conversationId: { type: Number, required: true },
});
const emit = defineEmits(['feito']);

const { t } = useI18n();
const store = useStore();
const { accountScopedUrl } = useAccount();
const { uiSettings } = useUISettings();
const macros = useMapGetter('macros/getMacros');
const uiFlags = useMapGetter('macros/getUIFlags');
const labels = useMapGetter('labels/getLabels');

const busca = ref('');
const campoBusca = ref(null);

// Mesma ordem do Macros/List.vue (macros_display_order; o que não está vai ao fim).
const ordenadas = computed(() => {
  const atuais = macros.value ?? [];
  const ordem = uiSettings.value?.macros_display_order ?? [];
  if (!ordem.length) return atuais;
  const pos = new Map(ordem.map((id, i) => [id, i]));
  return [...atuais].sort(
    (a, b) => (pos.get(a.id) ?? Infinity) - (pos.get(b.id) ?? Infinity)
  );
});
const filtradas = computed(() => {
  const termo = semAcento(busca.value.trim());
  return ordenadas.value.filter(m => semAcento(m.name).includes(termo));
});

// "Enviar mensagem + Adicionar etiqueta: sem-documentacao" (como o MacroPreview).
const resumo = macro =>
  macro.actions
    .map(a => {
      let chave = a.action_name;
      try {
        chave = resolveActionName(a.action_name);
      } catch (e) {
        // ação desconhecida: mostra a chave
      }
      const nome = t(`MACROS.ACTIONS.${chave}`);
      const etiquetas = ['add_label', 'remove_label'].includes(a.action_name)
        ? resolveLabels(labels.value || [], a.action_params)
        : '';
      return etiquetas ? `${nome}: ${etiquetas}` : nome;
    })
    .join(' + ');

const rodando = ref(false);
const executar = async macro => {
  if (rodando.value) return;
  rodando.value = true;
  try {
    await store.dispatch('macros/execute', {
      macroId: macro.id,
      conversationIds: [props.conversationId],
    });
    useTrack(CONVERSATION_EVENTS.EXECUTED_A_MACRO);
    useAlert(t('MACROS.EXECUTE.EXECUTED_SUCCESSFULLY'));
    emit('feito');
  } catch (e) {
    useAlert(t('MACROS.ERROR'));
  } finally {
    rodando.value = false;
  }
};

onMounted(() => {
  if (!macros.value?.length) store.dispatch('macros/get');
  campoBusca.value?.focus();
});
</script>

<template>
  <div data-testid="macros-conteudo">
    <div class="relative mb-1">
      <!-- lupa a 11 e texto a 34: base.css .busca do mockup -->
      <span
        class="i-lucide-search pointer-events-none absolute start-[11px] top-2 size-4 text-n-slate-10"
      />
      <input
        ref="campoBusca"
        v-model="busca"
        type="text"
        data-testid="macros-busca"
        :placeholder="t('RAMON.CABECALHO.MACROS.BUSCAR')"
        :aria-label="t('RAMON.CABECALHO.MACROS.BUSCAR')"
        :class="BUSCA_MENU"
      />
    </div>
    <div
      v-if="uiFlags.isFetching"
      class="flex items-center justify-center gap-2 p-4 text-n-slate-11"
      :class="TEXTO_UI"
    >
      <span>{{ t('MACROS.LOADING') }}</span>
      <Spinner class="size-4" />
    </div>
    <div v-else-if="!macros.length" class="px-2 py-2">
      <p class="text-n-slate-11" :class="TEXTO_UI">
        {{ t('MACROS.LIST.404') }}
      </p>
      <router-link
        :to="accountScopedUrl('settings/macros')"
        class="mt-1 inline-block"
      >
        <!-- .link do mockup: sublinha no hover -->
        <span
          class="font-medium text-n-blue-11 hover:underline"
          :class="TEXTO_META"
        >
          {{ t('MACROS.HEADER_BTN_TXT') }}
        </span>
      </router-link>
    </div>
    <div v-else class="max-h-80 overflow-y-auto">
      <button
        v-for="m in filtradas"
        :key="m.id"
        type="button"
        role="menuitem"
        data-testid="macro-linha"
        :class="ITEM_POP_ALTO"
        @click="executar(m)"
      >
        <span class="i-lucide-zap mt-0.5 size-4 shrink-0 text-n-slate-10" />
        <span class="min-w-0 flex-1">
          <span
            data-testid="macro-nome"
            class="block truncate font-medium text-n-slate-12"
            :class="TEXTO_UI"
            >{{ m.name }}</span
          >
          <span
            data-testid="macro-resumo"
            class="block text-n-slate-10"
            :class="TEXTO_META"
            >{{ resumo(m) }}</span
          >
        </span>
      </button>
      <p
        v-if="!filtradas.length"
        class="px-2 py-1.5 text-n-slate-10"
        :class="TEXTO_META"
      >
        {{ t('RAMON.CABECALHO.MACROS.VAZIO_BUSCA') }}
      </p>
    </div>
    <div
      class="-mx-1 -mb-1 mt-1 flex justify-end border-t border-n-weak px-3 py-2"
    >
      <router-link :to="accountScopedUrl('settings/macros')">
        <span
          class="font-medium text-n-blue-11 hover:underline"
          :class="TEXTO_META"
        >
          {{ t('RAMON.CABECALHO.MACROS.GERENCIAR') }}
        </span>
      </router-link>
    </div>
  </div>
</template>
