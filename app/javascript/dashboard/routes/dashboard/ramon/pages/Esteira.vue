<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAbrirNoFunil } from '../composables/useAbrirNoFunil';
import { useDockNaTela } from '../composables/useDockNaTela';
import { useRecarregarAoVoltar } from '../composables/useRecarregarAoVoltar';
import { useAlert } from 'dashboard/composables';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import { dynamicTime } from 'shared/helpers/timeHelper';
import RamonEsteiraAPI from 'dashboard/api/ramonEsteira';
import Button from 'dashboard/components-next/button/Button.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import EsqueletoLinhas from '../components/EsqueletoLinhas.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import { oferecerDesfazerNaEsteira } from '../helpers/desfazerEsteira';
import ConversationDock from '../components/kanban/ConversationDock.vue';
import { brlCompact } from '../helpers/currency';
import { dataPorExtenso } from '../helpers/dataLocal';
import { preencherScript } from '../helpers/scripts';
import {
  dataDeVolta,
  manterNaFrente,
  reasonLabel,
  severityDotClass,
  tomMotivo,
} from '../helpers/esteira';
import {
  ATALHO,
  CARTAO,
  CARTAO_STATUS,
  CHIP,
  FILETE,
  FOCO_ANEL,
  ITEM_MENU,
  LINHA,
  ESQUELETO,
  RECARREGANDO,
  SECAO,
  SEGMENTADO,
  SEGMENTADO_ATIVO,
  SEGMENTADO_BOTAO,
  SELECT,
  SOBRESCRITO,
  SOMBRA_XS,
  TEXTO_UI,
  TITULO,
  TOM,
} from '../helpers/ui';

const { t } = useI18n();
const store = useStore();
const router = useRouter();
const { accountScopedRoute } = useAccount();
const dataDeHoje = dataPorExtenso();

// Estado local simples: o item atual é sempre items[0].
// Pular gira a fila; Feito/Adiar removem o item.
const items = ref([]);
const doneCount = ref(0);
const isLoading = ref(true);
const hasError = ref(false);
// De quem é a fila (HJ-05): 'minha' ou 'time'. Começa na que o servidor escolhe pelo papel.
const FILAS = ['minha', 'time'];
const fila = ref(null);
const filaEscolhida = ref(undefined);

// Recarregar mantém na frente o lead em que a pessoa estava (e a conversa dele ao lado).
const fetchEsteira = useRecarregarAoVoltar(async () => {
  isLoading.value = true;
  hasError.value = false;
  try {
    const { data } = await RamonEsteiraAPI.get(filaEscolhida.value);
    items.value = manterNaFrente(data.items || [], items.value[0]?.lead_id);
    doneCount.value = data.board?.done_today || 0;
    fila.value = data.board?.fila || null;
  } catch (e) {
    // Erro de API não pode virar "esteira zerada" comemorativa.
    hasError.value = true;
  } finally {
    isLoading.value = false;
  }
});
onMounted(fetchEsteira);

const trocarFila = nova => {
  if (nova === fila.value) return;
  filaEscolhida.value = nova;
  fetchEsteira();
};

const money = value =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const total = computed(() => items.value.length);
const valueSum = computed(() =>
  items.value.reduce((sum, item) => sum + (Number(item.value) || 0), 0)
);
const current = computed(() => items.value[0] || null);
const upcoming = computed(() => items.value.slice(1));
const nextThree = computed(() => upcoming.value.slice(0, 3));

// Progresso do dia: feitas / (feitas + na fila) — a barra azul do topo.
const dayTotal = computed(() => doneCount.value + total.value);
const progressPct = computed(() =>
  dayTotal.value ? Math.round((doneCount.value / dayTotal.value) * 100) : 0
);

// ---- Script do playbook (tese do lead atual) -----------------------------
const theses = useMapGetter('theses/getTheses');
const thesis = computed(() =>
  current.value?.thesis_id
    ? theses.value.find(x => x.id === current.value.thesis_id)
    : null
);

const ensureThesisItems = async () => {
  const thesisId = current.value?.thesis_id;
  if (!thesisId) return;
  const cached = theses.value.find(x => x.id === thesisId);
  if (cached?.items) return;
  try {
    await store.dispatch('theses/show', thesisId);
  } catch (e) {
    // sem tese carregada = bloco de script simplesmente não aparece
  }
};
watch(() => current.value?.thesis_id, ensureThesisItems, { immediate: true });

