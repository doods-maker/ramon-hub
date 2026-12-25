<script setup>
// Hoje: uma tela só para trabalhar o dia (modelo v5, aprovado em 25/12/2026). Os quatro blocos dizem quanto há de cada tipo
// e filtram; "Agora" é um lead por vez; ao lado, a agenda e o que espera a decisão da pessoa. Os números do funil moram em
// Resultados → Funil em números. Quem vê o quê: painel comercial = gestor e quem vende (HJ-09); jurídico = decisões e a
// agenda do ADVBOX; recepção = atendimentos e a agenda.
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAdmin } from 'dashboard/composables/useAdmin';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import wootConstants from 'dashboard/constants/globals';
import LeadsAPI from 'dashboard/api/leads';
import Button from 'dashboard/components-next/button/Button.vue';
import AtendimentosHoje from '../components/equipe/AtendimentosHoje.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import EsqueletoLinhas from '../components/EsqueletoLinhas.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import MeuDiaAdvbox from '../components/command/MeuDiaAdvbox.vue';
import AgendaHoje from '../components/hoje/AgendaHoje.vue';
import AgoraCard from '../components/hoje/AgoraCard.vue';
import BlocosDoDia from '../components/hoje/BlocosDoDia.vue';
import DecisaoHoje from '../components/hoje/DecisaoHoje.vue';
import DepoisLista from '../components/hoje/DepoisLista.vue';
import ConversationDock from '../components/kanban/ConversationDock.vue';
import { useAbrirNoFunil } from '../composables/useAbrirNoFunil';
import { useDockNaTela } from '../composables/useDockNaTela';
import { useFilaDoDia } from '../composables/useFilaDoDia';
import { useMeuDiaAdvbox } from '../composables/useMeuDiaAdvbox';
import { useRecarregarAoVoltar } from '../composables/useRecarregarAoVoltar';
import { provideRelogio } from '../composables/useRelogio';
import { dataPorExtenso } from '../helpers/dataLocal';
import {
  CARTAO,
  ESQUELETO,
  ITEM_MENU,
  TEXTO_NOME,
  TEXTO_UI,
  TOQUE_CELULAR,
} from '../helpers/ui';

const { t } = useI18n();
const store = useStore();
const getters = useStoreGetters();
const router = useRouter();
const route = useRoute();
const { accountScopedRoute } = useAccount();
const { isAdmin } = useAdmin();
const agora = provideRelogio();

// ---- Quem é ----------------------------------------------------------------
const meusTimes = computed(() =>
  (getters['teams/getMyTeams']?.value || []).map(time => time.name)
);
// Mesmos nomes do backend: Chegada::RECEPCAO e Ramon::Papeis::JURIDICO.
const ehRecepcao = computed(() => meusTimes.value.includes('recepção'));
const ehJuridico = computed(() => meusTimes.value.includes('advogados'));
// Sem saber o time (não chegou ou falhou), o agente fica no mais restrito.
const timesProntos = ref(false);
const timesErro = ref(false);
const comercial = computed(
  () =>
    isAdmin.value ||
    (timesProntos.value && !(ehJuridico.value || ehRecepcao.value))
);
const decide = computed(() => comercial.value || ehJuridico.value);

// ---- Cabeçalho -------------------------------------------------------------
const saudacao = computed(() => {
  const h = new Date(agora.value).getHours();
  if (h < 12) return 'RAMON.COMMAND.GREETING_MORNING';
  return h < 18
    ? 'RAMON.COMMAND.GREETING_AFTERNOON'
    : 'RAMON.COMMAND.GREETING_EVENING';
});
const primeiroNome = computed(
  () => (getters.getCurrentUser.value?.name || '').split(' ')[0]
);
const painel = computed(() => getters['ramonDashboard/getData'].value);
const painelFalhou = computed(
  () => getters['ramonDashboard/getUIFlags'].value.hasError
);
const agenda = computed(() => painel.value?.agenda_today || null);
const meta = computed(() => painel.value?.goal || null);
const metaPct = computed(() =>
  meta.value?.target
    ? Math.min(100, Math.round((meta.value.done / meta.value.target) * 100))
    : 0
);

