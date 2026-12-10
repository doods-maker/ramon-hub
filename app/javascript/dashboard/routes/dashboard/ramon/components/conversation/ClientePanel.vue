<script setup>
// Painel de cliente ADVBOX (caixa do Escritório, conversa sem lead): abas, identidade do contato,
// ATENDIMENTO (da conversa), CLIENTE e PROCESSOS (do ADVBOX, via P10), os estados da consulta e a
// atribuição (aviso + Devolver, Atribuir a…, sugestão, Time, ⋯ Encaminhar ao comercial).
// Só texto interno: nada daqui vai ao cliente.
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { onClickOutside, onKeyStroke } from '@vueuse/core';
import { useAlert } from 'dashboard/composables';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import AndamentoAPI from 'dashboard/api/ramonAndamento';
import Button from 'dashboard/components-next/button/Button.vue';
import ContactConversations from 'dashboard/routes/dashboard/conversation/ContactConversations.vue';
import AvatarIniciais from '../AvatarIniciais.vue';
import EstadoVazio from '../EstadoVazio.vue';
import ItemPop from '../lead/ItemPop.vue';
import ArquivosRecebidos from '../lead/ArquivosRecebidos.vue';
import LinhaDado from '../lead/LinhaDado.vue';
import SecaoRecolhivel from '../lead/SecaoRecolhivel.vue';
import CartaoProcesso from './CartaoProcesso.vue';
import { useAbaDoCliente } from '../../composables/useAbaDoCliente';
import { useBuscaClienteAdvbox } from '../../composables/useBuscaClienteAdvbox';
import {
  diaMesAno,
  mesAno,
  mostraSugestao,
  naTriagem,
  nomeProprio,
  quando,
} from '../../helpers/clienteAdvbox';
import { canalDaCaixa } from '../../helpers/canal';
import { aparenciaDoStatus, textoDoStatus } from '../../helpers/cabecalho';
import { assuntoDoEscritorio } from '../../helpers/listaConversas';
import { formatPhoneBr } from '../../helpers/phone';
import { navegarAbas } from '../../helpers/navegarMenu';
import { semAcento } from '../../helpers/texto';
import {
  AVISO,
  BOTAO_SEC_28,
  CAMPO,
  DIVISOR_MENU,
  ESQUELETO,
  FOCO_ANEL,
  ITEM_MENU,
  LINK_AVISO,
  MENU,
  NAV_ICONE,
  NAV_ICONE_ATIVO,
  NAV_ICONE_INATIVO,
  TEXTO_META,
  TEXTO_NOME,
  TEXTO_UI,
  TOM,
} from '../../helpers/ui';

const props = defineProps({
  conversationId: { type: [Number, String], required: true },
  encaminhando: { type: Boolean, default: false },
});
const emit = defineEmits(['close', 'encaminhar']);
defineOptions({ name: 'ClientePanel' });

const { t } = useI18n();
const store = useStore();
const chat = useMapGetter('getSelectedChat');
const inboxGetter = useMapGetter('inboxes/getInbox');
const teams = useMapGetter('teams/getTeams');
const membrosDe = useMapGetter('teamMembers/getTeamMembers');

const ABAS = [
  {
    id: 'cliente',
    icone: 'i-lucide-user',
    chave: 'RAMON.CLIENTE_PANEL.ABAS.CLIENTE',
  },
  {
    id: 'processos',
    icone: 'i-lucide-scale',
    chave: 'RAMON.CLIENTE_PANEL.ABAS.PROCESSOS',
  },
  {
    id: 'conversas',
    icone: 'i-lucide-history',
    chave: 'RAMON.CLIENTE_PANEL.ABAS.CONVERSAS',
  },
  {
    id: 'arquivos',
    icone: 'i-lucide-paperclip',
    chave: 'RAMON.CLIENTE_PANEL.ABAS.ARQUIVOS',
  },
];
const aba = ref('cliente');

