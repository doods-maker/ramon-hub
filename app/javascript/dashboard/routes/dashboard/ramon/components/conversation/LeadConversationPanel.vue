<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import LeadPanelBody from 'dashboard/routes/dashboard/ramon/components/lead/LeadPanelBody.vue';
import Button from 'dashboard/components-next/button/Button.vue';
import ClientePanel from './ClientePanel.vue';
import { naTriagem } from '../../helpers/clienteAdvbox';
import { ehEscritorio } from '../../helpers/escritorio';
import {
  AVISO,
  TOM,
  ESQUELETO,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';

const props = defineProps({
  conversationId: { type: [Number, String], required: true },
});
const emit = defineEmits(['discarded', 'close']);

defineOptions({ name: 'LeadConversationPanel' });
const { t } = useI18n();
const store = useStore();
const leadByConv = useMapGetter('leads/getLeadByConversationId');
const theses = useMapGetter('theses/getTheses');
const currentChat = useMapGetter('getSelectedChat');
const inboxGetter = useMapGetter('inboxes/getInbox');
const lead = computed(() => leadByConv.value(Number(props.conversationId)));

// Caixa do escritório: conversa fora do funil. O botão de encaminhar só
// aparece enquanto a conversa está na triagem da Recepção (sem dono e sem
// time) — decisões do Eduardo 28/08 e 02/10/2026 (ADR 0004).
const semLead = ref(false);
const encaminhando = ref(false);
const naRecepcao = computed(() => naTriagem(currentChat.value?.meta));
// Mesma regra do BotaoAndamento; o ?.() porque nem toda store (testes) tem inboxes.
const escritorio = computed(() =>
  ehEscritorio(inboxGetter.value?.(currentChat.value?.inbox_id))
);

const ensureFailed = ref(false);
const ensure = async () => {
  ensureFailed.value = false;
  semLead.value = false;
  try {
    const found = await store.dispatch('leads/ensureForConversation', {
      conversationId: Number(props.conversationId),
    });
    semLead.value = !found;
  } catch (e) {
    ensureFailed.value = true;
  }
};
watch(() => props.conversationId, ensure, { immediate: true });

// Escritório sem lead (ou com falha do ensure): o painel de cliente ADVBOX ocupa o painel todo.
// Só monta depois do ensure, para não gastar a cota do ADVBOX em conversa encaminhada (A14).
const mostraCliente = computed(
  () => escritorio.value && !lead.value && (semLead.value || ensureFailed.value)
);

const encaminhar = async () => {
  encaminhando.value = true;
  try {
    await store.dispatch('leads/encaminharComercial', {
      conversationId: Number(props.conversationId),
    });
    semLead.value = false;
  } catch (e) {
    ensureFailed.value = true;
    // no Escritório o ClientePanel continua na tela: sem o aviso a falha fica muda
    if (escritorio.value) useAlert(t('RAMON.CLIENTE_PANEL.ERRO_ENCAMINHAR'));
  } finally {
    encaminhando.value = false;
  }
};

// O X da barra de carregamento tinha o foco (o botão do P05 foca o X ao abrir);
// quando o lead (ou o painel de cliente) chega, o X do slot herda o foco.
const painel = ref(null);
const temConteudo = computed(() => !!lead.value || mostraCliente.value);
watch(temConteudo, async (novo, antigo) => {
  if (!novo || antigo) return;
  const tinhaFoco =
    document.activeElement?.dataset?.testid === 'lead-panel-close';
  await nextTick();
  if (tinhaFoco || document.activeElement === document.body) {
    painel.value?.querySelector('[data-testid="lead-panel-close"]')?.focus();
  }
});

// X do painel declarado uma vez: no slot #fechar do LeadPanelBody e do ClientePanel, e na barra sem lead.
const botaoFechar = computed(() => ({
  'data-testid': 'lead-panel-close',
  sm: true,
  ghost: true,
  slate: true,
  icon: 'i-lucide-x',
  'aria-label': t('RAMON.LEAD_PANEL.CLOSE'),
  title: t('RAMON.LEAD_PANEL.CLOSE'),
  onClick: () => emit('close'),
}));

onMounted(() => {
  if (!theses.value.length) store.dispatch('theses/get');
});
</script>

<template>
  <!-- overflow-x-hidden + min-w-0: o painel NUNCA rola na horizontal; conteúdo
       largo (tabelas) rola dentro do próprio bloco, que já tem overflow-x-auto -->
  <div
    ref="painel"
    class="flex flex-col flex-1 h-full min-w-0 max-w-full overflow-x-hidden"
    data-testid="lead-conversation-panel"
  >
    <ClientePanel
      v-if="mostraCliente"
      :conversation-id="conversationId"
      :encaminhando="encaminhando"
      @close="emit('close')"
      @encaminhar="encaminhar"
    >
      <template #fechar>
        <Button v-bind="botaoFechar" />
      </template>
    </ClientePanel>
    <LeadPanelBody
      v-else-if="lead"
      :lead="lead"
      context="conversation"
      :conversation-id="conversationId"
      @discarded="emit('discarded')"
    >
      <template #fechar>
        <Button v-bind="botaoFechar" />
      </template>
    </LeadPanelBody>
    <template v-else>
      <!-- sem lead: barra de 48 própria, com o X -->
      <div
        data-testid="lead-panel-barra"
        class="flex h-12 shrink-0 items-center gap-1 border-b border-n-weak px-2"
      >
        <template v-if="!ensureFailed && !semLead">
          <span class="size-8 !rounded-lg" :class="[ESQUELETO]" />
          <span
            v-for="i in 4"
            :key="i"
            class="ml-1 size-5"
            :class="[ESQUELETO]"
          />
        </template>
        <span class="grow" />
        <Button v-bind="botaoFechar" />
      </div>
      <div v-if="ensureFailed" class="flex-1 p-3 text-sm">
        <p :class="[AVISO, TOM.ruby]">
          {{ $t('RAMON.LEAD_PANEL.LOAD_ERROR') }}
        </p>
        <Button
          data-testid="lead-panel-retry"
          link
          xs
          class="mt-2"
          :label="$t('RAMON.LEAD_PANEL.RETRY')"
          @click="ensure"
        />
      </div>
      <div v-else-if="semLead" class="flex-1 p-3 text-sm text-n-slate-11">
        <p>{{ $t('RAMON.LEAD_PANEL.SEM_LEAD') }}</p>
        <Button
          v-if="naRecepcao"
          data-testid="lead-panel-encaminhar-comercial"
          sm
          class="mt-2"
          :label="$t('RAMON.LEAD_PANEL.ENCAMINHAR_COMERCIAL')"
          :disabled="encaminhando"
          @click="encaminhar"
        />
      </div>
      <!-- esqueleto com as medidas do mockup (conversas.html) -->
      <div
        v-else
        data-testid="lead-panel-esqueleto"
        aria-busy="true"
        class="flex flex-1 flex-col overflow-hidden"
      >
        <div class="flex items-center gap-3 px-3 pt-3.5">
          <span class="size-10 !rounded-full" :class="[ESQUELETO]" />
          <div class="flex flex-col gap-2">
            <span class="h-2 w-[120px]" :class="[ESQUELETO]" />
            <span class="h-2 w-24" :class="[ESQUELETO]" />
          </div>
        </div>
        <span class="ml-3 mt-3.5 h-2 w-[200px]" :class="[ESQUELETO]" />
        <div class="flex gap-2 px-3 pt-4">
          <span class="h-7 w-[120px] !rounded-lg" :class="[ESQUELETO]" />
          <span class="h-7 w-[72px] !rounded-lg" :class="[ESQUELETO]" />
        </div>
        <div class="grid grid-cols-2 gap-2 px-3 pt-5">
          <span class="h-10 !rounded-lg" :class="[ESQUELETO]" />
          <span class="h-10 !rounded-lg" :class="[ESQUELETO]" />
        </div>
        <span class="ml-3 mt-7 h-2 w-[88px]" :class="[ESQUELETO]" />
        <div
          v-for="valor in [
            'w-12',
            'w-[120px]',
            'w-24',
            'w-[84px]',
            'w-[132px]',
            'w-[104px]',
          ]"
          :key="valor"
          class="flex h-8 items-center gap-2 px-3"
        >
          <span class="size-4" :class="[ESQUELETO]" />
          <span class="h-2 w-[72px]" :class="[ESQUELETO]" />
          <span class="ml-3 h-2" :class="[ESQUELETO, valor]" />
        </div>
      </div>
    </template>
  </div>
</template>
