<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useAdmin } from 'dashboard/composables/useAdmin';
import { useAgentsList } from 'dashboard/composables/useAgentsList';
import { getReadableInboxByType } from 'dashboard/helper/inbox';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import AvatarIniciais from '../AvatarIniciais.vue';
import FaixaQuemAtende from '../conversation/FaixaQuemAtende.vue';
import LinhaDado from './LinhaDado.vue';
import SecaoRecolhivel from './SecaoRecolhivel.vue';
import { useFlashRemoto } from '../../composables/useFlashRemoto';
import { useQuemAtende } from '../../composables/useQuemAtende';
import { useSalvarCampoLead } from '../../composables/useTrocaEtapa';
import { CONTROLE_NU, ITEM_POP } from '../../helpers/ui';
import { PRIORIDADES, chavePrioridade } from '../../helpers/prioridade';

const props = defineProps({
  lead: { type: Object, required: true },
  inConversation: { type: Boolean, default: false },
});
// Seção ATENDIMENTO do painel do lead: Protocolo, Atendente, Time e Canal (só na conversa), Prioridade e SDR/Closer.
// Atendente e Time gravam como o ConversationAction nativo; SDR/Closer, como o save do Resumo.
defineOptions({ name: 'SecaoAtendimento' });
const { t } = useI18n();
const store = useStore();
const chat = useMapGetter('getSelectedChat');
const teams = useMapGetter('teams/getTeams');
const agents = useMapGetter('agents/getAgents');
const inboxById = useMapGetter('inboxes/getInboxById');
const { agentsList } = useAgentsList(true);
const { isAdmin } = useAdmin();

const conversationId = computed(() => chat.value?.id);
const assignee = computed(() => chat.value?.meta?.assignee);
const team = computed(() => chat.value?.meta?.team);
// Atendente e Time piscam quando mudam por fora (IA ou colega reatribui); edição local não pisca.
const { estado } = useQuemAtende();
const { piscando } = useFlashRemoto(
  {
    atendente: () => [assignee.value?.id, estado.value],
    time: () => team.value?.id,
  },
  () => conversationId.value
);
const teamsList = computed(() => [
  ...(team.value ? [{ id: 0, name: t('TEAMS_SETTINGS.LIST.NONE') }] : []),
  ...(teams.value || []),
]);

const canal = computed(() => {
  const inbox = inboxById.value?.(chat.value?.inbox_id);
  if (!inbox) return '';
  const whats =
    getReadableInboxByType(inbox.channel_type, inbox.phone_number) ===
    'whatsapp';
  return whats
    ? `${t('RAMON.LEAD_PANEL.CANAL_WHATSAPP')} · ${inbox.name}`
    : inbox.name;
});

const copiarProtocolo = async () => {
  try {
    await copyTextToClipboard(String(conversationId.value));
    useAlert(t('RAMON.LEAD_PANEL.PROTOCOLO_COPIADO'));
  } catch (e) {
    useAlert(t('RAMON.DOCS.COPY_FAILED'));
  }
};

// ponytail: sem .catch — assignAgent/assignTeam do core engolem o erro (try/catch vazio) e nunca
// rejeitam; no erro o aviso de sucesso aparece igual ao ConversationAction nativo.
const escolherAgente = (agent, fechar) => {
  fechar();
  const agentId = agent.id;
  store.dispatch('setCurrentChatAssignee', {
    conversationId: conversationId.value,
    assignee: agentId ? agent : null,
  });
  store
    .dispatch('assignAgent', {
      conversationId: conversationId.value,
      agentId,
    })
    .then(() => useAlert(t('CONVERSATION.CHANGE_AGENT')));
};
const escolherTime = (item, fechar) => {
  fechar();
  const id = conversationId.value;
  store.dispatch('setCurrentChatTeam', { team: item, conversationId: id });
  store
    .dispatch('assignTeam', { conversationId: id, teamId: item.id })
    .then(() => useAlert(t('CONVERSATION.CHANGE_TEAM')));
};