const sectionItems = section =>
  (thesis.value?.items || []).filter(i => i.section === section).slice(0, 2);
const scriptItems = computed(() => sectionItems('abertura'));
const objecaoItems = computed(() => sectionItems('objecao'));
const showScript = computed(
  () => scriptItems.value.length > 0 || objecaoItems.value.length > 0
);
const objecoesOpen = ref(false);

const copiedId = ref(null);
const copyScript = async item => {
  try {
    await copyTextToClipboard(preencherScript(item.content, current.value));
  } catch (e) {
    useAlert(t('RAMON.DOCS.COPY_FAILED'));
    return;
  }
  copiedId.value = item.id;
  setTimeout(() => {
    if (copiedId.value === item.id) copiedId.value = null;
  }, 1500);
};

// ---- Última mensagem / última simulação ----------------------------------
const lastMessage = computed(() => current.value?.last_message || null);
const lastMessageTime = computed(() =>
  lastMessage.value ? dynamicTime(lastMessage.value.at) : ''
);

const sim = computed(() => current.value?.ultima_simulacao || null);
const dataBr = iso => (iso ? iso.split('-').reverse().join('/') : '');
const simParamsLine = computed(() => {
  if (!sim.value) return '';
  const parts = [];
  if (sim.value.mensal)
    parts.push(
      t('RAMON.ESTEIRA.LAST_SIMULATION_RMI', { value: money(sim.value.mensal) })
    );
  if (sim.value.parametros?.der)
    parts.push(
      t('RAMON.ESTEIRA.LAST_SIMULATION_DER', {
        value: dataBr(sim.value.parametros.der),
      })
    );
  if (sim.value.honorario_valor)
    parts.push(
      t('RAMON.ESTEIRA.LAST_SIMULATION_FEE', {
        value: money(sim.value.honorario_valor),
      })
    );
  return parts.join(' · ');
});
const simDate = computed(() =>
  sim.value?.em ? new Date(sim.value.em).toLocaleDateString() : ''
);

// ---- Ações ---------------------------------------------------------------
const skip = () => {
  if (items.value.length > 1) items.value.push(items.value.shift());
};

// Clique na lista dos próximos: traz o item pra frente da fila.
const jumpTo = index => {
  const [item] = items.value.splice(index + 1, 1);
  items.value.unshift(item);
};

// Guarda compartilhada: duplo-acionamento em Feito/Adiar comia o próximo.
const isActing = ref(false);

// HJ-12: Feito e Adiar têm "Desfazer" no aviso — um F sem querer não fica.
// A volta põe o item de novo na frente da fila (e tira o Feito da meta).
const voltarItem = (item, feito) => () => {
  if (feito) doneCount.value -= 1;
  items.value.unshift(item);
};

const markDone = async () => {
  const item = current.value;
  if (!item || isActing.value) return;
  isActing.value = true;
  try {
    const { data } = await RamonEsteiraAPI.done(item.lead_id);
    doneCount.value += 1;
    items.value.shift();
    oferecerDesfazerNaEsteira(
      t('RAMON.ESTEIRA.DONE_TOAST'),
      data?.atividade_id,
      voltarItem(item, true)
    );
  } catch (e) {
    useAlert(t('RAMON.ESTEIRA.ACTION_ERROR'));
  } finally {
    isActing.value = false;
  }
};

// Reunião não se adia (perderia lembretes e o horário no Google): o item
// mostra "Remarcar", que abre o lead no Funil — o painel tem o Remarcar.
const isMeetingItem = computed(() => current.value?.task_kind === 'meeting');
const { abrirLead } = useAbrirNoFunil();
// A conversa abre ao lado, no dock da própria Esteira (HJ-11): a fila e a ordem dos "Pular" ficam.
const { conversaAberta, abrirConversa, fecharConversa } = useDockNaTela();
// Trocou o lead da frente (Feito, Adiar, Pular, clique na lista): a conversa do anterior fecha.
watch(
  () => current.value?.lead_id,
  () => {
    if (conversaAberta.value) fecharConversa();
  }
);
const openLeadToReschedule = () => abrirLead(current.value.lead_id);

// Até quando adiar (HJ-01): amanhã, a segunda que vem ou uma data escolhida.
const ADIAR_OPCOES = ['amanha', 'segunda', 'data'];
const adiarQuando = ref('amanha');
const adiarData = ref('');
const amanhaIso = dataDeVolta('amanha');

