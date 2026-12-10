<script setup>
// app/javascript/dashboard/routes/dashboard/ramon/pages/PortalClientes.vue
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { onKeyStroke } from '@vueuse/core';
import { vOnClickOutside } from '@vueuse/components';
import { useAlert } from 'dashboard/composables';
import PortalClientesAPI from 'dashboard/api/portalClientes';
import RamonCalculosAPI from 'dashboard/api/ramonCalculos';
import LeadsAPI from 'dashboard/api/leads';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import Segmentado from '../components/Segmentado.vue';
import PortalClienteDetalhe from '../components/portal/PortalClienteDetalhe.vue';
import ConfirmModal from '../components/ConfirmModal.vue';
import EsqueletoLinhas from '../components/EsqueletoLinhas.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import Button from 'dashboard/components-next/button/Button.vue';
import {
  BOTAO_CABECALHO,
  AVISO,
  CAMPO,
  ROTULO,
  CARTAO,
  CHIP,
  ICONE_CABECALHO,
  ITEM_MENU,
  ITEM_PERIGO,
  MENU,
  RECARREGANDO,
  SECAO,
  TITULO,
  TOM,
} from '../helpers/ui';
import { FILTROS, filtrarClientes } from '../helpers/portalClientes';
import { navegarMenu } from '../helpers/navegarMenu';

defineOptions({ name: 'RamonPortalClientes' });

const { t } = useI18n();
const route = useRoute();
const clientes = ref([]);
const metricas = ref(null); // funil do piloto + documentos
const isLoading = ref(false);
const hasError = ref(false);
const busca = ref('');
const resultados = ref([]);
// CL-07: cada busca gasta 1 das 500 consultas/dia do ADVBOX. Um pedido por vez; "ninguém" só depois da resposta.
const buscando = ref(false);
const buscou = ref(''); // termo da última resposta do ADVBOX ('' = nada a mostrar)
const buscaCurta = ref(false);
const candidato = ref(null); // cliente do ADVBOX escolhido pra convidar
const emailConvite = ref('');
// Resposta de convite/senha nova: { nome, senha_provisoria, email: { status, para },
// mensagem, whatsapp_url } — aparece uma vez, o hub não guarda a senha em claro.
const senhaGerada = ref(null);
const emailConfigurado = ref(true);
// O que quem está logado pode fazer (o backend decide; aqui só esconde botão).
const permissoes = ref({ gerir_acesso: false, excluir: false });
const aberto = ref(null); // detalhe expandido
const templates = ref([]); // modelos do ZapSign, carregados na 1ª expansão de linha
// Janela de confirmação aberta: { title, message, confirmLabel, confirmColor, acao }.
const confirmacao = ref(null);

const erro = e =>
  useAlert(e?.response?.data?.error || t('RAMON.PORTAL_CLIENTES.ACTION_ERROR'));

const confirmar = async () => {
  const { acao } = confirmacao.value;
  confirmacao.value = null;
  await acao();
};

const carregar = async () => {
  isLoading.value = true;
  hasError.value = false;
  try {
    const { data } = await PortalClientesAPI.get();
    clientes.value = data.payload;
    metricas.value = data.metricas;
    emailConfigurado.value = data.email_configurado !== false;
    permissoes.value = data.permissoes || permissoes.value;
  } catch {
    hasError.value = true;
  } finally {
    isLoading.value = false;
  }
};

const buscar = async () => {
  const termo = busca.value.trim();
  buscaCurta.value = termo.length < 3;
  if (buscaCurta.value || buscando.value) return;
  buscando.value = true;
  buscou.value = '';
  try {
    const { data } = await RamonCalculosAPI.advboxCustomers(termo);
    resultados.value = data.payload;
    buscou.value = termo;
  } catch (e) {
    useAlert(
      e?.response?.data?.error || t('RAMON.PORTAL_CLIENTES.ACTION_ERROR')
    );
  } finally {
    buscando.value = false;
  }
};
const semNinguem = computed(
  () =>
    !!buscou.value &&
    buscou.value === busca.value.trim() &&
    !resultados.value.length
);