// SDR/Closer e Prioridade gravam por useSalvarCampoLead (leads/update; no erro só avisa).
const salvarCampo = useSalvarCampoLead(() => props.lead);
const OWNERS = [
  { campo: 'sdr', icone: 'i-lucide-headset' },
  { campo: 'closer', icone: 'i-lucide-briefcase' },
];
const nomeDe = campo => props.lead?.[`${campo}_name`];
const idDe = campo => props.lead?.[`${campo}_id`];
const salvarResponsavel = (campo, raw) =>
  salvarCampo({ [`${campo}_id`]: raw === '' ? null : Number(raw) });

// Prioridade única do lead (a mesma no cartão do funil e na conversa; o backend leva à conversa).
// null limpa ("Nenhuma").
const COR_PRIORIDADE = {
  urgent: 'bg-[rgb(var(--ramon-perigo-texto))]',
  high: 'bg-[rgb(var(--ramon-atencao-texto))]',
};
const corPrioridade = p => COR_PRIORIDADE[p] || 'bg-n-slate-10';
const escolherPrioridade = (priority, fechar) => {
  fechar();
  salvarCampo({ priority });
};
</script>

<template>
  <SecaoRecolhivel
    data-testid="secao-atendimento"
    :titulo="t('RAMON.LEAD_PANEL.SECAO.ATENDIMENTO')"
  >
    <template v-if="inConversation && conversationId">
      <LinhaDado
        data-testid="lead-row-protocolo"
        icone="i-lucide-ticket"
        :rotulo="t('RAMON.LEAD_PANEL.LINHA.PROTOCOLO')"
        :title="t('RAMON.LEAD_PANEL.PROTOCOLO_COPIAR')"
        @click="copiarProtocolo"
      >
        <span class="font-mono">#{{ conversationId }}</span>
      </LinhaDado>

      <LinhaDado
        data-testid="lead-row-atendente"
        :class="{ 'ramon-flash': piscando('atendente') }"
        icone="i-lucide-user-check"
        :rotulo="t('RAMON.LEAD_PANEL.LINHA.ATENDENTE')"
      >
        <span
          class="flex min-w-0 flex-1"
          :class="{ 'ramon-entra': piscando('atendente') }"
        >
          <FaixaQuemAtende />
        </span>
        <template #menu="{ fechar }">
          <button
            v-for="a in agentsList"
            :key="a.id"
            type="button"
            role="menuitemradio"
            :aria-checked="(assignee?.id || 0) === a.id"
            :data-testid="`lead-opcao-atendente-${a.id}`"
            :class="ITEM_POP"
            @click="escolherAgente(a, fechar)"
          >
            <span class="min-w-0 flex-1 truncate">{{ a.name }}</span>
            <span
              v-if="(assignee?.id || 0) === a.id"
              class="i-lucide-check size-4 shrink-0"
              aria-hidden="true"
            />
          </button>
        </template>
      </LinhaDado>

      <LinhaDado
        data-testid="lead-row-time"
        :class="{ 'ramon-flash': piscando('time') }"
        icone="i-lucide-users"
        :rotulo="t('RAMON.LEAD_PANEL.LINHA.TIME')"
        :vazio="!team?.name"
      >
        <span :class="{ 'ramon-entra': piscando('time') }">
          {{ team?.name || t('RAMON.LEAD_PANEL.VAZIO.TIME') }}
        </span>
        <template #menu="{ fechar }">
          <button
            v-for="item in teamsList"
            :key="item.id"
            type="button"
            role="menuitemradio"
            :aria-checked="(team?.id || 0) === item.id"
            :data-testid="`lead-opcao-time-${item.id}`"
            :class="ITEM_POP"
            @click="escolherTime(item, fechar)"
          >
            <span class="min-w-0 flex-1 truncate">{{ item.name }}</span>
            <span
              v-if="(team?.id || 0) === item.id"
              class="i-lucide-check size-4 shrink-0"
              aria-hidden="true"
            />
          </button>
        </template>
      </LinhaDado>
    </template>

    <LinhaDado
      data-testid="lead-row-prioridade"
      icone="i-lucide-signal"
      :rotulo="t('CONVERSATION.PRIORITY.TITLE')"
      :title="t('RAMON.LEAD_PANEL.PRIORIDADE_DICA')"
      :vazio="!lead.priority"
    >
      <span class="flex min-w-0 items-center gap-1.5">
        <span
          v-if="lead.priority"
          class="size-1.5 shrink-0 rounded-full"
          :class="corPrioridade(lead.priority)"
          aria-hidden="true"
        />
        <span class="truncate">
          {{
            lead.priority
              ? t(chavePrioridade(lead.priority))
              : t('RAMON.LEAD_PANEL.VAZIO.PRIORIDADE')
          }}
        </span>
      </span>
      <template #menu="{ fechar }">
        <button
          v-for="p in PRIORIDADES"
          :key="p"
          type="button"
          role="menuitemradio"
          :aria-checked="lead.priority === p"
          :data-testid="`lead-opcao-prioridade-${p}`"
          :class="ITEM_POP"
          @click="escolherPrioridade(p, fechar)"
        >
          <span
            class="size-1.5 shrink-0 rounded-full"
            :class="corPrioridade(p)"
            aria-hidden="true"
          />
          <span class="min-w-0 flex-1 truncate">{{
            t(chavePrioridade(p))
          }}</span>
          <span
            v-if="lead.priority === p"
            class="i-lucide-check size-4 shrink-0"
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          role="menuitemradio"
          :aria-checked="!lead.priority"
          data-testid="lead-opcao-prioridade-nenhuma"
          :class="ITEM_POP"
          @click="escolherPrioridade(null, fechar)"
        >
          <span class="min-w-0 flex-1 truncate">
            {{ t('CONVERSATION.PRIORITY.OPTIONS.NONE') }}
          </span>
          <span
            v-if="!lead.priority"
            class="i-lucide-check size-4 shrink-0"
            aria-hidden="true"
          />
        </button>
      </template>
    </LinhaDado>

    <LinhaDado
      v-if="inConversation && conversationId"
      data-testid="lead-row-canal"
      icone="i-lucide-message-circle"
      :rotulo="t('RAMON.LEAD_PANEL.LINHA.CANAL')"
    >
      {{ canal }}
    </LinhaDado>

    <LinhaDado
      v-for="o in OWNERS"
      :key="o.campo"
      :data-testid="`lead-row-${o.campo}`"
      :icone="o.icone"
      :rotulo="t(`RAMON.LEAD_PANEL.LINHA.${o.campo.toUpperCase()}`)"
      :vazio="!nomeDe(o.campo)"
      :seta="isAdmin"
    >
      <span
        :data-testid="`panel-${o.campo}`"
        class="flex min-w-0 items-center gap-1.5"
      >
        <AvatarIniciais
          v-if="nomeDe(o.campo)"
          :nome="nomeDe(o.campo)"
          :tamanho="20"
          class="shrink-0"
        />
        <span class="truncate">
          {{
            nomeDe(o.campo) ||
            t(`RAMON.LEAD_PANEL.VAZIO.${o.campo.toUpperCase()}`)
          }}
        </span>
      </span>
      <!-- admin: select transparente sobre a linha inteira (o envoltório relative do LinhaDado) -->
      <select
        v-if="isAdmin"
        :data-testid="`field-${o.campo}`"
        :value="idDe(o.campo) ?? ''"
        :aria-label="t(`RAMON.LEAD_PANEL.LINHA.${o.campo.toUpperCase()}`)"
        class="absolute inset-0 size-full cursor-pointer opacity-0"
        :class="CONTROLE_NU"
        @change="e => salvarResponsavel(o.campo, e.target.value)"
      >
        <option value="">
          {{ t(`RAMON.LEAD_PANEL.VAZIO.${o.campo.toUpperCase()}`) }}
        </option>
        <option v-for="a in agents" :key="a.id" :value="a.id">
          {{ a.name }}
        </option>
      </select>
    </LinhaDado>
  </SecaoRecolhivel>
</template>