// ---- Fila e decisões ---------------------------------------------------------
const dia = useFilaDoDia();
const {
  itens,
  carregando,
  erro,
  agindo,
  fila,
  grupo,
  atual,
  depois: proximos,
} = dia;
const advbox = useMeuDiaAdvbox();
const { dados: advboxDados, carregando: advboxCarregando } = advbox;
const { fora: advboxFora } = advbox;

const contratos = ref(null); // null = ainda não chegou
const contratosErro = ref(false);
const buscarContratos = async () => {
  try {
    const { data } = await LeadsAPI.get({ fila: 'para_validar' });
    // o devolvido espera o Closer, não quem valida
    contratos.value = (data.payload || []).filter(
      c => c.apto_situacao === 'aguardando'
    );
    contratosErro.value = false;
  } catch (e) {
    contratosErro.value = true;
  }
};
const sugestoesProntas = ref(false);
const buscarSugestoes = async () => {
  await store.dispatch('copilotSuggestions/fetch');
  sugestoesProntas.value = true;
};
const sugestoes = computed(() =>
  comercial.value
    ? getters['copilotSuggestions/getSuggestions'].value.length
    : 0
);
const pecas = computed(() => advboxDados.value.esteira || []);
const falhas = computed(() =>
  [
    contratosErro.value && 'contratos',
    advboxFora.value && 'pecas',
    comercial.value &&
      getters['copilotSuggestions/getUIFlags'].value.hasError &&
      'sugestoes',
  ].filter(Boolean)
);
const tentarDeNovo = nome =>
  ({
    contratos: buscarContratos,
    pecas: advbox.buscar,
    sugestoes: buscarSugestoes,
  })[nome]();

// cada leitura gasta cota do ADVBOX: só quem tem tarefa lá
const usaAdvbox = computed(() => ehJuridico.value || isAdmin.value);
const carregandoDecisao = computed(
  () =>
    (!contratos.value && !contratosErro.value) ||
    (usaAdvbox.value && advboxCarregando.value) ||
    (comercial.value && !sugestoesProntas.value)
);
const propsDecisao = computed(() => ({
  contratos: contratos.value || [],
  pecas: pecas.value,
  sugestoes: sugestoes.value,
  falhas: falhas.value,
  carregando: carregandoDecisao.value,
}));
const propsAgenda = computed(() => ({
  itens: agenda.value,
  falhou: painelFalhou.value,
  agora: agora.value,
}));

const carregandoFila = computed(() => carregando.value && !itens.value.length);
const totais = computed(() => ({
  ...(!itens.value.length && (carregando.value || erro.value)
    ? {}
    : {
        responder: dia.contar('responder'),
        retomar: dia.contar('retomar'),
        reuniao: dia.contar('reuniao'),
      }),
  ...(carregandoDecisao.value
    ? {}
    : {
        decisao:
          (contratos.value?.length || 0) + pecas.value.length + sugestoes.value,
      }),
}));

// I-WD2: a Visão geral da IA chega com ?sugestoes=todas|<tipo>.
const focoSugestoes = String(route?.query?.sugestoes || '');
if (focoSugestoes) grupo.value = 'decisao';
const soDecisao = computed(() => grupo.value === 'decisao');

// ---- Carga -------------------------------------------------------------------
const buscarPainel = () => store.dispatch('ramonDashboard/fetch');
// O que depende do time espera ele chegar (HJ-09); o gestor não espera.
const carregarDoPapel = () => {
  if (decide.value) buscarContratos();
  if (!comercial.value) return;
  dia.buscar();
  buscarSugestoes();
};
const recarregar = useRecarregarAoVoltar(() => {
  buscarPainel();
  carregarDoPapel();
});
const abrirTela = () => {
  carregarDoPapel();
  if (usaAdvbox.value) advbox.buscar();
};
const carregarTimes = async () => {
  timesErro.value = false;
  try {
    await store.dispatch('teams/get');
    timesProntos.value = true;
  } catch (e) {
    timesErro.value = true;
  }
};
const iniciar = async () => {
  const times = carregarTimes();
  if (isAdmin.value) abrirTela();
  await times;
  if (!isAdmin.value) abrirTela();
};
onMounted(() => {
  buscarPainel();
  iniciar();
});