const snooze = async () => {
  const item = current.value;
  if (!item || isActing.value) return;
  if (isMeetingItem.value) {
    openLeadToReschedule();
    return;
  }
  isActing.value = true;
  try {
    const ate = dataDeVolta(adiarQuando.value, adiarData.value) || amanhaIso;
    const { data } = await RamonEsteiraAPI.snooze(
      item.lead_id,
      item.task_id,
      ate
    );
    items.value.shift();
    oferecerDesfazerNaEsteira(
      t('RAMON.ESTEIRA.SNOOZED_TOAST', { date: dataBr(ate) }),
      data?.atividade_id,
      voltarItem(item, false)
    );
  } catch (e) {
    useAlert(t('RAMON.ESTEIRA.ACTION_ERROR'));
  } finally {
    isActing.value = false;
  }
};

// Abrir conversa: ao lado, na Esteira; sem conversa → Linha da Vida; sem contato → ficha no Funil.
const openConversation = () => {
  const item = current.value;
  if (!item) return;
  if (item.conversation_id) abrirConversa(item.conversation_id);
  else if (item.contact_id) {
    router.push(
      accountScopedRoute('ramon_linha_da_vida', { contactId: item.contact_id })
    );
  } else abrirLead(item.lead_id);
};

const openFunnel = () => router.push(accountScopedRoute('ramon_funil'));
const exitFocus = () => router.push(accountScopedRoute('ramon_index'));

// Atalhos do Modo Foco (mudos em campo focado — o composable cuida disso).
// Com a conversa aberta ao lado, nenhum age, seja qual for o foco: clicar numa
// mensagem deixa o foco no body, e o Espaço pularia o lead por trás da conversa.
// Esc fecha a conversa; depois os atalhos voltam. isActing guarda o duplo-acionamento.
const canAct = () =>
  !isLoading.value &&
  !hasError.value &&
  !!current.value &&
  !conversaAberta.value;

useKeyboardEvents({
  KeyC: {
    action: () => {
      if (canAct()) openConversation();
    },
  },
  KeyF: {
    action: () => {
      if (canAct()) markDone();
    },
  },
  KeyA: {
    action: () => {
      if (canAct()) snooze();
    },
  },
  Space: {
    action: e => {
      if (!canAct()) return;
      e.preventDefault();
      skip();
    },
  },
  // Com a conversa aberta, o Esc é dela (o dock fecha); sem ela, sai do Modo Foco.
  Escape: {
    action: () => {
      if (!conversaAberta.value) exitFocus();
    },
  },
});
</script>

