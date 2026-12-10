<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import LeadsAPI from 'dashboard/api/leads';
import RamonCalculosAPI from 'dashboard/api/ramonCalculos';
import CalculosAPI from 'dashboard/api/calculos';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import LeadSimulador from '../components/conversation/LeadSimulador.vue';
import ConfirmModal from '../components/ConfirmModal.vue';
import VincularCalculo from '../components/VincularCalculo.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import CalculosDoCliente from '../components/CalculosDoCliente.vue';
import { useAbrirNoFunil } from '../composables/useAbrirNoFunil';
import {
  calculoTipoKey,
  quandoCalculo,
  valorCalculo,
} from '../helpers/calculos';
import { useBuscaPessoa } from '../composables/useBuscaPessoa';
import { useUltimoPedido } from '../composables/useUltimoPedido';
import Button from 'dashboard/components-next/button/Button.vue';
import {
  CAMPO,
  CAMPO_GRANDE,
  ROTULO,
  CARTAO,
  ESQUELETO,
  ITEM_MENU,
  LINHA,
  LINK,
  TITULO,
} from '../helpers/ui';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();

// ---- deep-link (rota com leadId): carrega o lead direto, sem passar pela busca
const lead = ref(null);
const loadingLead = ref(false);
const errorLead = ref(false);
// Pedido da troca de lead: resposta de um lead que já saiu da tela
// (lead lento, Ctrl+K no seguinte) é descartada, inclusive a do reabrir.
const pedidoLead = useUltimoPedido();

// ---- calculadora sem cliente (padrão da tela, uso "hub = Previdenciarista"):
// abre num caso de rascunho invisível no funil; a busca de pessoa fica a um
// clique, pra quando o cálculo tem que ficar pendurado no cliente.
const modo = ref('calculadora');
// Cabeçalho da página (7.1): com lead, o nome dele; na entrada do menu, "Cálculos".
const tituloPagina = computed(() => {
  if (!route.params.leadId) return t('RAMON.CALCULOS.TITLE');
  if (errorLead.value) return t('RAMON.CALCULOS.TITLE'); // reserva: a carga falhou
  return lead.value ? lead.value.contact_name || lead.value.name : '';
});
const subtituloPagina = computed(() => {
  if (route.params.leadId) return lead.value?.thesis_name || '';
  return modo.value === 'calculadora'
    ? t('RAMON.CALCULOS.RASCUNHO_HINT')
    : t('RAMON.CALCULOS.SEARCH_HINT');
});
const rascunho = ref(null);
const rascunhoLoading = ref(false);
const rascunhoError = ref(false);
// Nome de quem ainda não é cliente (consulta rápida): vai junto de cada
// cálculo e vira o segurado_nome do histórico — dá pra reencontrar na busca.
const seguradoNome = ref('');
// Cálculo reaberto do histórico + chave que remonta o simulador com ele.
const restaurado = ref(null);
const simuladorKey = ref(0);

// Entrar na calculadora é sempre entrada LIMPA: repete o POST (que zera o CNIS
// do rascunho no servidor — é lá que o cálculo lê o histórico) e remonta o
// simulador. Sem isso, um cálculo reaberto antes ficaria de resíduo no servidor.
const abrirCalculadora = async () => {
  modo.value = 'calculadora';
  restaurado.value = null;
  seguradoNome.value = '';
  if (rascunhoLoading.value) return;
  rascunhoLoading.value = true;
  rascunhoError.value = false;
  try {
    const { data } = await RamonCalculosAPI.rascunho();
    rascunho.value = data;
    simuladorKey.value += 1;
  } catch (e) {
    rascunhoError.value = true;
  } finally {
    rascunhoLoading.value = false;
  }
};

// ---- histórico: todo cálculo que roda fica guardado com CNIS processado,
// então reabrir volta ao estado exato sem reanexar o PDF.
const historicoOpen = ref(false);
const historico = ref([]);
const historicoQuery = ref('');
const historicoLoading = ref(false);
const historicoError = ref(false);
let historicoTimer = null;

const carregarHistorico = async () => {
  historicoLoading.value = true;
  historicoError.value = false;
  try {
    const { data } = await CalculosAPI.historico(historicoQuery.value.trim());
    historico.value = data.payload || [];
  } catch (e) {
    historicoError.value = true;
  } finally {
    historicoLoading.value = false;
  }
};