// "Ver andamentos" no rastro da IA pede a aba Processos (monta depois do clique ou já está aberto).
const { pedido: pedidoDeAba, consumir } = useAbaDoCliente();
const abrirPedida = () => {
  const pedida = consumir(props.conversationId);
  if (!pedida) return false;
  aba.value = pedida;
  return true;
};
const focarAba = async () => {
  await nextTick();
  document.querySelector(`[data-testid="cliente-aba-${aba.value}"]`)?.focus();
};
watch(pedidoDeAba, () => abrirPedida() && focarAba());

// ----- consulta ao ADVBOX (uma por montagem; o cache do P10 protege a cota) -----
const resposta = ref(null);
const erro = ref(false);
// CPF inteiro (LGPD): só no clique, só no estado do componente; some a cada consulta (troca de conversa,
// escolher outro cliente, Tentar de novo). Cada clique que mostra vira uma linha no Registro de ações.
const cpfInteiro = ref(null);
const pedindoCpf = ref(false);
// O cadastro escolhido na busca vale também para o "Tentar de novo".
let escolhido;
const carregar = async customerId => {
  const pedido = props.conversationId;
  escolhido = customerId;
  resposta.value = null;
  erro.value = false;
  cpfInteiro.value = null;
  pedindoCpf.value = false;
  try {
    const { data } = await AndamentoAPI.cliente(pedido, customerId);
    if (pedido !== props.conversationId) return;
    resposta.value = data;
  } catch {
    if (pedido === props.conversationId) erro.value = true;
  }
};

const buscando = ref(false);
const { termo, clientes, buscou, limpar } = useBuscaClienteAdvbox(
  () => props.conversationId,
  {
    aoFalhar: motivo =>
      useAlert(
        motivo === 'advbox_fora'
          ? t('RAMON.ANDAMENTO.ADVBOX_FORA')
          : t('RAMON.ANDAMENTO.ERRO')
      ),
  }
);
const abrirBusca = () => {
  limpar();
  buscando.value = true;
};
const escolher = cliente => {
  buscando.value = false;
  limpar();
  carregar(cliente.id);
};

watch(
  () => props.conversationId,
  () => {
    aba.value = 'cliente';
    if (abrirPedida()) focarAba();
    buscando.value = false;
    limpar();
    carregar();
  },
  { immediate: true }
);

const mostrarCpf = async () => {
  const pedido = props.conversationId;
  pedindoCpf.value = true;
  try {
    const { data } = await AndamentoAPI.cpf(pedido, resposta.value.cliente.id);
    if (pedido === props.conversationId) cpfInteiro.value = data.cpf;
  } catch (e) {
    if (pedido !== props.conversationId) return;
    const avisos = {
      advbox_fora: t('RAMON.ANDAMENTO.ADVBOX_FORA'),
      sem_cpf: t('RAMON.CLIENTE_PANEL.SEM_CPF'),
    };
    useAlert(
      avisos[e?.response?.data?.situacao] || t('RAMON.CLIENTE_PANEL.CPF_ERRO')
    );
  } finally {
    if (pedido === props.conversationId) pedindoCpf.value = false;
  }
};

const situacao = computed(() =>
  erro.value ? 'erro' : resposta.value?.situacao || 'carregando'
);
const cliente = computed(() =>
  situacao.value === 'ok' ? resposta.value.cliente : null
);
const processos = computed(() =>
  situacao.value === 'ok' ? resposta.value.processos || [] : []
);
const avisoCache = computed(() => {
  if (situacao.value !== 'ok' || !resposta.value.em_cache) return null;
  const momento = quando(resposta.value.atualizado_em, new Date());
  if (!momento) return null;
  return t('RAMON.CLIENTE_PANEL.CACHE', {
    quando: momento.hoje ? momento.hora : `${momento.dia}, ${momento.hora}`,
  });
});

// ----- conversa (store) -----
const meta = computed(() => chat.value?.meta || {});
const contato = computed(() => meta.value.sender || {});
const inbox = computed(() => inboxGetter.value?.(chat.value?.inbox_id));
const canal = computed(() => canalDaCaixa(inbox.value, t));
// A6: a mesma aparência da pílula do cabeçalho; o painel só monta no Escritório.
const status = computed(() => aparenciaDoStatus(chat.value?.status, true));
const textoStatus = computed(() => {
  const { chave, params } = textoDoStatus(
    chat.value?.status,
    chat.value?.snoozed_until
  );
  return t(chave, params);
});

