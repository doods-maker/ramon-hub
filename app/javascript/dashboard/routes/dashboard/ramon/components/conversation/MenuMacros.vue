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
import { resolveActionName } from 'dashboard/routes/dashboard/settings/macros/macroHelper';
import Spinner from 'dashboard/components-next/spinner/Spinner.vue';
import ConfirmModal from '../ConfirmModal.vue';
import {
  BUSCA_MENU,
  CITACAO,
  ITEM_MENU_ALTO,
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
        ? (labels.value || [])
            .map(({ title }) => title)
            .filter(title => a.action_params.includes(title))
            .join(', ')
        : '';
      return etiquetas ? `${nome}: ${etiquetas}` : nome;
    })
    .join(' + ');

// O que a macro manda ao cliente (texto ou anexo): sai na confirmação.
const SAI_PARA_O_CLIENTE = ['send_message', 'send_attachment'];
const oQueSai = macro =>
  macro.actions
    .filter(a => SAI_PARA_O_CLIENTE.includes(a.action_name))
    .map(a => {
      if (a.action_name === 'send_message') return a.action_params?.[0] ?? '';
      const arquivo = (macro.files || []).find(
        f => f.blob_id === a.action_params?.[0]
      );
      return t('RAMON.CABECALHO.MACROS.ANEXO', {
        nome: arquivo?.filename ?? t('MACROS.ACTIONS.SEND_ATTACHMENT'),
      });
    });

// id da macro rodando: a linha dela mostra o carregando; as outras esperam.
const rodando = ref(null);
// Macro que fala com o cliente esperando o "Enviar ao cliente".
const aConfirmar = ref(null);
const executar = async macro => {
  if (rodando.value) return;
  rodando.value = macro.id;
  try {
    await store.dispatch('macros/execute', {
      macroId: macro.id,
      conversationIds: [props.conversationId],
    });
    useTrack(CONVERSATION_EVENTS.EXECUTED_A_MACRO);
    useAlert(t('MACROS.EXECUTE.EXECUTED_SUCCESSFULLY'));
    aConfirmar.value = null;
    emit('feito');
  } catch (e) {
    useAlert(t('MACROS.ERROR'));
  } finally {
    rodando.value = null;
  }
};

// Sai para o cliente e não volta: confirma antes (Padrões Astryx). As outras rodam direto.
const escolher = macro => {
  if (oQueSai(macro).length) aConfirmar.value = macro;
  else executar(macro);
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
        :class="ITEM_MENU_ALTO"
        @click="escolher(m)"
      >
        <Spinner
          v-if="rodando === m.id"
          data-testid="macro-rodando"
          class="mt-0.5 size-4 shrink-0 text-n-slate-10"
        />
        <span
          v-else
          class="i-lucide-zap mt-0.5 size-4 shrink-0 text-n-slate-10"
        />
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
    <ConfirmModal
      v-if="aConfirmar"
      :title="
        t('RAMON.CABECALHO.MACROS.CONFIRMAR_TITULO', { nome: aConfirmar.name })
      "
      :message="t('RAMON.CABECALHO.MACROS.CONFIRMAR_TEXTO')"
      :confirm-label="t('RAMON.CABECALHO.MACROS.ENVIAR')"
      confirm-color="blue"
      :confirm-disabled="!!rodando"
      @confirm="executar(aConfirmar)"
      @cancel="aConfirmar = null"
    >
      <p
        v-for="(texto, i) in oQueSai(aConfirmar)"
        :key="i"
        data-testid="macro-sai"
        :class="CITACAO"
      >
        {{ texto }}
      </p>
    </ConfirmModal>
  </div>
</template>
