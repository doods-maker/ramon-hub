<script setup>
// Story do cabeçalho da conversa (aprovação visual por print, claro/escuro).
// Sem rede: o store é semeado direto (etapas do Desenho 2, lead fictício).
// Cresce nas tasks seguintes do P05 (IA, status, macros, Resolver, ⋯).
import { provide } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { routeLocationKey } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import RamonIaConversasAPI from 'dashboard/api/ramonIaConversas';
import EtapaNoCabecalho from './EtapaNoCabecalho.vue';
import IaDaConversa from './IaDaConversa.vue';
import PilulaStatus from './PilulaStatus.vue';
import BotaoMacros from './BotaoMacros.vue';
import MoreActions from 'dashboard/components/widgets/conversation/MoreActions.vue';
import ConversationHeader from 'dashboard/components/widgets/conversation/ConversationHeader.vue';
import CabecalhoEsqueleto from './CabecalhoEsqueleto.vue';

// O cabeçalho lê o store da Equipe (pinia); o harness não instala o plugin.
setActivePinia(createPinia());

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

// O harness não tem router: o link "Gerenciar macros" só precisa da conta.
provide(routeLocationKey, { params: { accountId: '1' } });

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

// Chip da IA: conversa pendente, administrador, API da leitura trocada por dado fictício.
RamonIaConversasAPI.get = async () => ({
  data: {
    perfil: 'Equilibrada',
    origem: 'tese',
    etapa: 'Qualificação',
    pausa: null,
    alvo: 'tese:3',
  },
});
const semearIa =
  (abrir = false) =>
  () => {
    semear(2)();
    store.commit('SET_CURRENT_USER', {
      id: 7,
      accounts: [{ id: 1, role: 'administrator' }],
    });
    // O getter de papel lê rootState.route.params.accountId (vuex-router-sync no app real).
    if (!store.state.route)
      store.registerModule('route', { state: { params: { accountId: 1 } } });
    store.commit('SET_ALL_CONVERSATION', [
      {
        id: 101,
        status: 'pending',
        meta: {},
        custom_attributes: {},
        messages: [],
      },
    ]);
    store.commit('SET_CURRENT_CHAT_WINDOW', { id: 101 });
    if (abrir) {
      setTimeout(
        () =>
          document.querySelector('[data-testid="ia-conversa-btn"]')?.click(),
        800
      );
    }
    return {};
  };

// Macros fictícias (as ações do mockup); a ordem é a da lista.
const MACROS = [
  {
    id: 1,
    name: 'Pedir documentos',
    actions: [
      { action_name: 'send_message', action_params: ['Olá!'] },
      { action_name: 'add_label', action_params: ['sem-documentacao'] },
    ],
  },
  {
    id: 2,
    name: 'Confirmar reunião',
    actions: [{ action_name: 'send_message', action_params: ['Combinado!'] }],
  },
  {
    id: 3,
    name: 'Passar ao jurídico',
    actions: [
      { action_name: 'add_label', action_params: ['juridico'] },
      { action_name: 'assign_team', action_params: [1] },
    ],
  },
  {
    id: 4,
    name: 'Encerrar sem retorno',
    actions: [
      { action_name: 'add_private_note', action_params: ['Sem retorno.'] },
      { action_name: 'resolve_conversation', action_params: [] },
    ],
  },
];
const semearMacros = () => {
  store.commit('macros/SET_MACROS', MACROS);
  store.commit('labels/SET_LABELS', [
    { id: 1, title: 'sem-documentacao' },
    { id: 2, title: 'juridico' },
  ]);
  setTimeout(
    () => document.querySelector('[data-testid="macros-abrir"]')?.click(),
    800
  );
  return {};
};

// Barra completa (Resolver ⌄ e ⋯) com a Larissa atendendo, conversa Aberta, relógio
// fixo em 06/12/2026 14:06 (os horários do "Adiar até" saem do relógio).
const fixarRelogio = () => {
  const Real = Date;
  const agora = () => new Real(2026, 11, 6, 14, 6, 0);
  window.Date = class extends Real {
    constructor(...a) {
      if (a.length) super(...a);
      else super(agora().getTime());
    }

    static now() {
      return agora().getTime();
    }
  };
};
const semearBarra = passos => () => {
  fixarRelogio();
  semear(2)();
  store.commit('SET_CURRENT_USER', {
    id: 7,
    accounts: [{ id: 1, role: 'administrator' }],
  });
  if (!store.state.route)
    store.registerModule('route', { state: { params: { accountId: 1 } } });
  store.commit('SET_ALL_CONVERSATION', [
    {
      id: 101,
      status: 'open',
      inbox_id: 1,
      meta: { assignee: { id: 7, name: 'Larissa Souza' } },
      custom_attributes: {},
      messages: [],
    },
  ]);
  store.commit('SET_CURRENT_CHAT_WINDOW', { id: 101 });
  passos.forEach(([seletor, espera]) =>
    setTimeout(() => document.querySelector(seletor)?.click(), espera)
  );
  return {};
};
const ABRIR_RESOLVER = [
  ['[aria-haspopup="menu"][aria-label="Adiar ou marcar como pendente"]', 800],
  ['[data-testid="resolver-adiar"]', 1200],
];
const ABRIR_MAIS = [['[data-testid="mais-abrir"]', 800]];