const copiar = async (texto, aviso) => {
  try {
    await copyTextToClipboard(texto);
    useAlert(aviso);
  } catch {
    useAlert(t('RAMON.DOCS.COPY_FAILED'));
  }
};
const copiarProtocolo = () =>
  copiar(String(chat.value?.id), t('RAMON.LEAD_PANEL.PROTOCOLO_COPIADO'));
const copiarTelefone = () =>
  copiar(contato.value.phone_number, t('RAMON.KANBAN.CARD.PHONE_COPIED'));

// ----- atribuição (regras do ca84cb7, ADR 0004) -----
// Aviso "Atribuída a <nome> (time) · menu Meu processo/Recepção · Devolver"; o menu é o mesmo
// assunto da LinhaConversa e o time (minúsculo no Chatwoot) sai em capitalize.
const PONTO = ' · ';
const avisoTime = computed(() =>
  meta.value.team?.name ? ` (${meta.value.team.name})` : ''
);
const avisoMenu = computed(() => {
  const assunto = assuntoDoEscritorio(chat.value, inbox.value);
  return assunto
    ? PONTO +
        t('RAMON.CLIENTE_PANEL.AVISO_MENU', {
          menu: t(`RAMON.LISTA.ASSUNTO.${assunto}`),
        })
    : '';
});
const advogada = computed(() => cliente.value?.advogada);
const sugestao = computed(() =>
  mostraSugestao(advogada.value, meta.value.assignee) ? advogada.value : null
);
// Times do Chatwoot são minúsculos; acha pelo nome sem acento.
const timeChamado = nome =>
  (teams.value || []).find(time => semAcento(time.name).trim() === nome);
const advogados = computed(() => timeChamado('advogados'));
const controladoria = computed(() => timeChamado('controladoria'));
const pessoas = computed(() => {
  const membros = advogados.value ? membrosDe.value(advogados.value.id) : [];
  const doProcesso = advogada.value?.user_id;
  return [...membros].sort(
    (a, b) => Number(b.id === doProcesso) - Number(a.id === doProcesso)
  );
});

// Um menu aberto por vez: 'mais' (⋯) ou 'pessoas' (Atribuir a…). Esc e clique fora fecham.
const menu = ref(null);
const menuMais = ref(null);
const menuPessoas = ref(null);
const fecharMenu = qual => {
  if (!qual || menu.value === qual) menu.value = null;
};
onClickOutside(menuMais, () => fecharMenu('mais'));
onClickOutside(menuPessoas, () => fecharMenu('pessoas'));
onKeyStroke('Escape', () => fecharMenu());
const alternar = qual => {
  menu.value = menu.value === qual ? null : qual;
};
const abrirPessoas = () => {
  alternar('pessoas');
  const time = advogados.value;
  if (menu.value && time && !membrosDe.value(time.id).length) {
    // sem a lista o menu fica vazio, mas o painel segue
    store.dispatch('teamMembers/get', { teamId: time.id }).catch(() => {});
  }
};
const encaminhar = () => {
  menu.value = null;
  emit('encaminhar');
};

// assignAgent/assignTeam do core engolem o erro e só gravam no estado no sucesso:
// sem escrita otimista, o resultado se confere pelo estado (A10) da conversa ATRIBUÍDA, lida
// por id (outra conversa pode ter aberto no meio). Painel que já saiu não avisa.
let desmontado = false;
onUnmounted(() => {
  desmontado = true;
});
const avisar = (mudou, ok) => {
  if (!desmontado)
    useAlert(mudou ? ok : t('RAMON.CLIENTE_PANEL.ERRO_ATRIBUIR'));
};
// Uma atribuição por vez (clique duplo não repete).
let ocupado = false;
const umaPorVez =
  fn =>
  async (...args) => {
    if (ocupado) return;
    ocupado = true;
    menu.value = null;
    // conversa fixada no clique: o resto da ação e a conferência valem para ela
    const id = Number(props.conversationId);
    const metaDe = () => store.getters.getConversationById(id)?.meta || {};
    try {
      await fn(id, metaDe, ...args);
    } finally {
      ocupado = false;
    }
  };
