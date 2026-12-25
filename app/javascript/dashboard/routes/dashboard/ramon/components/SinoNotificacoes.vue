<script setup>
import { computed, onMounted, ref } from 'vue';
import { useEventListener } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { vOnClickOutside } from '@vueuse/components';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useAccount } from 'dashboard/composables/useAccount';
import { useEmitter } from 'dashboard/composables/emitter';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import NotificationsAPI from 'dashboard/api/notifications';
import AvatarIniciais from './AvatarIniciais.vue';
import EsqueletoLinhas from './EsqueletoLinhas.vue';
import EstadoVazio from './EstadoVazio.vue';
import {
  agruparNotificacoes,
  tituloDaNotificacao as titulo,
} from '../helpers/notificacoes';
import {
  FOCO_ANEL,
  RAIO_MEDIO,
  SOBRESCRITO,
  SOMBRA_POP,
  TOM,
} from '../helpers/ui';

// Sino do trilho (Eduardo, 20/10): todas as notificações do
// usuário — as do Chatwoot (conversa) e as do hub (primary_actor = Lead, texto
// no push_message_title / meta.label). Notificação nova pelo cable vira um
// toast discreto por 6 s. A chegada de cliente não passa por aqui (tem o
// alerta azul próprio, evento ramon.chegada.*).
const TOAST_MS = 6000;

const store = useStore();
const router = useRouter();
const { t } = useI18n();
const { accountScopedRoute } = useAccount();

const meta = useMapGetter('notifications/getMeta');
const getNotificacoes = useMapGetter('notifications/getFilteredNotifications');
const notificacoes = computed(() =>
  getNotificacoes.value({ sortOrder: 'desc' })
);
const aberto = ref(false);
const toast = ref(null);
let toastTimer = null;

const botao = ref(null);
const unread = computed(() => meta.value?.unreadCount || 0);
const contagem = computed(() => {
  if (!unread.value) return '';
  return unread.value > 99 ? '99+' : String(unread.value);
});
const ariaSino = computed(() =>
  t('RAMON.SINO.ARIA', { n: unread.value }, unread.value)
);
const agrupados = computed(() => agruparNotificacoes(notificacoes.value));
const TITULO_GRUPO = {
  hoje: 'RAMON.SINO.HOJE',
  ontem: 'RAMON.SINO.ONTEM',
  anteriores: 'RAMON.SINO.ANTERIORES',
};
const TOM_ICONE = {
  neutro: 'bg-n-sunken text-n-slate-12',
  alerta: TOM.amber,
  perigo: TOM.ruby,
  ok: TOM.teal,
};
const corpo = n =>
  n.push_message_body && n.push_message_body !== titulo(n)
    ? n.push_message_body
    : '';

// Conversa (id = display_id) ou lead: a conversa dele, senão a ficha.
// ponytail: lead.conversation_id vai na URL como display_id — coincidem em
// produção (mesmo atalho do LeadPanelBody e do Dossiê).
const destino = n => {
  const ator = n.primary_actor || {};
  if (n.primary_actor_type === 'Conversation') {
    return { name: 'inbox_conversation', params: { conversation_id: ator.id } };
  }
  if (n.primary_actor_type === 'PastaPronta') {
    return { name: 'ramon_protocolos', query: { status: 'conferencia' } };
  }
  if (n.notification_type === 'ramon_ia_gasto') {
    return { name: 'captain_ia_uso_index' };
  }
  if (n.primary_actor_type !== 'Lead') {
    return n.notification_type?.startsWith('ramon_')
      ? { name: 'kanban_board' }
      : null;
  }
  return ator.conversation_id
    ? {
        name: 'inbox_conversation',
        params: { conversation_id: ator.conversation_id },
      }
    : { name: 'ramon_lead_dossie', params: { leadId: n.primary_actor_id } };
};