const toggleHistorico = () => {
  historicoOpen.value = !historicoOpen.value;
  if (historicoOpen.value) carregarHistorico();
};

watch(historicoQuery, () => {
  clearTimeout(historicoTimer);
  historicoTimer = setTimeout(carregarHistorico, 300);
});

// Item do histórico esperando a resposta da janela "substituir o CNIS?".
const reabrirPendente = ref(null);

// Abre o cálculo devolvido pelo servidor: no MEU rascunho fica na tela (com a
// tese que veio junto); num lead, navega pra calculadora dele.
const abrirReaberto = (data, nome) => {
  restaurado.value = data;
  simuladorKey.value += 1;
  historicoOpen.value = false;
  if (rascunho.value && data.lead_id === rascunho.value.id) {
    modo.value = 'calculadora';
    rascunho.value = {
      ...rascunho.value,
      thesis_id: data.thesis_id ?? null,
      thesis_name: data.thesis_name ?? null,
    };
    seguradoNome.value = nome || '';
  } else {
    // Mesmo lead (linha do Dossiê): replace tira o ?calculo sem criar volta.
    const mesmoLead = Number(route.params.leadId) === data.lead_id;
    router[mesmoLead ? 'replace' : 'push']({
      name: 'ramon_calculos_lead',
      params: { leadId: data.lead_id },
    });
  }
};

// destino 'rascunho' = copia pro meu rascunho e deixa o lead intacto. O
// servidor só troca um CNIS diferente do lead com substituir=true: sem ele,
// responde 409 e a tela pergunta. Outro erro vira aviso e a lista fica.
const executarReabrir = async (item, destino, substituir = false) => {
  reabrirPendente.value = null;
  const vale = pedidoLead.vigente();
  try {
    const { data } = await CalculosAPI.reabrir(item.id, destino, substituir);
    if (!vale()) return;
    abrirReaberto(data, item.segurado_nome);
  } catch (e) {
    if (!vale()) return;
    if (e?.response?.status === 409) {
      reabrirPendente.value = {
        ...item,
        created_at: item.created_at || e.response.data?.created_at,
        lead_sem_cnis: e.response.data?.lead_tem_cnis === false,
      };
    } else {
      useAlert(t('RAMON.CALCULOS.REABRIR_ERRO'));
    }
  }
};

// Cálculo rápido volta sempre no meu rascunho (o servidor garante). De lead
// real que hoje tem OUTRO CNIS, pergunta antes de trocar.
const reabrirCalculo = item => {
  if (item.substitui_cnis) {
    reabrirPendente.value = item;
    return;
  }
  executarReabrir(item);
};

const diaMes = iso =>
  new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });

// "Vincular a cliente": o servidor leva o CNIS pro caso escolhido e a tela
// abre o cálculo dele.
const vinculando = ref(null);
const aoVincular = data => {
  const nome = vinculando.value?.segurado_nome;
  vinculando.value = null;
  abrirReaberto(data, nome);
};

// Apagar pede confirmação e só aparece pra quem calculou (ou admin — o
// servidor decide em pode_apagar). Erro vira aviso; a lista fica.
const apagando = ref(null);
const apagarCalculo = async item => {
  apagando.value = null;
  try {
    await CalculosAPI.delete(item.id);
    historico.value = historico.value.filter(c => c.id !== item.id);
  } catch (e) {
    useAlert(t('RAMON.CALCULOS.APAGAR_ERRO'));
  }
};

// Cálculo novo no simulador: "Cálculos deste cliente" recarrega (a lista fica na tela).
const calculosDoCliente = ref(null);
const aoCalcular = () => calculosDoCliente.value?.recarregar();

// Lead sem conversa (ex.: caso criado pelo AdvBox): volta ao painel dele no Funil.
// ponytail: botão sem href; o Funil não tem rota com o lead selecionado.
const { abrirLead } = useAbrirNoFunil();

