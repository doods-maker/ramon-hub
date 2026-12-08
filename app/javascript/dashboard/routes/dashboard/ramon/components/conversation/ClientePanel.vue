<script setup>
// Painel de cliente ADVBOX (caixa do Escritório, conversa sem lead): abas, identidade do contato,
// ATENDIMENTO (da conversa), CLIENTE e PROCESSOS (do ADVBOX, via P10) e os estados da consulta.
// Só texto interno: nada daqui vai ao cliente.
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useMapGetter } from 'dashboard/composables/store';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import AndamentoAPI from 'dashboard/api/ramonAndamento';
import Button from 'dashboard/components-next/button/Button.vue';
import ContactConversations from 'dashboard/routes/dashboard/conversation/ContactConversations.vue';
import AvatarIniciais from '../AvatarIniciais.vue';
import EstadoVazio from '../EstadoVazio.vue';
import ArquivosRecebidos from '../lead/ArquivosRecebidos.vue';
import LinhaDado from '../lead/LinhaDado.vue';
import SecaoRecolhivel from '../lead/SecaoRecolhivel.vue';
import CartaoProcesso from './CartaoProcesso.vue';
import { useBuscaClienteAdvbox } from '../../composables/useBuscaClienteAdvbox';
import {
  diaMesAno,
  mesAno,
  nomeProprio,
  quando,
} from '../../helpers/clienteAdvbox';
import { aparenciaDoStatus, textoDoStatus } from '../../helpers/cabecalho';
import { formatPhoneBr } from '../../helpers/phone';
import {
  AVISO,
  BOTAO_SEC_28,
  CAMPO,
  ESQUELETO,
  ITEM_POP,
  NAV_ICONE,
  NAV_ICONE_ATIVO,
  NAV_ICONE_INATIVO,
  TEXTO_META,
  TEXTO_NOME,
  TOM,
} from '../../helpers/ui';

const props = defineProps({
  conversationId: { type: [Number, String], required: true },
});
const emit = defineEmits(['close']);
defineOptions({ name: 'ClientePanel' });

const { t } = useI18n();
const chat = useMapGetter('getSelectedChat');
const inboxGetter = useMapGetter('inboxes/getInbox');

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

// ----- consulta ao ADVBOX (uma por montagem; o cache do P10 protege a cota) -----
const resposta = ref(null);
const erro = ref(false);
const carregar = async customerId => {
  const pedido = props.conversationId;
  resposta.value = null;
  erro.value = false;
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
    aoFalhar: s =>
      useAlert(
        s === 'advbox_fora'
          ? t('RAMON.ANDAMENTO.ADVBOX_FORA')
          : t('RAMON.CLIENTE_PANEL.ERRO')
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
    buscando.value = false;
    limpar();
    carregar();
  },
  { immediate: true }
);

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
  const q = quando(resposta.value.atualizado_em, new Date());
  if (!q) return null;
  return t('RAMON.CLIENTE_PANEL.CACHE', {
    quando: q.hoje ? q.hora : `${q.dia}, ${q.hora}`,
  });
});

// ----- conversa (store) -----
const meta = computed(() => chat.value?.meta || {});
const contato = computed(() => meta.value.sender || {});
const inbox = computed(() => inboxGetter.value?.(chat.value?.inbox_id));
// A7: a regra do canal do SecaoAtendimento (a caixa do Escritório é WhatsApp).
const canal = computed(() =>
  inbox.value
    ? `${t('RAMON.LEAD_PANEL.CANAL_WHATSAPP')} · ${inbox.value.name}`
    : ''
);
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

const AVISO_NEUTRO = `mx-3 mt-3 ${AVISO} !px-2.5 bg-n-sunken text-n-slate-11`;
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
      >
        <button
          v-for="item in ABAS"
          :key="item.id"
          v-tooltip.bottom="t(item.chave)"
          type="button"
          role="tab"
          :data-testid="`cliente-aba-${item.id}`"
          :aria-selected="String(aba === item.id)"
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
      <ContactConversations
        v-if="aba === 'conversas' && contato.id"
        :contact-id="contato.id"
        :conversation-id="chat.id"
      />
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
          class="mx-3 mt-3"
          :class="
            situacao === 'erro'
              ? [AVISO, TOM.ruby]
              : [AVISO, '!px-2.5 bg-n-sunken text-n-slate-11']
          "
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
            @click="carregar()"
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
              </div>
              <Button
                v-if="contato.phone_number"
                data-testid="cliente-telefone"
                link
                slate
                class="!h-5 max-w-full !justify-start !font-mono !text-[13px] !leading-5 tabular-nums !text-n-slate-11 hover:!text-n-slate-12"
                :title="t('RAMON.KANBAN.CARD.COPY_PHONE')"
                :label="formatPhoneBr(contato.phone_number)"
                @click="copiarTelefone"
              />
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
            </LinhaDado>
            <LinhaDado
              data-testid="cliente-linha-time"
              icone="i-lucide-users"
              :rotulo="t('RAMON.LEAD_PANEL.LINHA.TIME')"
              :vazio="!meta.team?.name"
            >
              <span class="min-w-0 truncate capitalize">
                {{ meta.team?.name || t('RAMON.LEAD_PANEL.VAZIO.TIME') }}
              </span>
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
              :class="ITEM_POP"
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

        <template v-else-if="cliente">
          <SecaoRecolhivel
            v-if="aba === 'cliente'"
            data-testid="cliente-secao-cliente"
            :titulo="t('RAMON.CLIENTE_PANEL.SECOES.CLIENTE')"
          >
            <LinhaDado
              data-testid="cliente-linha-cpf"
              icone="i-lucide-id-card"
              :rotulo="t('RAMON.CLIENTE_PANEL.LINHAS.CPF')"
              :vazio="!cliente.cpf_mascarado"
            >
              <span
                class="min-w-0 truncate"
                :class="{ 'font-mono': cliente.cpf_mascarado }"
              >
                {{ cliente.cpf_mascarado || t('RAMON.CLIENTE_PANEL.SEM_CPF') }}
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

          <!-- ponytail: sem processo a seção some; vazio próprio se o Eduardo pedir -->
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