// Cabeçalho inteiro (montagem do P05): conversa, caixa, contato, lead e painel semeados.
// Nomes e números são fictícios (os do mockup).
const CHATS = {
  comercial: { id: 212, nome: 'Valdir Rosa', caixa: 'Comercial', etapa: 2 },
  // A19: lead parado há 6 dias (banner de follow-up e chip de SLA ficam fora do recolhimento)
  parado: {
    id: 212,
    nome: 'Valdir Rosa',
    caixa: 'Comercial',
    etapa: 2,
    parado: true,
  },
  paradoJuridico: {
    id: 231,
    nome: 'Valdir Schmitz',
    caixa: 'Jurídico',
    etapa: 10,
    status: 'open',
    atendente: 'Larissa Souza',
    parado: true,
  },
  perdido: { id: 187, nome: 'Rogério Lima', caixa: 'Comercial', etapa: 11 },
  juridico: {
    id: 231,
    nome: 'Valdir Schmitz',
    caixa: 'Jurídico',
    etapa: 10,
    status: 'open',
    atendente: 'Larissa Souza',
  },
  escritorio: {
    id: 318,
    nome: 'Rosângela Becker',
    caixa: 'Escritório',
    escritorio: true,
  },
};
const semearConversa = (chave, painelAberto) => () => {
  const c = CHATS[chave];
  store.commit('SET_CURRENT_USER', {
    id: 7,
    accounts: [{ id: 1, role: 'administrator' }],
    ui_settings: { is_contact_sidebar_open: painelAberto },
  });
  if (!store.state.route)
    store.registerModule('route', { state: { params: { accountId: 1 } } });
  store.commit('inboxes/SET_INBOXES', [
    {
      id: 1,
      name: c.caixa,
      channel_type: 'Channel::Whatsapp',
      portaria_enabled: !!c.escritorio,
    },
  ]);
  store.commit('contacts/SET_CONTACT_ITEM', {
    id: 5,
    name: c.nome,
    thumbnail: '',
  });
  if (c.etapa)
    store.commit(`leads/${types.MERGE_LEAD}`, {
      id: c.id,
      name: c.nome,
      conversation_id: c.id,
      lead_stage_id: c.etapa,
      ...(c.parado && {
        stalled: true,
        follow_up_count: 2,
        stage_entered_at: new Date(Date.now() - 6 * 86400000).toISOString(),
      }),
    });
  store.commit('SET_ALL_CONVERSATION', [
    {
      id: c.id,
      inbox_id: 1,
      status: c.status || 'pending',
      meta: {
        sender: { id: 5 },
        assignee: c.atendente ? { id: 7, name: c.atendente } : undefined,
      },
      custom_attributes: {},
      messages: [],
      dataFetched: true,
    },
  ]);
  store.commit('SET_CURRENT_CHAT_WINDOW', { id: c.id });
  return {};
};
const chatDa = chave =>
  store.getters.getAllConversations.find(x => x.id === CHATS[chave].id);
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
    <Variant title="menu-ia" :init-state="semearIa(true)">
      <div class="h-screen bg-n-background p-6">
        <div
          class="flex h-12 w-[502px] items-center justify-between border-b border-n-weak bg-n-surface-1 px-4"
        >
          <EtapaNoCabecalho :conversation-id="101" />
          <IaDaConversa />
        </div>
      </div>
    </Variant>
    <Variant title="menu-ia-escritorio-842" :init-state="semearIa()">
      <div class="h-screen bg-n-background p-6">
        <div
          class="flex h-12 w-[842px] items-center justify-between border-b border-n-weak bg-n-surface-1 px-4"
        >
          <EtapaNoCabecalho :conversation-id="101" />
          <IaDaConversa escritorio so-icone />
        </div>
      </div>
    </Variant>
    <Variant title="status" :init-state="semear(2)">
      <div class="flex h-screen flex-col gap-3 bg-n-background p-6">
        <PilulaStatus status="open" />
        <PilulaStatus status="pending" />
        <PilulaStatus status="pending" escritorio />
        <PilulaStatus status="snoozed" />
        <PilulaStatus status="resolved" />
        <PilulaStatus status="pending" so-icone />
      </div>
    </Variant>
    <Variant title="menu-macros" :init-state="semearMacros">
      <div class="h-screen bg-n-background p-6">
        <div
          class="flex h-12 w-[502px] items-center justify-end border-b border-n-weak bg-n-surface-1 px-4"
        >
          <BotaoMacros :conversation-id="101" />
        </div>
      </div>
    </Variant>
    <Variant title="menu-resolver" :init-state="semearBarra(ABRIR_RESOLVER)">
      <div class="h-screen bg-n-background p-6">
        <div
          class="flex h-12 w-[1042px] items-center gap-1.5 border-b border-n-weak bg-n-surface-1 px-4"
        >
          <EtapaNoCabecalho :conversation-id="101" />
          <span class="grow" />
          <IaDaConversa />
          <PilulaStatus status="open" />
          <BotaoMacros :conversation-id="101" />
          <MoreActions />
        </div>
      </div>
    </Variant>
    <Variant title="menu-mais" :init-state="semearBarra(ABRIR_MAIS)">
      <div class="h-screen bg-n-background p-6">
        <div
          class="flex h-12 w-[502px] items-center justify-end gap-1.5 border-b border-n-weak bg-n-surface-1 px-4"
        >
          <MoreActions />
        </div>
      </div>
    </Variant>
    <Variant title="comercial" :init-state="semearConversa('comercial', true)">
      <div class="h-screen bg-n-background p-6">
        <div class="w-[502px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('comercial')" />
        </div>
      </div>
    </Variant>
    <Variant
      title="comercial-painel-fechado"
      :init-state="semearConversa('comercial', false)"
    >
      <div class="h-screen bg-n-background p-6">
        <div class="w-[842px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('comercial')" />
        </div>
      </div>
    </Variant>
    <Variant title="menu-botao" :init-state="semearConversa('comercial', true)">
      <div class="h-screen bg-n-background p-6">
        <div class="w-[702px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('comercial')" />
        </div>
      </div>
    </Variant>
    <Variant
      title="largura-1366"
      :init-state="semearConversa('comercial', true)"
    >
      <div class="h-screen bg-n-background p-6">
        <div class="w-[428px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('comercial')" />
        </div>
      </div>
    </Variant>
    <Variant
      title="largura-1280"
      :init-state="semearConversa('comercial', true)"
    >
      <div class="h-screen bg-n-background p-6">
        <div class="w-[342px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('comercial')" />
        </div>
      </div>
    </Variant>
    <Variant
      title="largura-1280-painel-fechado"
      :init-state="semearConversa('comercial', false)"
    >
      <div class="h-screen bg-n-background p-6">
        <div class="w-[682px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('comercial')" />
        </div>
      </div>
    </Variant>
    <Variant
      title="perdido-cabecalho"
      :init-state="semearConversa('perdido', true)"
    >
      <div class="h-screen bg-n-background p-6">
        <div class="w-[502px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('perdido')" />
        </div>
      </div>
    </Variant>
    <Variant
      title="escritorio"
      :init-state="semearConversa('escritorio', true)"
    >
      <div class="h-screen bg-n-background p-6">
        <div class="w-[502px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('escritorio')" />
        </div>
      </div>
    </Variant>
    <Variant
      title="escritorio-painel-fechado"
      :init-state="semearConversa('escritorio', false)"
    >
      <div class="h-screen bg-n-background p-6">
        <div class="w-[842px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('escritorio')" />
        </div>
      </div>
    </Variant>
    <Variant
      title="juridico-pessoa-792"
      :init-state="semearConversa('juridico', false)"
    >
      <div class="h-screen bg-n-background p-6">
        <div class="w-[792px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('juridico')" />
        </div>
      </div>
    </Variant>
    <Variant title="parado-842" :init-state="semearConversa('parado', false)">
      <div class="h-screen bg-n-background p-6">
        <div class="w-[842px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('parado')" />
        </div>
      </div>
    </Variant>
    <Variant
      title="parado-792"
      :init-state="semearConversa('paradoJuridico', false)"
    >
      <div class="h-screen bg-n-background p-6">
        <div class="w-[792px] border-b border-n-weak bg-n-surface-1">
          <ConversationHeader :chat="chatDa('paradoJuridico')" />
        </div>
      </div>
    </Variant>
    <Variant title="carregando">
      <div class="h-screen bg-n-background p-6">
        <div class="w-[502px] bg-n-surface-1">
          <CabecalhoEsqueleto />
        </div>
      </div>
    </Variant>
  </Story>
</template>