const atribuirPessoa = umaPorVez(async (conversationId, metaDe, agentId) => {
  await store.dispatch('assignAgent', { conversationId, agentId });
  avisar(metaDe().assignee?.id === agentId, t('CONVERSATION.CHANGE_AGENT'));
});
const atribuirTime = umaPorVez(async (conversationId, metaDe, teamId) => {
  await store.dispatch('assignTeam', { conversationId, teamId });
  avisar(metaDe().team?.id === teamId, t('CONVERSATION.CHANGE_TEAM'));
});
// Devolver = volta à triagem. Time primeiro: quem devolve ainda é a responsável (acesso
// garantido) e nenhum dos passos regrava quem atribuiu. Se o time não saiu, para ali.
const devolver = umaPorVez(async (conversationId, metaDe) => {
  await store.dispatch('assignTeam', { conversationId, teamId: 0 });
  if (metaDe().team) {
    avisar(false);
    return;
  }
  await store.dispatch('assignAgent', { conversationId, agentId: null });
  avisar(!metaDe().assignee, t('CONVERSATION.CHANGE_AGENT'));
});

const AVISO_NEUTRO = `mx-3 mt-3 ${AVISO} !px-2.5 bg-n-sunken text-n-slate-11`;
const AVISO_ERRO = `mx-3 mt-3 ${AVISO} ${TOM.ruby}`;
// Link de ação no meio do aviso: herda o tamanho e a linha do texto.
const LINK_NO_TEXTO = `${LINK_AVISO} inline align-baseline [font-size:inherit] leading-[inherit]`;
const MENU_ANCORADO = `absolute top-8 min-w-[232px] ${MENU}`;
const SEGUNDA_LINHA = `block w-full ${TEXTO_META} text-n-slate-10`;
</script>