const escolher = c => {
  candidato.value = c;
  emailConvite.value = (c.email || '').toLowerCase();
};

const convidar = async () => {
  const c = candidato.value;
  try {
    const { data } = await PortalClientesAPI.create({
      advbox_customer_id: c.id,
      nome: c.name,
      cpf: c.identification,
      email: emailConvite.value,
      telefone: c.cellphone,
    });
    senhaGerada.value = data;
    candidato.value = null;
    resultados.value = [];
    buscou.value = '';
    busca.value = '';
    await carregar();
  } catch (e) {
    useAlert(
      e?.response?.data?.error || t('RAMON.PORTAL_CLIENTES.ACTION_ERROR')
    );
  }
};

// Senha nova derruba a do cliente: sempre passa pela janela de confirmação.
// CL-08: quem nunca foi convidado não tem senha a perder; a janela fala de gerar o acesso.
const JANELA_SENHA = {
  titulo: 'RAMON.PORTAL_CLIENTES.CONFIRM_NEW_PASSWORD_TITLE',
  texto: 'RAMON.PORTAL_CLIENTES.CONFIRM_NEW_PASSWORD',
  textoEmail: 'RAMON.PORTAL_CLIENTES.CONFIRM_NEW_PASSWORD_EMAIL',
  botao: 'RAMON.PORTAL_CLIENTES.CONFIRM_NEW_PASSWORD_BTN',
};
const JANELA_1O_CONVITE = {
  titulo: 'RAMON.PORTAL_CLIENTES.CONFIRM_FIRST_INVITE_TITLE',
  texto: 'RAMON.PORTAL_CLIENTES.CONFIRM_FIRST_INVITE',
  textoEmail: 'RAMON.PORTAL_CLIENTES.CONFIRM_FIRST_INVITE_EMAIL',
  botao: 'RAMON.PORTAL_CLIENTES.CONFIRM_FIRST_INVITE_BTN',
};
const reenviar = c => {
  const j = c.convidado_em ? JANELA_SENHA : JANELA_1O_CONVITE;
  confirmacao.value = {
    title: t(j.titulo, { nome: c.nome }),
    message:
      c.email && emailConfigurado.value
        ? t(j.textoEmail, { email: c.email })
        : t(j.texto),
    confirmLabel: t(j.botao),
    confirmColor: 'blue',
    acao: async () => {
      try {
        const { data } = await PortalClientesAPI.convidar(c.id);
        senhaGerada.value = data;
        resultados.value = [];
        buscou.value = '';
        await carregar();
      } catch (e) {
        erro(e);
      }
    },
  };
};

// Resultado do ADVBOX que já tem acesso ao painel (convidado) — vira "Nova senha".
const comAcesso = c =>
  clientes.value.find(x => x.advbox_customer_id === c.id && x.convidado_em);

// id do cliente cujo detalhe não carregou (mostra erro + tentar de novo na linha).
const erroDetalhe = ref(null);

const carregarDetalhe = async id => {
  erroDetalhe.value = null;
  try {
    const { data } = await PortalClientesAPI.show(id);
    aberto.value = data;
  } catch {
    aberto.value = null;
    erroDetalhe.value = id;
  }
};

const abrir = async id => {
  if (aberto.value?.id === id || erroDetalhe.value === id) {
    aberto.value = null;
    erroDetalhe.value = null;
    return;
  }
  await carregarDetalhe(id);
  if (!templates.value.length) {
    try {
      const resp = await LeadsAPI.zapsignTemplates();
      templates.value = resp.data;
    } catch {
      templates.value = [];
    }
  }
};