// ---- Ações -------------------------------------------------------------------
const { abrirLead, abrirNaCaixa } = useAbrirNoFunil();
// A conversa abre ao lado, sem sair do Hoje; no celular, em Conversas.
const { conversaAberta, abrirConversa, fecharConversa } = useDockNaTela();
const abrir = () => {
  const {
    conversation_id: conversa,
    contact_id: contactId,
    lead_id: lead,
  } = atual.value;
  if (conversa && window.innerWidth < wootConstants.SMALL_SCREEN_BREAKPOINT)
    abrirNaCaixa(conversa);
  else if (conversa) abrirConversa(conversa);
  else if (contactId)
    router.push(accountScopedRoute('ramon_linha_da_vida', { contactId }));
  else abrirLead(lead);
};
// Mudou o lead da vez (ação, filtro, recarga ou Desfazer), a conversa do anterior fecha: o Feito não pode cair em outro.
watch(
  () => atual.value?.lead_id,
  () => conversaAberta.value && fecharConversa()
);

const FILAS = { minha: 'time', time: 'minha' };
const cartao = ref(null);
// Com a conversa aberta ao lado ou o menu do lembrete aberto, nenhuma tecla age: o foco está em outro lugar.
const tecla = acao => ({
  action: () => {
    if (atual.value && !conversaAberta.value && !cartao.value?.menuAberto)
      acao();
  },
});
useKeyboardEvents({
  KeyA: tecla(abrir),
  KeyF: tecla(dia.feito),
  KeyL: tecla(() => cartao.value?.alternarLembrete()),
  KeyP: tecla(dia.proxima),
});
</script>