const fetchLead = async () => {
  const vale = pedidoLead.novo();
  // A pergunta "substituir o CNIS?" era do lead anterior: não fica por cima.
  reabrirPendente.value = null;
  if (!route.params.leadId) {
    lead.value = null;
    abrirCalculadora();
    return;
  }
  // A tela é reaproveitada entre leads (sem :key no router-view): o cálculo
  // reaberto só vale no lead dele. Trocar de lead (busca, Ctrl+K, painel)
  // abre o simulador limpo, sem o CNIS e o nascimento da pessoa anterior.
  if (restaurado.value?.lead_id !== Number(route.params.leadId)) {
    restaurado.value = null;
  }
  loadingLead.value = true;
  errorLead.value = false;
  let data;
  try {
    ({ data } = await LeadsAPI.show(route.params.leadId));
  } catch (e) {
    if (vale()) {
      errorLead.value = true;
      loadingLead.value = false;
    }
    return;
  }
  if (!vale()) return;
  lead.value = data;
  loadingLead.value = false;
  // Linha do Dossiê (?calculo=<id>): abre aquele cálculo, como o Histórico.
  if (route.query?.calculo) executarReabrir({ id: route.query.calculo });
};

watch(() => route.params.leadId, fetchLead, { immediate: true });

// ---- modo busca (rota sem leadId): achar a pessoa e depois o(s) lead(s) dela
const { query, results, searching, searchError, retrySearch } =
  useBuscaPessoa();
const selectedContact = ref(null);
const contactLeads = ref([]);
const loadingLeads = ref(false);
const leadsError = ref(false);

// ---- AdvBox: busca sob demanda (teto de 500 chamadas/dia lá — nada por tecla)
const advboxResults = ref([]);
const advboxSearching = ref(false);
const advboxError = ref(false);
const advboxSearched = ref(false);
const creating = ref(false);
const createError = ref(false);

watch(query, () => {
  // Nova busca limpa a seleção anterior: sem duas pessoas na tela.
  selectedContact.value = null;
  contactLeads.value = [];
  leadsError.value = false;
  advboxResults.value = [];
  advboxError.value = false;
  advboxSearched.value = false;
  createError.value = false;
});

const openPessoa = async contact => {
  selectedContact.value = contact;
  contactLeads.value = [];
  leadsError.value = false;
  loadingLeads.value = true;
  try {
    const { data } = await LeadsAPI.get({ contact_id: contact.id });
    const leads = data.payload || [];
    if (leads.length === 1) {
      router.push({
        name: 'ramon_calculos_lead',
        params: { leadId: leads[0].id },
      });
    } else {
      contactLeads.value = leads;
    }
  } catch {
    leadsError.value = true;
  } finally {
    loadingLeads.value = false;
  }
};

const openLead = leadId =>
  router.push({ name: 'ramon_calculos_lead', params: { leadId } });

const searchAdvbox = async () => {
  advboxSearching.value = true;
  advboxError.value = false;
  try {
    const { data } = await RamonCalculosAPI.advboxCustomers(query.value.trim());
    advboxResults.value = data.payload || [];
    advboxSearched.value = true;
  } catch (e) {
    advboxError.value = true;
  } finally {
    advboxSearching.value = false;
  }
};

const goToLeads = (contact, leads) => {
  if (leads.length === 1) {
    openLead(leads[0].id);
  } else {
    selectedContact.value = contact;
    contactLeads.value = leads;
  }
};

const criarCaso = async payload => {
  if (creating.value) return;
  creating.value = true;
  createError.value = false;
  try {
    const { data } = await RamonCalculosAPI.criarCaso(payload);
    goToLeads(data.contact, data.leads);
  } catch (e) {
    createError.value = true;
  } finally {
    creating.value = false;
  }
};

const openAdvboxCustomer = c =>
  criarCaso({
    nome: c.name,
    cpf: c.identification,
    telefone: c.cellphone,
    nascimento: c.birthdate,
    email: c.email,
  });

const criarCasoParaContato = () =>
  criarCaso({ contact_id: selectedContact.value.id });

const fmtDate = value => {
  if (!value) return '';
  return new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString(
    'pt-BR'
  );
};