const excluir = c => {
  confirmacao.value = {
    title: t('RAMON.PORTAL_CLIENTES.DELETE_TITLE', { nome: c.nome }),
    message: t('RAMON.PORTAL_CLIENTES.DELETE_CONFIRM'),
    confirmLabel: t('RAMON.PORTAL_CLIENTES.DELETE'),
    confirmColor: 'ruby',
    acao: async () => {
      try {
        await PortalClientesAPI.delete(c.id);
        if (aberto.value?.id === c.id) aberto.value = null;
        await carregar();
      } catch (e) {
        erro(e);
      }
    },
  };
};

// Reativar sempre gera senha nova (a anterior deixa de valer) e mostra a entrega.
const reativar = c => {
  confirmacao.value = {
    title: t('RAMON.PORTAL_CLIENTES.REACTIVATE_TITLE', { nome: c.nome }),
    message:
      c.email && emailConfigurado.value
        ? t('RAMON.PORTAL_CLIENTES.REACTIVATE_CONFIRM_EMAIL', {
            email: c.email,
          })
        : t('RAMON.PORTAL_CLIENTES.REACTIVATE_CONFIRM'),
    confirmLabel: t('RAMON.PORTAL_CLIENTES.REACTIVATE'),
    confirmColor: 'blue',
    acao: async () => {
      try {
        const { data } = await PortalClientesAPI.reativar(c.id);
        senhaGerada.value = data;
        await carregar();
      } catch (e) {
        erro(e);
      }
    },
  };
};

// Suspender não apaga nada: só tira o acesso (e derruba as sessões abertas).
const suspender = c => {
  confirmacao.value = {
    title: t('RAMON.PORTAL_CLIENTES.SUSPEND_TITLE', { nome: c.nome }),
    message: t('RAMON.PORTAL_CLIENTES.SUSPEND_CONFIRM'),
    confirmLabel: t('RAMON.PORTAL_CLIENTES.SUSPEND'),
    confirmColor: 'ruby',
    acao: async () => {
      try {
        await PortalClientesAPI.suspender(c.id);
        await carregar();
      } catch (e) {
        erro(e);
      }
    },
  };
};

// ⋯ da linha (CL-17): senha nova, reativar, suspender e excluir saem da vista.
// Cada item abre a mesma janela de confirmação, com o foco no Cancelar.
const menuDe = ref(null); // id do cliente com o ⋯ aberto
// botão ⋯ de cada linha: a janela e o Esc devolvem o foco a ele (o menu some).
const botoesMais = {};
// Acesso ativo que quem está logado gere: senha nova e suspender.
const gereAcessoAtivo = c =>
  permissoes.value.gerir_acesso && !!c.convidado_em && !c.suspenso_em;
const podeReativar = c =>
  permissoes.value.gerir_acesso && !!c.convidado_em && !!c.suspenso_em;
const temMenu = c =>
  (permissoes.value.gerir_acesso && !!c.convidado_em) ||
  permissoes.value.excluir;
const fecharMenu = id => {
  if (menuDe.value === id) menuDe.value = null;
};
// O item abre a janela de confirmação; ela volta o foco ao ⋯ da linha ao fechar.
const escolherNoMenu = (acao, c) => {
  menuDe.value = null;
  acao(c);
  if (confirmacao.value) confirmacao.value.origem = botoesMais[c.id];
};
onKeyStroke('Escape', () => {
  if (menuDe.value === null) return;
  botoesMais[menuDe.value]?.focus();
  menuDe.value = null;
});

const copiar = async (texto, ok) => {
  try {
    await navigator.clipboard.writeText(texto);
    useAlert(t(ok));
  } catch {
    useAlert(t('RAMON.PORTAL_CLIENTES.ACTION_ERROR'));
  }
};

// Linha "E-mail enviado para X / NÃO enviado (motivo)" da senha recém-gerada.
const EMAIL_STATUS = {
  enviado: 'RAMON.PORTAL_CLIENTES.EMAIL_SENT',
  sem_email: 'RAMON.PORTAL_CLIENTES.EMAIL_NOT_SENT_NO_EMAIL',
  sem_servidor: 'RAMON.PORTAL_CLIENTES.EMAIL_NOT_SENT_NO_SERVER',
  falhou: 'RAMON.PORTAL_CLIENTES.EMAIL_NOT_SENT_FAILED',
};

