<script setup>
// Story do painel de cliente ADVBOX (aprovação visual por print, claro/escuro).
// Sem rede: window.axios responde por URL; cada Variant escolhe a resposta no init-state.
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import ClientePanel from './ClientePanel.vue';
import {
  CHAT_ESCRITORIO,
  CLIENTE_OK,
  INBOX_ESCRITORIO,
} from './specs/fixtures/clienteAdvbox';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

// "hoje" de SP (AAAA-MM-DD), para o rodapé "Atualizado hoje" e os avisos de cache.
const hoje = new Date().toLocaleDateString('sv-SE', {
  timeZone: 'America/Sao_Paulo',
});
const semCliente = situacao => ({
  situacao,
  atualizado_em: null,
  em_cache: false,
  cliente: null,
  processos: [],
});
const comAndamentoDeHoje = {
  ...CLIENTE_OK,
  atualizado_em: new Date().toISOString(),
  processos: [
    { ...CLIENTE_OK.processos[0], ultimo_andamento_em: `${hoje} 13:59:00` },
    CLIENTE_OK.processos[1],
  ],
};
const RESPOSTAS = {
  escritorio: comAndamentoDeHoje,
  'nome-longo': {
    ...comAndamentoDeHoje,
    cliente: {
      ...CLIENTE_OK.cliente,
      advogada: { nome: 'Dra. Ana Cristina Albuquerque Wolff', user_id: 7 },
    },
  },
  vazio: semCliente('escolher'),
  'fora-do-expediente': {
    ...comAndamentoDeHoje,
    em_cache: true,
    atualizado_em: `${hoje}T21:02:00Z`,
  },
  'sem-cache': semCliente('fora_do_expediente'),
};

let modo = 'escritorio';
const responder = async url => {
  if (url.endsWith('/clientes')) {
    return {
      data: {
        clientes: [{ id: 1, nome: 'ROSÂNGELA BECKER', cidade: 'TUBARÃO/SC' }],
      },
    };
  }
  if (url.endsWith('/cliente')) {
    if (modo === 'carregando') return new Promise(() => {});
    if (modo === 'erro') throw new Error('rede');
    return { data: RESPOSTAS[modo] };
  }
  return { data: { payload: [] } };
};
window.axios = {
  get: responder,
  post: responder,
  patch: responder,
  put: responder,
  delete: responder,
};

const store = useStore();
store.commit('inboxes/SET_INBOXES', [INBOX_ESCRITORIO]);
// Times em minúsculas, como o Chatwoot grava.
store.commit('teams/SET_TEAMS', [
  { id: 3, name: 'recepção' },
  { id: 4, name: 'advogados' },
  { id: 5, name: 'controladoria' },
]);
const conversa = (chat, sender = {}) => ({
  ...chat,
  messages: [],
  custom_attributes: {},
  labels: [],
  meta: { ...chat.meta, sender: { ...chat.meta.sender, ...sender } },
});
store.commit(types.SET_ALL_CONVERSATION, [
  conversa(CHAT_ESCRITORIO),
  conversa(
    { ...CHAT_ESCRITORIO, id: 319 },
    { name: 'Maria Aparecida de Fátima Rodrigues dos Santos' }
  ),
  // triagem da Recepção: sem responsável e sem time (o ⋯ com Encaminhar ao comercial)
  conversa({
    ...CHAT_ESCRITORIO,
    id: 320,
    meta: { ...CHAT_ESCRITORIO.meta, assignee: null, team: null },
  }),
]);

const com =
  (variante, chat = 318) =>
  () => {
    modo = variante;
    store.commit(types.SET_CURRENT_CHAT_WINDOW, { id: chat });
    return {};
  };
// Abre um menu por clique depois do carregamento (o padrão clicando() do LeadPanelBody.story).
const clicando = (variante, chat, testId) => () => {
  setTimeout(() => {
    document.querySelector(`[data-testid="${testId}"]`)?.click();
  }, 600);
  return com(variante, chat)();
};
</script>

<template>
  <Story
    title="Ramon/Painel de cliente ADVBOX"
    :layout="{ type: 'single', iframe: true }"
  >
    <Variant title="escritorio" :init-state="com('escritorio')">
      <div class="flex h-screen w-[340px] bg-n-surface-2">
        <ClientePanel :conversation-id="318" />
      </div>
    </Variant>
    <Variant
      title="menu-cliente"
      :init-state="clicando('escritorio', 320, 'cliente-mais')"
    >
      <div class="flex h-screen w-[340px] bg-n-surface-2">
        <ClientePanel :conversation-id="320" />
      </div>
    </Variant>
    <Variant title="nome-longo" :init-state="com('nome-longo', 319)">
      <div class="flex h-screen w-[340px] bg-n-surface-2">
        <ClientePanel :conversation-id="319" />
      </div>
    </Variant>
    <Variant title="carregando" :init-state="com('carregando')">
      <div class="flex h-screen w-[340px] bg-n-surface-2">
        <ClientePanel :conversation-id="318" />
      </div>
    </Variant>
    <Variant title="vazio" :init-state="com('vazio')">
      <div class="flex h-screen w-[340px] bg-n-surface-2">
        <ClientePanel :conversation-id="318" />
      </div>
    </Variant>
    <Variant title="fora-do-expediente" :init-state="com('fora-do-expediente')">
      <div class="flex h-screen w-[340px] bg-n-surface-2">
        <ClientePanel :conversation-id="318" />
      </div>
    </Variant>
    <Variant title="sem-cache" :init-state="com('sem-cache')">
      <div class="flex h-screen w-[340px] bg-n-surface-2">
        <ClientePanel :conversation-id="318" />
      </div>
    </Variant>
    <Variant title="erro" :init-state="com('erro')">
      <div class="flex h-screen w-[340px] bg-n-surface-2">
        <ClientePanel :conversation-id="318" />
      </div>
    </Variant>
  </Story>
</template>