// Linha de baixo do item: quando · tipo · DER · quem calculou.
const metaDe = item => {
  const base = {
    quando: quandoCalculo(item.created_at),
    tipo: t(calculoTipoKey(item.tipo)),
  };
  const linha = item.der
    ? t('RAMON.CALCULOS.HIST_LINHA_DER', { ...base, der: fmtDate(item.der) })
    : t('RAMON.CALCULOS.HIST_LINHA', base);
  return item.user_name
    ? `${linha} · ${t('RAMON.CALCULOS.HIST_POR', { nome: item.user_name })}`
    : linha;
};
</script>

<template>
  <PaginaIntranet
    :titulo="tituloPagina"
    :subtitulo="subtituloPagina"
    largura="estreita"
  >
    <template #acoes>
      <template v-if="route.params.leadId">
        <Button
          v-if="lead"
          data-testid="calculos-novo-calculo"
          sm
          faded
          slate
          icon="i-lucide-calculator"
          :label="$t('RAMON.CALCULOS.CALCULO_RAPIDO_SEM_CLIENTE')"
          @click="router.push({ name: 'ramon_calculos' })"
        />
      </template>
      <template v-else>
        <Button
          v-if="modo === 'calculadora'"
          data-testid="calculos-modo-busca"
          sm
          faded
          slate
          icon="i-lucide-user-search"
          :label="$t('RAMON.CALCULOS.OPEN_SEARCH')"
          @click="modo = 'busca'"
        />
        <Button
          v-else
          data-testid="calculos-modo-calculadora"
          sm
          faded
          slate
          icon="i-lucide-calculator"
          :label="$t('RAMON.CALCULOS.OPEN_RASCUNHO')"
          @click="abrirCalculadora"
        />
      </template>
    </template>
    <!-- 7.1: o Histórico (liga e desliga o painel) vai para o "⋯" -->
    <template v-if="!route.params.leadId" #menu>
      <button
        type="button"
        role="menuitemcheckbox"
        data-testid="calculos-historico-toggle"
        :aria-checked="historicoOpen ? 'true' : 'false'"
        :class="ITEM_MENU"
        @click="toggleHistorico"
      >
        <span class="i-lucide-history size-4 shrink-0 text-n-slate-11" />
        {{ $t('RAMON.CALCULOS.HIST_TOGGLE') }}
        <span
          v-if="historicoOpen"
          class="i-lucide-check ms-auto size-4 shrink-0 text-n-slate-11"
        />
      </button>
    </template>
    <!-- Deep-link: rota com leadId -->
    <template v-if="route.params.leadId">
      <div
        v-if="loadingLead"
        class="flex flex-col gap-4"
        data-testid="calculos-skeleton"
      >
        <span class="h-40 !rounded-xl" :class="ESQUELETO" />
      </div>
      <AvisoFalha
        v-else-if="errorLead"
        data-testid="calculos-error"
        :frase="$t('RAMON.CALCULOS.ERROR')"
        @tentar="fetchLead"
      />
      <div v-else-if="lead">
        <!-- CL-04 + CL-12: links (com href, abrem em nova aba) para a conversa e as telas da pessoa -->
        <nav class="-mt-2 mb-4 flex flex-wrap items-center gap-4 text-xs">
          <router-link
            v-if="lead.conversation_id"
            data-testid="calculos-voltar-lead"
            class="inline-flex items-center gap-1"
            :class="LINK"
            :to="{
              name: 'inbox_conversation',
              params: { conversation_id: lead.conversation_id },
            }"
          >
            <span class="i-lucide-arrow-left size-3.5" />
            {{ $t('RAMON.CALCULOS.VOLTAR_LEAD') }}
          </router-link>
          <button
            v-else
            type="button"
            data-testid="calculos-voltar-lead-funil"
            class="inline-flex items-center gap-1"
            :class="LINK"
            @click="abrirLead(lead.id)"
          >
            <span class="i-lucide-arrow-left size-3.5" />
            {{ $t('RAMON.CALCULOS.VOLTAR_LEAD') }}
          </button>
          <router-link
            data-testid="calculos-dossie"
            class="inline-flex items-center gap-1"
            :class="LINK"
            :to="{ name: 'ramon_lead_dossie', params: { leadId: lead.id } }"
          >
            <span class="i-lucide-file-text size-3.5" />
            {{ $t('RAMON.DOSSIE.OPEN') }}
          </router-link>
          <router-link
            v-if="lead.contact_id"
            data-testid="calculos-linha-da-vida"
            class="inline-flex items-center gap-1"
            :class="LINK"
            :to="{
              name: 'ramon_linha_da_vida',
              params: { contactId: lead.contact_id },
            }"
          >
            <span class="i-lucide-history size-3.5" />
            {{ $t('RAMON.LINHA_DA_VIDA.OPEN') }}
          </router-link>
        </nav>
        <CalculosDoCliente
          ref="calculosDoCliente"
          :key="lead.id"
          :lead-id="route.params.leadId"
          @reabrir="reabrirCalculo"
        />
        <LeadSimulador
          :key="`${lead.id}-${simuladorKey}`"
          :lead="lead"
          :inicial="restaurado"
          :ultima-simulacao="lead.custom_attributes?.ultima_simulacao || null"
          @calculou="aoCalcular"
        />
      </div>
    </template>

    <!-- Entrada "Cálculos" do menu: calculadora direto; busca a um clique -->
    <div v-else>
      <!-- Histórico: mesmo painel nos dois modos, some ao reabrir um cálculo -->
      <div
        v-if="historicoOpen"
        class="flex flex-col gap-2 mb-4"
        :class="CARTAO"
        data-testid="calculos-historico"
      >
        <input
          v-model="historicoQuery"
          data-testid="calculos-historico-busca"
          :class="CAMPO"
          :aria-label="$t('RAMON.CALCULOS.HIST_PLACEHOLDER')"
          :placeholder="$t('RAMON.CALCULOS.HIST_PLACEHOLDER')"
        />
        <p v-if="historicoLoading" class="mb-0 text-sm text-n-slate-10">
          {{ $t('RAMON.CALCULOS.SEARCHING') }}
        </p>
        <div v-else-if="historicoError" data-testid="calculos-historico-error">
          <AvisoFalha
            :frase="$t('RAMON.CALCULOS.HIST_ERROR')"
            @tentar="carregarHistorico"
          />
        </div>
        <ul
          v-else-if="historico.length"
          class="flex flex-col list-none reset-base ms-0"
        >
          <li
            v-for="item in historico"
            :key="item.id"
            class="flex items-center gap-2"
          >
            <button
              data-testid="calculos-historico-item"
              class="flex items-center flex-1 min-w-0 gap-3"
              :class="LINHA"
              @click="reabrirCalculo(item)"
            >
              <span class="flex flex-col flex-1 min-w-0">
                <span class="truncate text-n-slate-12">
                  {{ item.segurado_nome || $t('RAMON.CALCULOS.HIST_SEM_NOME') }}
                </span>
                <span class="text-xs truncate text-n-slate-10">
                  {{ metaDe(item) }}
                </span>
              </span>
              <span
                v-if="item.valor"
                class="font-mono text-sm shrink-0 text-n-slate-12"
                data-testid="calculos-historico-valor"
              >
                {{ valorCalculo(item.valor) }}
              </span>
            </button>
            <Button
              :data-testid="`calculos-historico-vincular-${item.id}`"
              link
              slate
              xs
              class="shrink-0"
              :label="$t('RAMON.CALCULOS.VINCULAR')"
              @click="vinculando = item"
            />
            <Button
              v-if="item.pode_apagar"
              :data-testid="`calculos-historico-apagar-${item.id}`"
              link
              ruby
              xs
              class="shrink-0 me-2"
              :label="$t('RAMON.CALCULOS.HIST_APAGAR')"
              @click="apagando = item"
            />
          </li>
        </ul>
        <p
          v-else
          class="mb-0 text-sm text-n-slate-10"
          data-testid="calculos-historico-vazio"
        >
          {{ $t('RAMON.CALCULOS.HIST_VAZIO') }}
        </p>
      </div>

      <template v-if="modo === 'calculadora'">
        <div
          v-if="rascunhoLoading"
          class="flex flex-col gap-4"
          data-testid="calculos-rascunho-skeleton"
        >
          <span class="w-1/3 h-8 !rounded-lg" :class="ESQUELETO" />
          <span class="h-40 !rounded-xl" :class="ESQUELETO" />
        </div>
        <AvisoFalha
          v-else-if="rascunhoError"
          data-testid="calculos-rascunho-error"
          :frase="$t('RAMON.CALCULOS.RASCUNHO_ERROR')"
          @tentar="abrirCalculadora"
        />
        <template v-else-if="rascunho">
          <!-- CL-19: rótulo visível acima do campo -->
          <label
            data-testid="calculos-segurado-rotulo"
            class="px-1 mb-3"
            :class="ROTULO"
          >
            {{ $t('RAMON.CALCULOS.NOME_ROTULO') }}
            <input
              v-model="seguradoNome"
              data-testid="calculos-segurado-nome"
              :class="CAMPO_GRANDE"
              :placeholder="$t('RAMON.CALCULOS.NOME_PLACEHOLDER')"
            />
          </label>
          <LeadSimulador
            :key="simuladorKey"
            :lead="rascunho"
            :inicial="restaurado"
            :segurado-nome="seguradoNome"
          />
        </template>
      </template>

      <div v-else class="w-full max-w-xl mx-auto">
        <input
          v-model="query"
          data-testid="pessoa-search"
          :class="CAMPO_GRANDE"
          :aria-label="$t('RAMON.CALCULOS.SEARCH_PLACEHOLDER')"
          :placeholder="$t('RAMON.CALCULOS.SEARCH_PLACEHOLDER')"
        />
        <p v-if="searching" class="mt-3 mb-0 text-sm text-n-slate-10">
          {{ $t('RAMON.CALCULOS.SEARCHING') }}
        </p>
        <AvisoFalha
          v-else-if="searchError"
          data-testid="pessoa-search-error"
          class="mt-3"
          :frase="$t('RAMON.CALCULOS.SEARCH_ERROR')"
          @tentar="retrySearch"
        />
        <ul
          v-else-if="results.length"
          class="flex flex-col mt-3 list-none reset-base ms-0 !p-1.5"
          :class="[CARTAO]"
        >
          <li v-for="c in results" :key="c.id">
            <button
              data-testid="pessoa-result"
              class="flex items-center justify-between gap-3"
              :class="LINHA"
              @click="openPessoa(c)"
            >
              <span class="truncate text-n-slate-12">
                {{ c.name }}
              </span>
              <span class="font-mono text-xs shrink-0 text-n-slate-10">
                {{ c.phone_number || c.email || '' }}
              </span>
            </button>
          </li>
        </ul>
        <p
          v-else-if="query.trim().length >= 2"
          class="mt-3 mb-0 text-sm text-n-slate-10"
        >
          {{ $t('RAMON.CALCULOS.SEARCH_EMPTY') }}
        </p>

        <!-- AdvBox: só sob demanda (1 chamada por clique) -->
        <template v-if="query.trim().length >= 2 && !searching">
          <Button
            v-if="!advboxSearching"
            data-testid="advbox-search"
            sm
            faded
            slate
            icon="i-lucide-search"
            class="mt-4"
            :label="$t('RAMON.CALCULOS.ADVBOX_SEARCH')"
            @click="searchAdvbox"
          />
          <p v-else class="mt-4 mb-0 text-sm text-n-slate-10">
            {{ $t('RAMON.CALCULOS.SEARCHING') }}
          </p>
          <div v-if="advboxError" class="mt-2" data-testid="advbox-error">
            <AvisoFalha
              :frase="$t('RAMON.CALCULOS.ADVBOX_ERROR')"
              @tentar="searchAdvbox"
            />
          </div>
          <template v-if="advboxSearched">
            <p class="mt-4 mb-0" :class="TITULO">
              {{ $t('RAMON.CALCULOS.ADVBOX_TITLE') }}
            </p>
            <ul
              v-if="advboxResults.length"
              class="flex flex-col mt-2 list-none reset-base ms-0 !p-1.5"
              :class="[CARTAO]"
            >
              <li v-for="c in advboxResults" :key="c.id">
                <button
                  data-testid="advbox-result"
                  :disabled="creating"
                  class="flex items-center justify-between gap-3"
                  :class="LINHA"
                  @click="openAdvboxCustomer(c)"
                >
                  <span class="truncate text-n-slate-12">
                    {{ c.name }}
                  </span>
                  <span class="font-mono text-xs shrink-0 text-n-slate-10">
                    {{ c.identification || c.cellphone || '' }}
                  </span>
                </button>
              </li>
            </ul>
            <p
              v-else
              class="mt-2 mb-0 text-sm text-n-slate-10"
              data-testid="advbox-empty"
            >
              {{ $t('RAMON.CALCULOS.ADVBOX_EMPTY') }}
            </p>
          </template>
        </template>
        <p
          v-if="createError"
          class="mt-2 mb-0 text-sm text-n-ruby-11"
          data-testid="create-error"
        >
          {{ $t('RAMON.CALCULOS.CREATE_ERROR') }}
        </p>

        <p
          v-if="loadingLeads"
          class="mt-4 mb-0 text-sm text-n-slate-10"
          data-testid="calculos-loading-leads"
        >
          {{ $t('RAMON.CALCULOS.LOADING_LEADS') }}
        </p>

        <div
          v-else-if="leadsError"
          class="mt-4"
          data-testid="calculos-leads-error"
        >
          <AvisoFalha
            :frase="$t('RAMON.CALCULOS.ERROR')"
            @tentar="openPessoa(selectedContact)"
          />
        </div>

        <template v-else-if="selectedContact">
          <ul
            v-if="contactLeads.length"
            class="flex flex-col mt-4 list-none reset-base ms-0 !p-1.5"
            :class="[CARTAO]"
            data-testid="calculos-lead-list"
          >
            <li v-for="l in contactLeads" :key="l.id">
              <button
                data-testid="calculos-lead-item"
                class="flex items-center justify-between gap-3"
                :class="LINHA"
                @click="openLead(l.id)"
              >
                <span class="truncate text-n-slate-12">
                  {{ l.thesis_name || l.name }}
                </span>
                <span class="font-mono text-xs shrink-0 text-n-slate-10">
                  {{ fmtDate(l.stage_entered_at) }}
                </span>
              </button>
            </li>
          </ul>
          <div
            v-else
            class="flex flex-col items-start gap-2 mt-4"
            data-testid="calculos-empty"
          >
            <p class="mb-0 text-sm text-n-slate-10">
              {{
                $t('RAMON.CALCULOS.EMPTY_NO_LEAD', {
                  name: selectedContact.name,
                })
              }}
            </p>
            <Button
              data-testid="create-case"
              :disabled="creating"
              sm
              icon="i-lucide-plus"
              :label="$t('RAMON.CALCULOS.CREATE_CASE')"
              @click="criarCasoParaContato"
            />
          </div>
        </template>
      </div>
    </div>

    <ConfirmModal
      v-if="reabrirPendente"
      :title="
        reabrirPendente.lead_sem_cnis
          ? $t('RAMON.CALCULOS.REABRIR_TITULO_SEM_CNIS', {
              data: diaMes(reabrirPendente.created_at),
            })
          : $t('RAMON.CALCULOS.REABRIR_TITULO', {
              data: diaMes(reabrirPendente.created_at),
            })
      "
      :confirm-label="
        reabrirPendente.lead_sem_cnis
          ? $t('RAMON.CALCULOS.REABRIR_USAR')
          : $t('RAMON.CALCULOS.REABRIR_SUBSTITUIR')
      "
      :alt-label="
        route.params.leadId ? '' : $t('RAMON.CALCULOS.REABRIR_RASCUNHO')
      "
      @confirm="executarReabrir(reabrirPendente, undefined, true)"
      @alt="executarReabrir(reabrirPendente, 'rascunho')"
      @cancel="reabrirPendente = null"
    />
    <ConfirmModal
      v-if="apagando"
      :title="
        $t('RAMON.CALCULOS.APAGAR_TITULO', {
          nome: apagando.segurado_nome || $t('RAMON.CALCULOS.HIST_SEM_NOME'),
        })
      "
      :message="$t('RAMON.CALCULOS.APAGAR_MENSAGEM')"
      :confirm-label="$t('RAMON.CALCULOS.HIST_APAGAR')"
      @confirm="apagarCalculo(apagando)"
      @cancel="apagando = null"
    />
    <VincularCalculo
      v-if="vinculando"
      :calculo="vinculando"
      @cancel="vinculando = null"
      @vinculado="aoVincular"
    />
  </PaginaIntranet>
</template>