const abrirWhatsapp = () =>
  window.open(senhaGerada.value.whatsapp_url, '_blank', 'noopener');

const METRICAS = [
  'convidados',
  'entraram',
  'voltaram',
  'enviaram',
  'assinaram',
  'docs_pedidos',
  'docs_enviados',
];

const dataCurta = iso =>
  iso ? new Date(iso).toLocaleDateString('pt-BR') : '—';

// Lista: busca por nome/CPF + um filtro rápido por vez.
const filtroBusca = ref('');
const filtro = ref(null);
const campoBusca = ref(null);
const limparFiltros = () => {
  filtroBusca.value = '';
  filtro.value = null;
};
const visiveis = computed(() =>
  filtrarClientes(clientes.value, {
    busca: filtroBusca.value,
    filtro: filtro.value,
  })
);
const contagem = chave =>
  filtrarClientes(clientes.value, { filtro: chave }).length;
// "Todos" + um filtro por vez; clicar de novo no ligado volta para Todos.
const opcoesDeFiltro = computed(() =>
  [null, ...Object.keys(FILTROS)].map(chave => ({
    valor: chave,
    rotulo: t(
      `RAMON.PORTAL_CLIENTES.FILTERS.${(chave || 'todos').toUpperCase()}`
    ),
    testid: `portal-filtro-${chave || 'todos'}`,
  }))
);

// Deep link …/ramon/portal?cliente=<id> (painel do lead): já abre o cliente.
onMounted(async () => {
  await carregar();
  const id = Number(route.query?.cliente);
  if (id && clientes.value.some(c => c.id === id)) await abrir(id);
});
</script>