const fechar = () => {
  aberto.value = false;
};
useEventListener(document, 'keydown', e => {
  if (e.key === 'Escape' && aberto.value) {
    fechar();
    botao.value?.focus();
  }
});
// O vazio só depois da resposta (HJ-15): enquanto o store busca, esqueleto. O store nativo não
// guarda erro (a action engole a falha), então o sino ainda não diz "não deu para carregar".
const uiFlags = useMapGetter('notifications/getUIFlags');
const carregando = computed(() => Boolean(uiFlags.value?.isFetching));
const alternar = () => {
  aberto.value = !aberto.value;
  if (aberto.value) store.dispatch('notifications/index');
};

const abrir = n => {
  fechar();
  toast.value = null;
  // Por id (PATCH): o read do store marca por primary_actor e o backend só
  // aceita Conversation — com Lead ele marcaria TODAS como lidas. A contagem
  // volta atualizada pelo notification.updated do cable.
  if (!n.read_at) NotificationsAPI.update(n.id, {}).catch(() => {});
  const rota = destino(n);
  if (rota) router.push(rota);
};

const marcarTodas = () =>
  store.dispatch('notifications/readAll').catch(() => {});

useEmitter(BUS_EVENTS.RAMON_NOTIFICACAO_NOVA, n => {
  if (aberto.value || !n) return;
  toast.value = n;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.value = null;
  }, TOAST_MS);
});

// No mundo Intranet a sidebar do Chatwoot (que buscava a contagem) não monta.
onMounted(() => store.dispatch('notifications/unReadCount'));
</script>