<template>
  <PaginaIntranet
    :titulo="t(saudacao, { name: primeiroNome })"
    :subtitulo="dataPorExtenso()"
    largura="cheia"
  >
    <template v-if="comercial && meta" #acoes>
      <div data-testid="meta-do-dia" class="flex items-center gap-3">
        <span
          class="ramon-anel grid size-14 shrink-0 place-items-center rounded-full font-semibold tabular-nums text-n-slate-12"
          :class="TEXTO_NOME"
          :style="{ '--v': `${metaPct}%` }"
          aria-hidden="true"
        >
          {{ meta.done }}
        </span>
        <span class="max-w-[136px] text-n-slate-11" :class="TEXTO_UI">
          <span class="sr-only">{{ meta.done }}</span>
          {{ t('RAMON.HOJE.META', { target: meta.target }, meta.target) }}
        </span>
      </div>
    </template>
    <template v-if="comercial || ehRecepcao" #menu>
      <button
        v-if="comercial && fila"
        type="button"
        role="menuitem"
        data-testid="trocar-fila"
        :class="[ITEM_MENU, TOQUE_CELULAR]"
        @click="dia.trocarFila(FILAS[fila])"
      >
        <span class="i-lucide-users size-4 shrink-0 text-n-slate-11" />
        {{ t(`RAMON.HOJE.VER_FILA.${FILAS[fila].toUpperCase()}`) }}
      </button>
      <button
        v-if="isAdmin"
        type="button"
        role="menuitem"
        data-testid="abrir-placar"
        :class="[ITEM_MENU, TOQUE_CELULAR]"
        @click="router.push(accountScopedRoute('ramon_tv'))"
      >
        <span class="i-lucide-tv size-4 shrink-0 text-n-slate-11" />
        {{ t('RAMON.COMMAND.PLACAR') }}
      </button>
      <button
        type="button"
        role="menuitem"
        data-testid="recarregar"
        :class="[ITEM_MENU, TOQUE_CELULAR]"
        @click="recarregar"
      >
        <span class="i-lucide-refresh-cw size-4 shrink-0 text-n-slate-11" />
        {{ t('RAMON.COMMAND.RELOAD') }}
      </button>
    </template>

    <AvisoFalha
      v-if="timesErro && !isAdmin"
      data-testid="times-erro"
      :frase="t('RAMON.COMMAND.TIMES_ERRO')"
      @tentar="iniciar"
    />
    <AtendimentosHoje v-if="ehRecepcao" />

    <BlocosDoDia v-if="comercial" v-model="grupo" :totais="totais" />

    <div
      v-if="comercial"
      class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]"
    >
      <div
        data-testid="hoje-coluna"
        class="flex min-w-0 flex-col gap-5"
        :class="{ 'opacity-50': carregando && itens.length }"
      >
        <AvisoFalha
          v-if="erro && !soDecisao"
          data-testid="hoje-erro"
          :frase="t('RAMON.HOJE.ERRO_CARGA')"
          @tentar="dia.buscar"
        />
        <DecisaoHoje
          v-if="soDecisao"
          v-bind="propsDecisao"
          :foco="focoSugestoes"
          @abrir="abrirLead"
          @tentar="tentarDeNovo"
        />
        <div
          v-else-if="carregandoFila"
          data-testid="hoje-carregando"
          aria-busy="true"
          :class="CARTAO"
          class="flex flex-col gap-4 !p-5"
        >
          <span :class="ESQUELETO" class="h-4 w-56" />
          <span class="flex items-center gap-4">
            <span :class="ESQUELETO" class="size-14 !rounded-full" />
            <span :class="ESQUELETO" class="h-7 w-48" />
          </span>
          <span :class="ESQUELETO" class="h-10 w-3/4" />
          <EsqueletoLinhas class="-mx-2" />
        </div>
        <template v-else-if="atual">
          <AgoraCard
            ref="cartao"
            :key="atual.lead_id"
            :item="atual"
            :tem-proxima="proximos.length > 0"
            :agindo="agindo"
            :agora="agora"
            @abrir="abrir"
            @feito="dia.feito"
            @lembrar="dia.lembrar"
            @proxima="dia.proxima"
            @remarcar="abrirLead(atual.lead_id)"
          />
          <DepoisLista
            v-if="proximos.length"
            :itens="proximos"
            :agora="agora"
            @escolher="dia.paraFrente"
          />
        </template>
        <div v-else-if="!erro" data-testid="hoje-vazio" :class="CARTAO">
          <EstadoVazio
            icone="i-lucide-check-check"
            :titulo="t('RAMON.HOJE.VAZIO')"
            :texto="t(`RAMON.HOJE.VAZIO_TEXTO.${grupo ? 'GRUPO' : 'TUDO'}`)"
            largo
          >
            <Button
              v-if="grupo && itens.length"
              data-testid="ver-tudo"
              class="mt-4"
              :class="TOQUE_CELULAR"
              sm
              faded
              slate
              :label="t('RAMON.HOJE.VER_TUDO')"
              @click="grupo = null"
            />
            <Button
              v-else
              data-testid="abrir-funil"
              class="mt-4"
              :class="TOQUE_CELULAR"
              sm
              :label="t('RAMON.HOJE.ABRIR_FUNIL')"
              @click="router.push(accountScopedRoute('ramon_funil'))"
            />
          </EstadoVazio>
        </div>
      </div>
      <div class="flex min-w-0 flex-col gap-5">
        <AgendaHoje
          v-bind="propsAgenda"
          @tentar="buscarPainel"
          @abrir="abrirLead"
          @ver-semana="router.push(accountScopedRoute('ramon_agenda'))"
        />
        <DecisaoHoje
          v-if="!soDecisao"
          v-bind="propsDecisao"
          @abrir="abrirLead"
          @tentar="tentarDeNovo"
        />
      </div>
    </div>

    <template v-else>
      <DecisaoHoje
        v-if="ehJuridico"
        v-bind="propsDecisao"
        @abrir="abrirLead"
        @tentar="tentarDeNovo"
      />
      <AgendaHoje
        v-if="ehRecepcao"
        v-bind="propsAgenda"
        @tentar="buscarPainel"
        @abrir="abrirLead"
        @ver-semana="router.push(accountScopedRoute('ramon_agenda'))"
      />
    </template>
    <MeuDiaAdvbox
      v-if="ehJuridico"
      :dados="advboxDados"
      :carregando="advboxCarregando"
      :fora="advboxFora"
      @tentar="advbox.buscar"
    />
    <ConversationDock :com-ficha="false" />
  </PaginaIntranet>
</template>