<template>
  <PaginaIntranet
    :titulo="t('RAMON.PORTAL_CLIENTES.TITLE')"
    :subtitulo="t('RAMON.PORTAL_CLIENTES.SUBTITLE')"
  >
    <!-- Convidar: busca no ADVBOX → escolhe → e-mail → convida -->
    <div :class="CARTAO">
      <div class="flex gap-2">
        <input
          ref="campoBusca"
          v-model="busca"
          type="search"
          :class="CAMPO"
          class="flex-1"
          :aria-label="t('RAMON.PORTAL_CLIENTES.SEARCH')"
          :placeholder="t('RAMON.PORTAL_CLIENTES.SEARCH')"
          @keyup.enter="buscar"
        />
        <Button
          data-testid="portal-buscar"
          sm
          faded
          slate
          icon="i-lucide-search"
          :label="t('RAMON.PORTAL_CLIENTES.SEARCH_BTN')"
          :is-loading="buscando"
          :disabled="buscando"
          @click="buscar"
        />
      </div>
      <p
        v-if="buscaCurta && busca.trim().length < 3"
        data-testid="portal-busca-dica"
        class="mt-2 text-xs text-n-slate-11"
      >
        {{ t('RAMON.PORTAL_CLIENTES.BUSCA_CURTA') }}
      </p>
      <EstadoVazio
        v-if="semNinguem"
        data-testid="portal-busca-vazia"
        class="mt-3 border-t border-n-weak"
        icone="i-lucide-search"
        :titulo="t('RAMON.PORTAL_CLIENTES.BUSCA_VAZIA')"
        :texto="t('RAMON.PORTAL_CLIENTES.BUSCA_VAZIA_TEXTO')"
        largo
      />
      <ul
        v-if="resultados.length"
        class="m-0 mt-3 flex list-none flex-col divide-y divide-n-weak border-t border-n-weak p-0"
      >
        <li
          v-for="c in resultados"
          :key="c.id"
          class="flex items-center justify-between gap-3 py-1.5 text-sm"
        >
          <span class="min-w-0 truncate text-n-slate-12">
            {{ c.name }}
            <span class="ms-1 font-mono text-xs text-n-slate-10">{{
              c.identification
            }}</span>
            <span v-if="comAcesso(c)" class="ms-2" :class="[CHIP, TOM.blue]">
              {{ t('RAMON.PORTAL_CLIENTES.HAS_ACCESS') }}
            </span>
          </span>
          <Button
            v-if="comAcesso(c)"
            link
            xs
            :label="t('RAMON.PORTAL_CLIENTES.NEW_PASSWORD')"
            @click="reenviar(comAcesso(c))"
          />
          <Button
            v-else
            link
            xs
            :label="t('RAMON.PORTAL_CLIENTES.INVITE')"
            @click="escolher(c)"
          />
        </li>
      </ul>
      <div v-if="candidato" class="mt-3 flex items-end gap-2" :class="SECAO">
        <span class="text-sm font-medium text-n-slate-12">{{
          candidato.name
        }}</span>
        <!-- CL-19: rótulo visível acima do campo; o exemplo fica no placeholder -->
        <label data-testid="portal-email-rotulo" class="flex-1" :class="ROTULO">
          {{ t('RAMON.PORTAL_CLIENTES.EMAIL') }}
          <input
            v-model="emailConvite"
            type="email"
            :class="CAMPO"
            :placeholder="t('RAMON.PORTAL_CLIENTES.EMAIL_EXEMPLO')"
          />
        </label>
        <Button
          sm
          icon="i-lucide-send"
          :label="t('RAMON.PORTAL_CLIENTES.INVITE')"
          @click="convidar"
        />
      </div>
    </div>

    <!-- Senha provisória: aparece uma vez, com o caminho de entrega -->
    <div
      v-if="senhaGerada"
      data-testid="portal-senha"
      class="flex flex-col gap-2 !py-3"
      :class="[AVISO, TOM.amber]"
    >
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-sm text-n-slate-12">
          {{
            t('RAMON.PORTAL_CLIENTES.TEMP_PASSWORD', {
              nome: senhaGerada.nome,
            })
          }}
          <strong class="ms-1 font-mono text-base tracking-widest">{{
            senhaGerada.senha_provisoria
          }}</strong>
        </span>
        <Button
          xs
          faded
          slate
          icon="i-lucide-copy"
          :label="t('RAMON.PORTAL_CLIENTES.COPY')"
          @click="
            copiar(senhaGerada.senha_provisoria, 'RAMON.PORTAL_CLIENTES.COPIED')
          "
        />
        <span>{{ t('RAMON.PORTAL_CLIENTES.TEMP_PASSWORD_HINT') }}</span>
        <Button
          link
          xs
          slate
          class="ms-auto"
          :label="t('RAMON.PORTAL_CLIENTES.DISMISS')"
          @click="senhaGerada = null"
        />
      </div>
      <p
        v-if="senhaGerada.email"
        data-testid="portal-email-status"
        class="m-0 flex items-center gap-1.5"
        :class="
          senhaGerada.email.status === 'enviado'
            ? 'text-n-teal-11'
            : 'font-medium text-n-ruby-11'
        "
      >
        <span
          class="size-3.5 shrink-0"
          :class="
            senhaGerada.email.status === 'enviado'
              ? 'i-lucide-mail-check'
              : 'i-lucide-mail-x'
          "
        />
        {{
          t(EMAIL_STATUS[senhaGerada.email.status], {
            email: senhaGerada.email.para,
          })
        }}
      </p>
      <template v-if="senhaGerada.mensagem">
        <p class="m-0 mt-1 text-n-slate-11" :class="TITULO">
          {{ t('RAMON.PORTAL_CLIENTES.READY_MESSAGE') }}
        </p>
        <p
          data-testid="portal-mensagem"
          class="m-0 whitespace-pre-line border-s-2 border-n-amber-9/40 ps-3 text-n-slate-12"
        >
          {{ senhaGerada.mensagem }}
        </p>
        <div class="flex flex-wrap gap-2">
          <Button
            xs
            faded
            slate
            icon="i-lucide-copy"
            :label="t('RAMON.PORTAL_CLIENTES.COPY_MESSAGE')"
            @click="
              copiar(
                senhaGerada.mensagem,
                'RAMON.PORTAL_CLIENTES.MESSAGE_COPIED'
              )
            "
          />
          <Button
            v-if="senhaGerada.whatsapp_url"
            xs
            faded
            teal
            icon="i-ri-whatsapp-line"
            :label="t('RAMON.PORTAL_CLIENTES.OPEN_WHATSAPP')"
            @click="abrirWhatsapp"
          />
        </div>
      </template>
    </div>

    <!-- Funil do piloto + documentos -->
    <div
      v-if="metricas"
      class="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7"
    >
      <div v-for="chave in METRICAS" :key="chave" :class="CARTAO">
        <p
          class="font-mono text-2xl leading-8 font-medium tabular-nums text-n-slate-12"
        >
          {{ metricas[chave] }}
        </p>
        <p class="mt-0.5 text-[11px] leading-snug text-n-slate-10">
          {{ t(`RAMON.PORTAL_CLIENTES.METRICS.${chave.toUpperCase()}`) }}
        </p>
      </div>
    </div>

    <AvisoFalha
      v-if="hasError"
      :frase="t('RAMON.PORTAL_CLIENTES.LOAD_ERROR')"
      @tentar="carregar"
    />
    <!-- Carregando: esqueleto com a forma das linhas da lista (7.2) -->
    <EsqueletoLinhas
      v-if="isLoading && !clientes.length"
      data-testid="portal-carregando"
      :class="CARTAO"
      class="!p-2"
      acao
    />
    <!-- vazio só sem erro: com erro, o aviso de cima basta -->
    <div
      v-else-if="!hasError && !clientes.length"
      data-testid="portal-vazio"
      :class="CARTAO"
    >
      <EstadoVazio
        icone="i-lucide-users"
        :titulo="t('RAMON.PORTAL_CLIENTES.EMPTY')"
        :texto="t('RAMON.PORTAL_CLIENTES.EMPTY_TEXTO')"
        largo
      >
        <button
          type="button"
          :class="BOTAO_CABECALHO"
          class="mt-3"
          @click="campoBusca?.focus()"
        >
          <span class="i-lucide-search size-4" />
          {{ t('RAMON.PORTAL_CLIENTES.BUSCAR_CLIENTE') }}
        </button>
      </EstadoVazio>
    </div>
    <template v-else-if="clientes.length">
      <!-- Busca + filtros rápidos (um por vez) -->
      <div
        class="flex flex-wrap items-center gap-2"
        data-testid="portal-filtros"
      >
        <input
          v-model="filtroBusca"
          type="search"
          :class="CAMPO"
          class="!w-64"
          :aria-label="t('RAMON.PORTAL_CLIENTES.FILTER_SEARCH')"
          :placeholder="t('RAMON.PORTAL_CLIENTES.FILTER_SEARCH')"
        />
        <!-- Seletor segmentado (7.4): "Todos" + um filtro por vez, o ligado com aria-pressed -->
        <Segmentado
          :model-value="filtro"
          data-testid="portal-filtros-rapidos"
          class="max-w-full overflow-x-auto overflow-y-hidden"
          :rotulo="t('RAMON.PORTAL_CLIENTES.FILTERS.GRUPO')"
          :opcoes="opcoesDeFiltro"
          @update:model-value="
            chave => (filtro = filtro === chave ? null : chave)
          "
        >
          <template #default="{ opcao }">
            {{ opcao.rotulo }}
            <span class="font-mono text-xs tabular-nums text-n-slate-11">{{
              opcao.valor ? contagem(opcao.valor) : clientes.length
            }}</span>
          </template>
        </Segmentado>
      </div>
      <div
        v-if="!visiveis.length"
        data-testid="portal-filtro-vazio"
        :class="CARTAO"
      >
        <EstadoVazio
          icone="i-lucide-search"
          :titulo="t('RAMON.PORTAL_CLIENTES.FILTER_EMPTY')"
        >
          <button
            type="button"
            :class="BOTAO_CABECALHO"
            class="mt-3"
            @click="limparFiltros"
          >
            <span class="i-lucide-filter-x size-4" />
            {{ t('RAMON.FILTROS_ATIVOS.LIMPAR') }}
          </button>
        </EstadoVazio>
      </div>
      <ul
        v-else
        class="m-0 flex list-none flex-col divide-y divide-n-weak !p-0"
        :class="[CARTAO, isLoading && RECARREGANDO]"
        :aria-busy="isLoading"
      >
        <li v-for="c in visiveis" :key="c.id" class="px-4 py-3 text-sm">
          <div class="flex items-center gap-4">
            <button
              type="button"
              class="flex min-w-0 flex-1 flex-col items-start gap-1 text-start"
              :aria-expanded="aberto?.id === c.id"
              @click="abrir(c.id)"
            >
              <span class="flex min-w-0 max-w-full items-center gap-2">
                <span
                  class="size-3.5 shrink-0 text-n-slate-10"
                  :class="
                    aberto && aberto.id === c.id
                      ? 'i-lucide-chevron-down'
                      : 'i-lucide-chevron-right'
                  "
                />
                <span class="truncate font-medium text-n-slate-12">{{
                  c.nome
                }}</span>
                <span v-if="c.suspenso_em" :class="[CHIP, TOM.ruby]">
                  {{ t('RAMON.PORTAL_CLIENTES.SUSPENDED') }}
                </span>
                <span
                  v-else
                  :class="[CHIP, c.convidado_em ? TOM.blue : TOM.slate]"
                >
                  {{
                    c.convidado_em
                      ? t('RAMON.PORTAL_CLIENTES.INVITED')
                      : t('RAMON.PORTAL_CLIENTES.NOT_INVITED')
                  }}
                </span>
                <span v-if="c.termos_aceitos_em" :class="[CHIP, TOM.teal]">
                  {{ t('RAMON.PORTAL_CLIENTES.TERMS_OK') }}
                </span>
              </span>
              <!-- cada trecho "rótulo valor" não quebra no meio -->
              <span class="ps-5 text-xs text-n-slate-10">
                <span class="font-mono">{{ c.cpf }}</span>
                <template v-if="c.email"> · {{ c.email }}</template>
                ·
                <span class="whitespace-nowrap">{{
                  t('RAMON.PORTAL_CLIENTES.ACCESS_DAYS', { n: c.dias_acesso })
                }}</span>
                ·
                <span class="whitespace-nowrap">
                  {{ t('RAMON.PORTAL_CLIENTES.SYNCED') }}
                  <span class="font-mono">{{
                    dataCurta(c.sincronizado_em)
                  }}</span>
                </span>
              </span>
            </button>
            <!-- Último acesso em coluna própria -->
            <span class="flex w-24 shrink-0 flex-col items-end">
              <span class="text-[11px] text-n-slate-10">{{
                t('RAMON.PORTAL_CLIENTES.LAST_ACCESS')
              }}</span>
              <span class="font-mono text-xs text-n-slate-12">{{
                dataCurta(c.ultimo_acesso_em)
              }}</span>
            </span>
            <span
              class="w-16 shrink-0 whitespace-nowrap text-right text-xs text-n-slate-11"
            >
              <span class="font-mono">{{ c.envios_count }}</span>
              {{ t('RAMON.PORTAL_CLIENTES.UPLOADS') }}
            </span>
            <!-- 1º convite à vista (todo agente); senha nova, reativar e suspender
                   (gerir_acesso) e excluir (admin) no ⋯. Largura fixa: a coluna
                   "Último acesso" fica alinhada entre as linhas. -->
            <div class="flex w-28 shrink-0 items-center justify-end gap-2">
              <Button
                v-if="!c.convidado_em && !c.suspenso_em"
                data-testid="portal-convidar-linha"
                link
                xs
                :label="t('RAMON.PORTAL_CLIENTES.INVITE')"
                @click="reenviar(c)"
              />
              <div
                v-if="temMenu(c)"
                v-on-click-outside="() => fecharMenu(c.id)"
                class="relative"
                @keydown="navegarMenu"
              >
                <button
                  :ref="el => (botoesMais[c.id] = el)"
                  type="button"
                  data-testid="portal-mais"
                  aria-haspopup="menu"
                  :aria-expanded="menuDe === c.id"
                  :aria-label="
                    t('RAMON.PORTAL_CLIENTES.MORE_ACTIONS', { nome: c.nome })
                  "
                  :title="
                    t('RAMON.PORTAL_CLIENTES.MORE_ACTIONS', { nome: c.nome })
                  "
                  :class="ICONE_CABECALHO"
                  @click="menuDe = menuDe === c.id ? null : c.id"
                >
                  <span class="i-lucide-ellipsis size-4" />
                </button>
                <div
                  v-if="menuDe === c.id"
                  role="menu"
                  data-testid="portal-menu"
                  :aria-label="
                    t('RAMON.PORTAL_CLIENTES.MORE_ACTIONS', { nome: c.nome })
                  "
                  class="absolute right-0 top-full mt-1 w-56"
                  :class="MENU"
                >
                  <button
                    v-if="gereAcessoAtivo(c)"
                    type="button"
                    role="menuitem"
                    data-testid="portal-nova-senha"
                    :class="ITEM_MENU"
                    @click="escolherNoMenu(reenviar, c)"
                  >
                    {{ t('RAMON.PORTAL_CLIENTES.REINVITE') }}
                  </button>
                  <button
                    v-if="podeReativar(c)"
                    type="button"
                    role="menuitem"
                    data-testid="portal-reativar"
                    :class="ITEM_MENU"
                    @click="escolherNoMenu(reativar, c)"
                  >
                    {{ t('RAMON.PORTAL_CLIENTES.REACTIVATE') }}
                  </button>
                  <button
                    v-if="gereAcessoAtivo(c)"
                    type="button"
                    role="menuitem"
                    data-testid="portal-suspender"
                    :class="ITEM_PERIGO"
                    @click="escolherNoMenu(suspender, c)"
                  >
                    {{ t('RAMON.PORTAL_CLIENTES.SUSPEND') }}
                  </button>
                  <button
                    v-if="permissoes.excluir"
                    type="button"
                    role="menuitem"
                    data-testid="portal-excluir"
                    :class="ITEM_PERIGO"
                    @click="escolherNoMenu(excluir, c)"
                  >
                    {{ t('RAMON.PORTAL_CLIENTES.DELETE') }}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div
            v-if="erroDetalhe === c.id"
            data-testid="portal-detalhe-erro"
            class="mt-3 ps-5"
          >
            <AvisoFalha
              :frase="t('RAMON.PORTAL_CLIENTES.DETAIL_ERROR')"
              @tentar="carregarDetalhe(c.id)"
            />
          </div>
          <PortalClienteDetalhe
            v-if="aberto && aberto.id === c.id"
            :key="aberto.id"
            :cliente="aberto"
            :templates="templates"
            :pode-gerir-acesso="permissoes.gerir_acesso"
            @atualizar="aberto = $event"
            @recarregar="carregar"
          />
        </li>
      </ul>
    </template>

    <ConfirmModal
      v-if="confirmacao"
      :title="confirmacao.title"
      :message="confirmacao.message"
      :confirm-label="confirmacao.confirmLabel"
      :confirm-color="confirmacao.confirmColor"
      :origem="confirmacao.origem"
      @confirm="confirmar"
      @cancel="confirmacao = null"
    />
  </PaginaIntranet>
</template>