<template>
  <div v-on-click-outside="fechar" class="relative">
    <button
      ref="botao"
      type="button"
      data-testid="sino"
      :title="t('RAMON.SINO.TITULO')"
      :aria-label="ariaSino"
      aria-haspopup="dialog"
      :aria-expanded="String(aberto)"
      class="relative grid size-10 place-content-center text-n-slate-10 transition-colors duration-100"
      :class="[
        RAIO_MEDIO,
        FOCO_ANEL,
        aberto
          ? 'bg-n-alpha-2 text-n-slate-12'
          : 'hover:bg-n-hover hover:text-n-slate-12',
      ]"
      @click="alternar"
    >
      <span class="i-lucide-bell size-[18px]" />
      <span
        v-if="contagem"
        data-testid="sino-contagem"
        role="img"
        :aria-label="contagem"
        class="absolute top-1 h-4 min-w-4 rounded-full bg-n-badge px-1 text-center font-mono text-[10px] font-semibold leading-4 tabular-nums text-white ring-2 ring-[rgb(var(--ramon-rail))] ltr:left-[23px] rtl:right-[23px]"
      >
        {{ contagem }}
      </span>
    </button>

    <div
      v-if="aberto"
      data-testid="sino-painel"
      role="dialog"
      :aria-label="t('RAMON.SINO.TITULO')"
      class="fixed bottom-3 z-50 flex max-h-[calc(100vh-24px)] w-[360px] flex-col overflow-hidden rounded-xl bg-n-solid-2 ltr:left-[86px] rtl:right-[86px]"
      :class="SOMBRA_POP"
    >
      <div
        class="flex h-12 shrink-0 items-center gap-2 border-b border-n-weak ps-4 pe-2"
      >
        <h2 class="text-sm font-semibold text-n-slate-12">
          {{ t('RAMON.SINO.TITULO') }}
        </h2>
        <span v-if="unread > 0" class="text-xs text-n-slate-10">
          <span class="font-mono tabular-nums">{{ unread }}</span>
          {{ t('RAMON.SINO.NAO_LIDAS', unread) }}
        </span>
        <span class="flex-1" />
        <button
          type="button"
          data-testid="sino-marcar-todas"
          class="rounded-md px-2 text-xs font-medium text-n-blue-11 hover:underline disabled:opacity-50 disabled:no-underline"
          :class="[FOCO_ANEL]"
          :disabled="!unread"
          @click="marcarTodas"
        >
          {{ t('RAMON.SINO.MARCAR_TODAS') }}
        </button>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto py-1">
        <EsqueletoLinhas
          v-if="carregando && !notificacoes.length"
          data-testid="sino-carregando"
          class="px-2"
          avatar
        />
        <EstadoVazio
          v-else-if="!notificacoes.length"
          data-testid="sino-vazio"
          icone="i-lucide-bell"
          :titulo="t('RAMON.SINO.VAZIO')"
          :texto="t('RAMON.SINO.VAZIO_TEXTO')"
        />
        <template v-for="grupo in agrupados" :key="grupo.chave">
          <p class="px-4 pt-3 pb-1 text-n-slate-10" :class="[SOBRESCRITO]">
            {{ t(TITULO_GRUPO[grupo.chave]) }}
          </p>
          <button
            v-for="item in grupo.itens"
            :key="item.notificacao.id"
            type="button"
            data-testid="sino-item"
            class="mx-1 flex w-[calc(100%-8px)] items-start gap-3 rounded-lg px-3 py-2.5 text-start hover:bg-n-hover"
            :class="[FOCO_ANEL]"
            @click="abrir(item.notificacao)"
          >
            <AvatarIniciais
              v-if="item.visual.tipo === 'pessoa'"
              :nome="item.visual.nome"
              :tamanho="32"
              aria-hidden="true"
            />
            <AvatarIniciais
              v-else-if="item.visual.tipo === 'ia'"
              :nome="t('RAMON.SINO.IA')"
              :tamanho="32"
              tipo="ia"
              aria-hidden="true"
            />
            <span
              v-else
              class="grid size-8 shrink-0 place-content-center"
              :class="[RAIO_MEDIO, TOM_ICONE[item.visual.tom]]"
            >
              <span class="size-4" :class="[item.visual.icone]" />
            </span>
            <span class="min-w-0 flex-1">
              <span
                class="line-clamp-2 text-[13px] font-normal leading-[18px]"
                :class="
                  item.notificacao.read_at
                    ? 'text-n-slate-11'
                    : 'text-n-slate-12'
                "
              >
                <template v-for="(trecho, i) in item.trechos" :key="i">
                  <b
                    v-if="trecho.nome"
                    :class="
                      item.notificacao.read_at ? 'font-medium' : 'font-semibold'
                    "
                    >{{ trecho.texto }}</b
                  >
                  <span v-else>{{ trecho.texto }}</span>
                </template>
              </span>
              <span
                v-if="corpo(item.notificacao)"
                class="mt-0.5 block truncate text-xs text-n-slate-10"
              >
                {{ corpo(item.notificacao) }}
              </span>
            </span>
            <span class="flex shrink-0 flex-col items-end gap-1.5 pt-px">
              <span
                class="font-mono text-[11px] leading-4 tabular-nums text-n-slate-10"
              >
                {{ item.hora }}
              </span>
              <span
                data-testid="sino-ponto"
                class="size-2 rounded-full bg-[rgb(var(--ramon-nao-lida-texto))]"
                :class="{ invisible: item.notificacao.read_at }"
                :aria-label="
                  item.notificacao.read_at
                    ? undefined
                    : t('RAMON.SINO.NAO_LIDA')
                "
              />
            </span>
          </button>
        </template>
      </div>
      <div
        class="flex h-11 shrink-0 items-center justify-end border-t border-n-weak px-4"
      >
        <router-link
          :to="accountScopedRoute('inbox_view')"
          data-testid="sino-ver-todas"
          class="inline-flex items-center gap-1 rounded-md text-xs font-medium text-n-blue-11 hover:underline"
          :class="[FOCO_ANEL]"
          @click="fechar"
        >
          {{ t('RAMON.SINO.VER_TODAS') }}
          <span class="i-lucide-arrow-right size-3.5" />
        </router-link>
      </div>
    </div>

    <button
      v-if="toast"
      type="button"
      data-testid="sino-toast"
      class="fixed bottom-3 z-[60] flex w-80 max-w-[calc(100vw-2rem)] items-start gap-2 rounded-xl border border-n-weak bg-n-solid-2 px-3 py-2.5 text-start ltr:left-[86px] rtl:right-[86px]"
      :class="[SOMBRA_POP, FOCO_ANEL]"
      @click="abrir(toast)"
    >
      <span class="i-lucide-bell mt-0.5 size-4 shrink-0 text-n-blue-11" />
      <span class="line-clamp-2 text-[13px] text-n-slate-12">
        {{ titulo(toast) }}
      </span>
    </button>
  </div>
</template>