<template>
  <div
    data-testid="cliente-panel"
    class="flex h-full min-w-0 flex-1 flex-col overflow-hidden"
  >
    <!-- barra de 48: 4 abas, espaçador e o X (slot #fechar) -->
    <div
      class="flex h-12 flex-none items-center gap-1 border-b border-n-weak px-2"
    >
      <div
        role="tablist"
        class="flex items-center gap-1"
        :aria-label="t('RAMON.CLIENTE_PANEL.ABAS.ROTULO')"
        @keydown="navegarAbas"
      >
        <button
          v-for="item in ABAS"
          :key="item.id"
          v-tooltip.bottom="t(item.chave)"
          type="button"
          role="tab"
          :data-testid="`cliente-aba-${item.id}`"
          :aria-selected="String(aba === item.id)"
          :tabindex="aba === item.id ? 0 : -1"
          :aria-label="t(item.chave)"
          :class="[
            NAV_ICONE,
            aba === item.id ? NAV_ICONE_ATIVO : NAV_ICONE_INATIVO,
          ]"
          @click="aba = item.id"
        >
          <span class="block size-4" :class="item.icone" aria-hidden="true" />
        </button>
      </div>
      <span class="flex-1" />
      <slot name="fechar">
        <Button
          data-testid="cliente-panel-close"
          sm
          ghost
          slate
          icon="i-lucide-x"
          :aria-label="t('RAMON.LEAD_PANEL.CLOSE')"
          :title="t('RAMON.LEAD_PANEL.CLOSE')"
          @click="emit('close')"
        />
      </slot>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-6">
      <!-- conteúdo não desenhado no mockup: decisão a confirmar no print -->
      <template v-if="aba === 'conversas'">
        <ContactConversations
          v-if="contato.id"
          :contact-id="contato.id"
          :conversation-id="chat.id"
        />
      </template>
      <ArquivosRecebidos
        v-else-if="aba === 'arquivos'"
        :conversation-id="conversationId"
      />

      <!-- esqueleto: medidas do P09 sem os dois controles de 40 -->
      <div
        v-else-if="situacao === 'carregando'"
        data-testid="cliente-esqueleto"
        aria-busy="true"
        class="flex flex-col overflow-hidden"
      >
        <div class="flex items-center gap-3 px-3 pt-3.5">
          <span class="size-10 !rounded-full" :class="[ESQUELETO]" />
          <div class="flex flex-col gap-2">
            <span class="h-2 w-[120px]" :class="[ESQUELETO]" />
            <span class="h-2 w-24" :class="[ESQUELETO]" />
          </div>
        </div>
        <div class="flex gap-2 px-3 pt-4">
          <span class="h-7 w-[120px] !rounded-lg" :class="[ESQUELETO]" />
          <span class="h-7 w-24 !rounded-lg" :class="[ESQUELETO]" />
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

      <template v-else>
        <!-- avisos da consulta: acima de tudo -->
        <p
          v-if="avisoCache"
          data-testid="cliente-aviso-cache"
          :class="AVISO_NEUTRO"
        >
          {{ avisoCache }}
        </p>
        <p
          v-else-if="situacao === 'fora_do_expediente'"
          data-testid="cliente-sem-cache"
          :class="AVISO_NEUTRO"
        >
          {{ t('RAMON.CLIENTE_PANEL.SEM_CACHE') }}
        </p>
        <div
          v-else-if="situacao === 'advbox_fora' || situacao === 'erro'"
          :data-testid="situacao === 'erro' ? 'cliente-erro' : undefined"
          :class="situacao === 'erro' ? AVISO_ERRO : AVISO_NEUTRO"
        >
          {{
            situacao === 'erro'
              ? t('RAMON.CLIENTE_PANEL.ERRO')
              : t('RAMON.ANDAMENTO.ADVBOX_FORA')
          }}
          <Button
            data-testid="cliente-retry"
            link
            xs
            :label="t('RAMON.LEAD_PANEL.RETRY')"
            @click="carregar(escolhido)"
          />
        </div>

        <template v-if="aba === 'cliente'">
          <!-- identidade: o contato da conversa, em qualquer estado -->
          <div
            data-testid="cliente-identidade"
            class="flex items-center gap-3 px-3 pt-3.5"
          >
            <AvatarIniciais :nome="contato.name || ''" :tamanho="40" />
            <div class="min-w-0 grow">
              <div class="flex min-w-0 items-center gap-0.5">
                <h2
                  data-testid="cliente-nome"
                  class="min-w-0 truncate font-semibold text-n-slate-12"
                  :class="TEXTO_NOME"
                >
                  {{ contato.name }}
                </h2>
                <div
                  v-if="naTriagem(meta)"
                  ref="menuMais"
                  class="relative ml-auto shrink-0"
                >
                  <Button
                    data-testid="cliente-mais"
                    sm
                    ghost
                    slate
                    icon="i-lucide-ellipsis"
                    class="!size-7"
                    aria-haspopup="menu"
                    :aria-expanded="String(menu === 'mais')"
                    :aria-label="t('RAMON.CLIENTE_PANEL.MAIS_ACOES')"
                    :title="t('RAMON.CLIENTE_PANEL.MAIS_ACOES')"
                    @click="alternar('mais')"
                  />
                  <div
                    v-if="menu === 'mais'"
                    role="menu"
                    class="right-0"
                    :class="MENU_ANCORADO"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="lead-panel-encaminhar-comercial"
                      class="disabled:cursor-not-allowed disabled:opacity-50"
                      :class="ITEM_MENU"
                      :disabled="encaminhando"
                      @click="encaminhar"
                    >
                      <span
                        class="i-lucide-send size-4 shrink-0 text-n-slate-10"
                        aria-hidden="true"
                      />
                      {{ t('RAMON.LEAD_PANEL.ENCAMINHAR_COMERCIAL') }}
                    </button>
                  </div>
                </div>
              </div>
              <button
                v-if="contato.phone_number"
                type="button"
                data-testid="cliente-telefone"
                class="block h-5 max-w-full truncate rounded p-0 text-start font-mono tabular-nums text-n-slate-11 hover:text-n-slate-12"
                :class="[TEXTO_UI, FOCO_ANEL]"
                :title="t('RAMON.KANBAN.CARD.COPY_PHONE')"
                @click="copiarTelefone"
              >
                {{ formatPhoneBr(contato.phone_number) }}
              </button>
            </div>
          </div>
          <p
            v-if="cliente?.desde"
            data-testid="cliente-desde"
            class="px-3 pt-1.5 text-n-slate-10"
            :class="TEXTO_META"
          >
            {{
              t('RAMON.CLIENTE_PANEL.DESDE', { data: mesAno(cliente.desde) })
            }}
          </p>

          <p
            v-if="meta.assignee"
            data-testid="cliente-aviso-atribuicao"
            :class="AVISO_NEUTRO"
          >
            {{ t('RAMON.CLIENTE_PANEL.AVISO_ATRIBUIDA_A') }}
            <b class="font-semibold text-n-slate-12">{{
              meta.assignee.name
            }}</b>
            <span v-if="avisoTime" class="capitalize">{{ avisoTime }}</span>
            {{ avisoMenu }}{{ PONTO }}
            <button
              type="button"
              data-testid="cliente-devolver"
              :class="LINK_NO_TEXTO"
              @click="devolver"
            >
              {{ t('RAMON.CLIENTE_PANEL.DEVOLVER') }}
            </button>
          </p>

          <div class="flex gap-2 px-3 pt-3">
            <div ref="menuPessoas" class="relative">
              <button
                type="button"
                data-testid="cliente-atribuir"
                aria-haspopup="menu"
                :aria-expanded="String(menu === 'pessoas')"
                :class="BOTAO_SEC_28"
                @click="abrirPessoas"
              >
                <span class="i-lucide-user-plus size-4" aria-hidden="true" />
                {{ t('RAMON.CLIENTE_PANEL.ATRIBUIR') }}
              </button>
              <div
                v-if="menu === 'pessoas'"
                role="menu"
                data-testid="cliente-menu-pessoas"
                class="left-0"
                :class="MENU_ANCORADO"
              >
                <button
                  v-for="pessoa in pessoas"
                  :key="pessoa.id"
                  type="button"
                  role="menuitem"
                  data-testid="cliente-pessoa"
                  :class="ITEM_MENU"
                  @click="atribuirPessoa(pessoa.id)"
                >
                  <AvatarIniciais :nome="pessoa.name" :tamanho="20" />
                  <span class="min-w-0 flex-1 truncate">{{ pessoa.name }}</span>
                  <span
                    v-if="pessoa.id === advogada?.user_id"
                    class="shrink-0 text-n-slate-10"
                    :class="TEXTO_META"
                  >
                    {{ t('RAMON.CLIENTE_PANEL.DO_PROCESSO') }}
                  </span>
                </button>
                <template v-if="controladoria">
                  <div v-if="pessoas.length" :class="DIVISOR_MENU" />
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="cliente-controladoria"
                    :class="ITEM_MENU"
                    @click="atribuirTime(controladoria.id)"
                  >
                    <span
                      class="i-lucide-users size-4 shrink-0 text-n-slate-10"
                      aria-hidden="true"
                    />
                    {{ t('RAMON.CLIENTE_PANEL.CONTROLADORIA') }}
                  </button>
                </template>
              </div>
            </div>
            <a
              v-if="cliente?.advbox_url"
              data-testid="cliente-abrir-advbox"
              :href="cliente.advbox_url"
              target="_blank"
              rel="noopener noreferrer"
              :class="BOTAO_SEC_28"
            >
              <span class="i-lucide-external-link size-4" aria-hidden="true" />
              {{ t('RAMON.CLIENTE_PANEL.ABRIR_ADVBOX') }}
            </a>
          </div>

          <SecaoRecolhivel
            data-testid="cliente-secao-atendimento"
            :titulo="t('RAMON.LEAD_PANEL.SECAO.ATENDIMENTO')"
          >
            <LinhaDado
              data-testid="cliente-linha-protocolo"
              icone="i-lucide-ticket"
              :rotulo="t('RAMON.LEAD_PANEL.LINHA.PROTOCOLO')"
              :title="t('RAMON.LEAD_PANEL.PROTOCOLO_COPIAR')"
              @click="copiarProtocolo"
            >
              <span class="font-mono">#{{ chat.id }}</span>
            </LinhaDado>
            <LinhaDado
              data-testid="cliente-linha-atribuida"
              alta
              icone="i-lucide-user-check"
              :rotulo="t('RAMON.CLIENTE_PANEL.LINHAS.ATRIBUIDA')"
              :vazio="!meta.assignee"
            >
              <template v-if="meta.assignee">
                <AvatarIniciais :nome="meta.assignee.name" :tamanho="20" />
                <span class="min-w-0 truncate">{{ meta.assignee.name }}</span>
              </template>
              <span v-else class="min-w-0 truncate">
                {{ t('RAMON.CLIENTE_PANEL.SEM_RESPONSAVEL') }}
              </span>
              <span v-if="sugestao" :class="SEGUNDA_LINHA">
                {{
                  t('RAMON.CLIENTE_PANEL.SUGESTAO', {
                    nome: nomeProprio(sugestao.nome),
                  })
                }}{{ PONTO }}
                <button
                  type="button"
                  data-testid="cliente-atribuir-sugestao"
                  :class="LINK_NO_TEXTO"
                  @click.stop="atribuirPessoa(sugestao.user_id)"
                >
                  {{ t('RAMON.CLIENTE_PANEL.ATRIBUIR_SUGESTAO') }}
                </button>
              </span>
            </LinhaDado>
            <LinhaDado
              data-testid="cliente-linha-time"
              icone="i-lucide-users"
              :rotulo="t('RAMON.LEAD_PANEL.LINHA.TIME')"
              :vazio="!meta.team?.name"
            >
              <span
                class="min-w-0 truncate"
                :class="{ capitalize: meta.team?.name }"
              >
                {{ meta.team?.name || t('RAMON.LEAD_PANEL.VAZIO.TIME') }}
              </span>
              <template #menu="{ fechar }">
                <ItemPop
                  v-for="time in teams"
                  :key="time.id"
                  data-testid="cliente-time-opcao"
                  class="capitalize"
                  :rotulo="time.name"
                  :marcado="meta.team?.id === time.id"
                  @click="
                    atribuirTime(time.id);
                    fechar();
                  "
                />
              </template>
            </LinhaDado>
            <LinhaDado
              data-testid="cliente-linha-status"
              :alta="status.motivo"
              icone="i-lucide-circle-dot"
              :rotulo="t('RAMON.CLIENTE_PANEL.LINHAS.STATUS')"
            >
              <span
                class="size-3.5 shrink-0"
                :class="[status.icone, status.corIcone]"
                aria-hidden="true"
              />
              <span class="min-w-0 truncate">{{ textoStatus }}</span>
              <span v-if="status.motivo" :class="SEGUNDA_LINHA">
                {{ t('RAMON.CABECALHO.STATUS.MOTIVO_ESCRITORIO') }}
              </span>
            </LinhaDado>
            <LinhaDado
              data-testid="cliente-linha-canal"
              icone="i-lucide-message-circle"
              :rotulo="t('RAMON.LEAD_PANEL.LINHA.CANAL')"
            >
              <span class="min-w-0 truncate">{{ canal }}</span>
            </LinhaDado>
          </SecaoRecolhivel>
        </template>

        <!-- escolher: no lugar de CLIENTE e PROCESSOS -->
        <EstadoVazio
          v-if="situacao === 'escolher'"
          data-testid="cliente-nao-encontrado"
          icone="i-lucide-search-x"
          :titulo="t('RAMON.CLIENTE_PANEL.NAO_ENCONTRADO')"
        >
          <button
            v-if="!buscando"
            type="button"
            data-testid="cliente-buscar"
            :class="BOTAO_SEC_28"
            @click="abrirBusca"
          >
            {{ t('RAMON.CLIENTE_PANEL.BUSCAR') }}
          </button>
          <div v-else class="flex w-full flex-col gap-1 text-left">
            <input
              v-model="termo"
              type="search"
              :class="CAMPO"
              :placeholder="t('RAMON.ANDAMENTO.BUSCAR')"
              :aria-label="t('RAMON.CLIENTE_PANEL.BUSCAR')"
            />
            <button
              v-for="c in clientes"
              :key="c.id"
              type="button"
              data-testid="cliente-resultado"
              :class="ITEM_MENU"
              @click="escolher(c)"
            >
              <span class="min-w-0 truncate">
                {{
                  [nomeProprio(c.nome), nomeProprio(c.cidade)]
                    .filter(Boolean)
                    .join(' · ')
                }}
              </span>
            </button>
            <p
              v-if="buscou && !clientes.length"
              class="px-2 text-n-slate-11"
              :class="TEXTO_META"
            >
              {{ t('RAMON.ANDAMENTO.NENHUM') }}
            </p>
          </div>
        </EstadoVazio>

        <EstadoVazio
          v-else-if="aba === 'processos' && !processos.length"
          data-testid="cliente-sem-processos"
          icone="i-lucide-scale"
          :titulo="t('RAMON.CLIENTE_PANEL.SEM_PROCESSOS')"
        />

        <template v-else-if="cliente">
          <SecaoRecolhivel
            v-if="aba === 'cliente'"
            data-testid="cliente-secao-cliente"
            :titulo="t('RAMON.CLIENTE_PANEL.SECOES.CLIENTE')"
          >
            <!-- Segue botão depois de mostrar (o foco não sai da linha); aí o clique não faz nada -->
            <LinhaDado
              data-testid="cliente-linha-cpf"
              icone="i-lucide-id-card"
              :rotulo="t('RAMON.CLIENTE_PANEL.LINHAS.CPF')"
              :vazio="!cliente.cpf_mascarado"
              v-bind="
                cliente.cpf_mascarado
                  ? {
                      title: cpfInteiro
                        ? undefined
                        : t('RAMON.CLIENTE_PANEL.MOSTRAR_CPF'),
                      onClick: () => cpfInteiro || pedindoCpf || mostrarCpf(),
                    }
                  : {}
              "
            >
              <span
                class="min-w-0 truncate"
                :class="{ 'font-mono': cliente.cpf_mascarado }"
                aria-live="polite"
              >
                {{
                  cpfInteiro ||
                  cliente.cpf_mascarado ||
                  t('RAMON.CLIENTE_PANEL.SEM_CPF')
                }}
              </span>
            </LinhaDado>
            <LinhaDado
              data-testid="cliente-linha-advogada"
              icone="i-lucide-gavel"
              :rotulo="t('RAMON.CLIENTE_PANEL.LINHAS.ADVOGADA')"
              :vazio="!cliente.advogada?.nome"
            >
              <template v-if="cliente.advogada?.nome">
                <AvatarIniciais :nome="cliente.advogada.nome" :tamanho="20" />
                <span class="min-w-0 truncate">
                  {{ nomeProprio(cliente.advogada.nome) }}
                </span>
              </template>
              <span v-else class="min-w-0 truncate">
                {{ t('RAMON.CLIENTE_PANEL.SEM_ADVOGADA') }}
              </span>
            </LinhaDado>
            <LinhaDado
              data-testid="cliente-linha-cidade"
              icone="i-lucide-map-pin"
              :rotulo="t('RAMON.CLIENTE_PANEL.LINHAS.CIDADE')"
              :vazio="!cliente.cidade"
            >
              <span class="min-w-0 truncate">
                {{
                  nomeProprio(cliente.cidade) ||
                  t('RAMON.CLIENTE_PANEL.SEM_CIDADE')
                }}
              </span>
            </LinhaDado>
            <LinhaDado
              data-testid="cliente-linha-desde"
              icone="i-lucide-hourglass"
              :rotulo="t('RAMON.CLIENTE_PANEL.LINHAS.CLIENTE_DESDE')"
              :vazio="!cliente.desde"
            >
              <span class="min-w-0 truncate">
                {{
                  diaMesAno(cliente.desde) || t('RAMON.CLIENTE_PANEL.SEM_DATA')
                }}
              </span>
            </LinhaDado>
          </SecaoRecolhivel>

          <SecaoRecolhivel
            v-if="processos.length"
            data-testid="cliente-secao-processos"
            :titulo="t('RAMON.CLIENTE_PANEL.SECOES.PROCESSOS')"
          >
            <div class="mx-3 mt-1 flex flex-col gap-3">
              <CartaoProcesso
                v-for="processo in processos"
                :key="processo.id"
                :processo="processo"
                variante="painel"
              />
            </div>
          </SecaoRecolhivel>
        </template>
      </template>
    </div>
  </div>
</template>