<template>
  <!-- a data embaixo do título, como no Centro de Comando: as abas do Hoje não pulam -->
  <PaginaIntranet
    :titulo="t('RAMON.ESTEIRA.FOCUS_TITLE')"
    :subtitulo="dataDeHoje"
    largura="cheia"
  >
    <!-- 7.1: a fila é filtro; "Sair do foco" é a ação; Recarregar vai para o "⋯" -->
    <template #filtros>
      <div
        v-if="fila"
        data-testid="esteira-fila"
        role="group"
        :class="SEGMENTADO"
        :aria-label="t('RAMON.ESTEIRA.FILA.LABEL')"
      >
        <button
          v-for="opcao in FILAS"
          :key="opcao"
          type="button"
          :data-testid="`esteira-fila-${opcao}`"
          class="px-3"
          :class="[
            SEGMENTADO_BOTAO,
            FOCO_ANEL,
            fila === opcao && [SEGMENTADO_ATIVO, SOMBRA_XS],
          ]"
          :aria-pressed="fila === opcao"
          :disabled="isLoading"
          @click="trocarFila(opcao)"
        >
          {{ t(`RAMON.ESTEIRA.FILA.${opcao.toUpperCase()}`) }}
        </button>
      </div>
    </template>
    <template #acoes>
      <Button
        data-testid="esteira-exit"
        xs
        faded
        slate
        :label="t('RAMON.ESTEIRA.FOCUS_EXIT')"
        @click="exitFocus"
      />
    </template>
    <template #menu>
      <button
        type="button"
        role="menuitem"
        data-testid="esteira-reload"
        :class="ITEM_MENU"
        :disabled="isLoading"
        @click="fetchEsteira"
      >
        <span class="i-lucide-refresh-cw size-4 shrink-0 text-n-slate-11" />
        {{ t('RAMON.ESTEIRA.RELOAD') }}
      </button>
    </template>
    <!-- Topo: progresso do dia e valor em jogo -->
    <div class="flex flex-wrap items-center gap-4">
      <div
        class="flex items-center flex-1 min-w-[160px] gap-2.5"
        data-testid="esteira-progress"
      >
        <span
          class="block flex-1 h-1.5 overflow-hidden rounded-full bg-n-alpha-2"
        >
          <span
            class="block h-full rounded-full bg-n-blue-9 transition-all duration-200"
            :style="{ width: `${progressPct}%` }"
          />
        </span>
        <span
          class="font-mono text-[13px] font-medium tabular-nums text-n-blue-11 whitespace-nowrap"
        >
          {{
            t('RAMON.ESTEIRA.PROGRESS', { done: doneCount, total: dayTotal })
          }}
        </span>
      </div>
      <span class="text-xs text-n-slate-10 whitespace-nowrap">
        {{ t('RAMON.ESTEIRA.AT_STAKE', { value: brlCompact(valueSum) }) }}
      </span>
    </div>

    <!-- Carregando: esqueleto com a forma do cartão do lead e da lista "Depois desta" (7.2) -->
    <div
      v-if="isLoading && !current"
      data-testid="esteira-skeleton"
      aria-busy="true"
      class="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-5"
    >
      <div :class="CARTAO" class="flex flex-col gap-3 !p-6">
        <span :class="ESQUELETO" class="h-3 w-40" />
        <span :class="ESQUELETO" class="h-7 w-56" />
        <span class="flex gap-2">
          <span :class="ESQUELETO" class="h-5 w-24 !rounded-full" />
          <span :class="ESQUELETO" class="h-5 w-20 !rounded-full" />
        </span>
        <span :class="ESQUELETO" class="mt-3 h-4 w-full" />
        <span :class="ESQUELETO" class="h-4 w-4/5" />
        <span class="mt-4 flex gap-2">
          <span :class="ESQUELETO" class="h-8 w-36 !rounded-lg" />
          <span :class="ESQUELETO" class="h-8 w-20 !rounded-lg" />
        </span>
      </div>
      <div :class="CARTAO" class="flex flex-col gap-3 self-start">
        <span :class="ESQUELETO" class="h-3 w-24" />
        <EsqueletoLinhas class="-mx-2" :apoio="false" />
      </div>
    </div>

    <!-- Erro de carga: distinto do estado "esteira zerada" -->
    <div v-else-if="hasError" data-testid="esteira-error" class="max-w-2xl">
      <AvisoFalha
        :frase="t('RAMON.ESTEIRA.LOAD_ERROR')"
        @tentar="fetchEsteira"
      />
    </div>

    <!-- Esteira zerada -->
    <div
      v-else-if="!current"
      data-testid="esteira-empty"
      :class="CARTAO"
      class="max-w-2xl"
    >
      <EstadoVazio
        icone="i-lucide-check-check"
        :titulo="t('RAMON.ESTEIRA.EMPTY_TITLE')"
        :texto="t('RAMON.ESTEIRA.EMPTY_BODY')"
        largo
      >
        <Button
          data-testid="esteira-empty-cta"
          class="mt-4"
          sm
          :label="t('RAMON.ESTEIRA.EMPTY_CTA')"
          @click="openFunnel"
        />
      </EstadoVazio>
    </div>

    <!-- Recarregando (botão, volta à aba): a fila fica na tela, esmaecida -->
    <div
      v-else
      data-testid="esteira-grade"
      class="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-5"
      :class="isLoading && RECARREGANDO"
    >
      <!-- Card hero: o item atual -->
      <div
        data-testid="esteira-current"
        :class="[CARTAO_STATUS, FILETE[tomMotivo(current.reasons[0]?.key)]]"
        class="flex flex-col !p-6"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p :class="SOBRESCRITO" class="text-n-blue-11">
              {{
                t('RAMON.ESTEIRA.SUGGESTED', {
                  action: t(
                    `RAMON.ESTEIRA.ACTION.${current.suggested_action.toUpperCase()}`
                  ),
                })
              }}
            </p>
            <p
              class="mt-1 text-2xl font-semibold leading-8 tracking-[-0.01em] text-n-slate-12"
            >
              {{ current.name }}
            </p>
          </div>
          <span
            v-if="current.value"
            class="flex-none font-mono text-base font-medium tabular-nums text-n-blue-11"
          >
            {{ money(current.value) }}
          </span>
        </div>

        <div data-testid="esteira-reasons" class="flex flex-wrap gap-1.5 mt-3">
          <span
            v-for="reason in current.reasons"
            :key="reason.key"
            :class="[CHIP, TOM[tomMotivo(reason.key)]]"
          >
            {{ reasonLabel(t, reason) }}
          </span>
          <span v-if="current.stage_name" :class="[CHIP, TOM.slate]">
            {{ current.stage_name }}
          </span>
        </div>

        <!-- Script do playbook da tese -->
        <div
          v-if="showScript"
          data-testid="esteira-script"
          :class="SECAO"
          class="mt-4"
        >
          <p :class="TITULO">
            {{
              t('RAMON.ESTEIRA.SCRIPT_TITLE', { thesis: thesis?.name || '' })
            }}
          </p>
          <div
            v-for="item in scriptItems"
            :key="item.id"
            class="mt-2"
            data-testid="esteira-script-item"
          >
            <p class="text-n-slate-11" :class="TEXTO_UI">
              {{ preencherScript(item.content, current) }}
            </p>
            <Button
              :data-testid="`esteira-script-copy-${item.id}`"
              link
              xs
              :label="
                copiedId === item.id
                  ? t('RAMON.PLAYBOOK.COPIED')
                  : t('RAMON.PLAYBOOK.COPY')
              "
              @click="copyScript(item)"
            />
          </div>
          <template v-if="objecaoItems.length">
            <Button
              data-testid="esteira-script-objections-toggle"
              link
              xs
              slate
              class="mt-2"
              :label="
                objecoesOpen
                  ? t('RAMON.ESTEIRA.SCRIPT_OBJECTIONS_HIDE')
                  : t('RAMON.ESTEIRA.SCRIPT_OBJECTIONS_SHOW')
              "
              @click="objecoesOpen = !objecoesOpen"
            />
            <div v-if="objecoesOpen" data-testid="esteira-script-objections">
              <div v-for="item in objecaoItems" :key="item.id" class="mt-2">
                <p class="text-n-slate-11" :class="TEXTO_UI">
                  {{ preencherScript(item.content, current) }}
                </p>
                <Button
                  link
                  xs
                  :label="
                    copiedId === item.id
                      ? t('RAMON.PLAYBOOK.COPIED')
                      : t('RAMON.PLAYBOOK.COPY')
                  "
                  @click="copyScript(item)"
                />
              </div>
            </div>
          </template>
        </div>

        <!-- Ações com atalho visível -->
        <div class="flex flex-wrap items-center gap-2 pt-5 mt-auto">
          <Button
            data-testid="esteira-open-conversation"
            @click="openConversation"
          >
            {{
              current.conversation_id
                ? t('RAMON.ESTEIRA.OPEN_CONVERSATION')
                : t('RAMON.ESTEIRA.OPEN_LIFELINE')
            }}
            <kbd :class="ATALHO">{{ t('RAMON.ESTEIRA.KEY.OPEN') }}</kbd>
          </Button>
          <Button
            data-testid="esteira-done"
            faded
            :disabled="isActing"
            @click="markDone"
          >
            {{ t('RAMON.ESTEIRA.DONE') }}
            <kbd :class="ATALHO">{{ t('RAMON.ESTEIRA.KEY.DONE') }}</kbd>
          </Button>
          <Button
            v-if="isMeetingItem"
            data-testid="esteira-remarcar"
            faded
            slate
            icon="i-lucide-calendar-sync"
            @click="openLeadToReschedule"
          >
            {{ t('RAMON.ESTEIRA.REMARCAR') }}
            <kbd :class="ATALHO">{{ t('RAMON.ESTEIRA.KEY.SNOOZE') }}</kbd>
          </Button>
          <Button
            v-else
            data-testid="esteira-snooze"
            faded
            slate
            :disabled="isActing"
            @click="snooze"
          >
            {{ t('RAMON.ESTEIRA.SNOOZE') }}
            <kbd :class="ATALHO">{{ t('RAMON.ESTEIRA.KEY.SNOOZE') }}</kbd>
          </Button>
          <template v-if="!isMeetingItem">
            <select
              v-model="adiarQuando"
              data-testid="esteira-snooze-quando"
              :class="SELECT"
              class="!w-auto"
              :aria-label="t('RAMON.ESTEIRA.SNOOZE_UNTIL.LABEL')"
            >
              <option v-for="opcao in ADIAR_OPCOES" :key="opcao" :value="opcao">
                {{ t(`RAMON.ESTEIRA.SNOOZE_UNTIL.${opcao.toUpperCase()}`) }}
              </option>
            </select>
            <input
              v-if="adiarQuando === 'data'"
              v-model="adiarData"
              data-testid="esteira-snooze-data"
              type="date"
              :min="amanhaIso"
              :class="SELECT"
              class="!w-auto !pr-3"
              :aria-label="t('RAMON.ESTEIRA.SNOOZE_UNTIL.DATE_LABEL')"
            />
          </template>
          <Button
            data-testid="esteira-skip"
            ghost
            slate
            class="ml-auto"
            @click="skip"
          >
            {{ t('RAMON.ESTEIRA.SKIP') }}
            <kbd :class="ATALHO">{{ t('RAMON.ESTEIRA.KEY.SKIP') }}</kbd>
          </Button>
        </div>
      </div>

      <!-- Coluna de contexto -->
      <div class="flex flex-col gap-3 min-w-0">
        <!-- Última mensagem -->
        <div
          v-if="lastMessage"
          data-testid="esteira-last-message"
          :class="CARTAO"
          class="!p-4"
        >
          <p :class="TITULO" class="mb-2">
            {{ t('RAMON.ESTEIRA.LAST_MESSAGE') }} · {{ lastMessageTime }}
          </p>
          <div
            class="p-3 rounded-xl max-w-[90%] bg-n-alpha-2"
            :class="
              lastMessage.incoming ? 'rounded-tl-sm' : 'rounded-tr-sm ml-auto'
            "
          >
            <p class="text-n-slate-11" :class="TEXTO_UI">
              {{ lastMessage.content }}
            </p>
          </div>
        </div>

        <!-- Simulador · última simulação -->
        <div data-testid="esteira-last-simulation" :class="CARTAO">
          <p :class="TITULO" class="mb-1.5">
            {{ t('RAMON.ESTEIRA.LAST_SIMULATION') }}
          </p>
          <template v-if="sim">
            <div class="flex items-baseline gap-2">
              <span class="font-mono text-2xl font-medium text-n-slate-12">
                {{ `~${money(sim.atrasados)}` }}
              </span>
              <span class="text-[11px] text-n-slate-10">
                {{ t('RAMON.ESTEIRA.LAST_SIMULATION_HINT') }}
              </span>
            </div>
            <p
              v-if="simParamsLine"
              class="mt-1 font-mono text-[11px] text-n-slate-10"
              data-testid="esteira-sim-params"
            >
              {{ simParamsLine }}
            </p>
            <p v-if="simDate" class="mt-0.5 text-[11px] text-n-slate-10">
              {{ t('RAMON.ESTEIRA.LAST_SIMULATION_AT', { date: simDate }) }}
            </p>
          </template>
          <p
            v-else
            class="text-xs text-n-slate-10"
            data-testid="esteira-sim-empty"
          >
            {{ t('RAMON.ESTEIRA.LAST_SIMULATION_EMPTY') }}
          </p>
        </div>

        <!-- Depois desta -->
        <div
          v-if="nextThree.length"
          data-testid="esteira-after-this"
          :class="CARTAO"
          class="!p-4"
        >
          <p :class="TITULO" class="mb-2">
            {{ t('RAMON.ESTEIRA.AFTER_THIS') }}
          </p>
          <div class="flex flex-col gap-0.5">
            <button
              v-for="(item, index) in nextThree"
              :key="item.lead_id"
              type="button"
              data-testid="esteira-next-item"
              :class="LINHA"
              class="flex items-center gap-2.5"
              @click="jumpTo(index)"
            >
              <span
                class="flex-none rounded-full size-1.5"
                :class="severityDotClass(item)"
              />
              <span class="truncate text-n-slate-11" :class="TEXTO_UI">
                {{ item.name }}
              </span>
              <span
                class="flex-shrink-0 ml-auto font-mono text-[11px] tabular-nums text-n-slate-10"
              >
                {{ item.value ? brlCompact(item.value) : '—' }}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <ConversationDock :com-ficha="false" />
  </PaginaIntranet>
</template>
