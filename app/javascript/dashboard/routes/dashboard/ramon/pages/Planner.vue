<script setup>
// Planner do Marketing (substitui Conteúdo + Calendário): mês/semana/lista com buracos a preencher, faixa da
// fila, "Sem data" arrastável, datas comemorativas, "+ Peça" (ideia), subir plano e gaveta da peça/horário. Deep links: ?peca=<id> e ?slot=<id>&dia=AAAA-MM-DD.
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonPlannerAPI from 'dashboard/api/ramonPlanner';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import VisaoMes from '../components/planner/VisaoMes.vue';
import VisaoSemana from '../components/planner/VisaoSemana.vue';
import VisaoLista from '../components/planner/VisaoLista.vue';
import VisaoGrid from '../components/planner/VisaoGrid.vue';
import VisaoQuadro from '../components/planner/VisaoQuadro.vue';
import EventoJanela from '../components/planner/EventoJanela.vue';
import IdeiaJanela from '../components/planner/IdeiaJanela.vue';
import SubirPlano from '../components/planner/SubirPlano.vue';
import FaixaFila from '../components/planner/FaixaFila.vue';
import PainelLateral from '../components/planner/PainelLateral.vue';
import GavetaPeca from '../components/planner/GavetaPeca.vue';
import { ABA, ABA_ATIVA, ABA_INATIVA, AVISO, CHIP, TOM } from '../helpers/ui';
import { mensagemErro } from '../helpers/erro';
import { rotuloFormato } from '../helpers/calendario';
import {
  TOM_FORMATO,
  VISOES,
  ddmm,
  deslocar,
  periodoDaVisao,
  visaoInicial,
} from '../helpers/planner';

// `hojeFixo` só para a story/prints congelarem o dia.
const props = defineProps({ hojeFixo: { type: String, default: '' } });
defineOptions({ name: 'RamonPlanner' });

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const TZ = 'America/Sao_Paulo';
const hoje =
  props.hojeFixo || new Date().toLocaleDateString('en-CA', { timeZone: TZ });

const visaoDaUrl = visaoInicial(route.query.visao, window.innerWidth);
const visao = ref(VISOES.includes(visaoDaUrl) ? visaoDaUrl : 'mes');
const ancora = ref(
  /^\d{4}-\d{2}-\d{2}$/.test(route.query.dia) ? route.query.dia : hoje
);
const dados = ref(null);
const dadosChave = ref('');
const hasError = ref(false);
const filtro = ref('');
const alvo = ref(null);
const eventoAberto = ref(null); // { data, evento | null }
const ideiaAberta = ref(false);
const quadro = ref(null);
const noQuadro = computed(() => visao.value === 'quadro');
// Quadro e Grid têm período próprio: sem navegação de mês, filtro nem faixa da fila.
const semNavegacao = computed(() => ['quadro', 'grid'].includes(visao.value));
// Token do IG e status das peças (índice do Conteúdo): o Quadro avisa a cada recarga; nas outras visões
// busca uma vez ao abrir a primeira peça (e de novo quando algo muda na gaveta).
// Falha fechado: sem saber (busca pendente ou falha), assume sem token.
const conteudo = ref({ tentou: false, tokenIg: false, status: {} });
const aoCarregarQuadro = e => {
  conteudo.value = { tentou: true, ...e };
};
const carregarConteudo = async () => {
  conteudo.value.tentou = true; // falha não repete a cada peça aberta; só no próximo `changed`
  try {
    const { data } = await RamonConteudoAPI.get();
    aoCarregarQuadro({
      tokenIg: data.token_ig !== false,
      status: Object.fromEntries(data.payload.map(p => [p.id, p.status])),
    });
  } catch {
    // sem o índice: segue sem token e sem status (o painel carrega o status por conta própria)
  }
};
const statusDoAlvo = computed(() =>
  alvo.value?.tipo === 'peca' ? conteudo.value.status[alvo.value.id] || '' : ''
);
watch(alvo, a => {
  if (a?.tipo === 'peca' && !noQuadro.value && !conteudo.value.tentou) {
    carregarConteudo();
  }
});

const periodo = computed(() => periodoDaVisao(visao.value, ancora.value));
const titulo = computed(() => {
  if (visao.value === 'semana') {
    return `${ddmm(periodo.value.de)} – ${ddmm(periodo.value.ate)}`;
  }
  const [a, m] = ancora.value.split('-').map(Number);
  const mes = new Date(Date.UTC(a, m - 1, 15, 12)).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: TZ,
  });
  return mes.charAt(0).toUpperCase() + mes.slice(1);
});

// Trocar de período rápido: a resposta de um período que já não está na tela é descartada.
const carregar = async () => {
  const { de, ate } = periodo.value;
  const chave = `${de}|${ate}`;
  const atual = () => `${periodo.value.de}|${periodo.value.ate}` === chave;
  hasError.value = false;
  try {
    const { data } = await RamonPlannerAPI.periodo(de, ate);
    if (!atual()) return;
    dados.value = data;
    dadosChave.value = chave;
  } catch {
    if (!atual()) return;
    hasError.value = true;
    // Recarga do mesmo período mantém a tela; outro período não fica sob o título novo.
    if (dadosChave.value !== chave) dados.value = null;
  }
};
const mudar = delta => {
  ancora.value = deslocar(visao.value, ancora.value, delta);
  alvo.value = null;
  carregar();
};
const trocarVisao = v => {
  visao.value = v;
  router.replace({ query: { ...route.query, visao: v } });
  carregar();
};
// Mudou algo na gaveta: recarrega o planner e, se estiver na tela, o Quadro.
const mudou = () => {
  carregar();
  if (quadro.value) quadro.value.carregar();
  else if (conteudo.value.tentou) carregarConteudo();
};

const vinculando = ref(false);
const vincular = async ({ pecaId, slotId }) => {
  if (vinculando.value) return;
  vinculando.value = true;
  try {
    await RamonPlannerAPI.vincular(pecaId, slotId);
    carregar();
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.PLANNER.VINCULAR_ERRO')));
  } finally {
    vinculando.value = false;
  }
};

// Evento (data comemorativa): grava, fecha a janela e recarrega; erro mantém a janela aberta.
const gravarEvento = async acao => {
  try {
    await acao();
    eventoAberto.value = null;
    carregar();
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.PLANNER.GRAVAR_ERRO')));
  }
};
const salvarEvento = dadosEvento => {
  const { evento } = eventoAberto.value;
  return gravarEvento(() =>
    evento
      ? RamonPlannerAPI.atualizarEvento(evento.id, dadosEvento)
      : RamonPlannerAPI.criarEvento(dadosEvento)
  );
};
const apagarEvento = id => gravarEvento(() => RamonPlannerAPI.apagarEvento(id));
const ideiaCriada = () => {
  ideiaAberta.value = false;
  carregar();
};

onMounted(() => {
  const { peca, slot } = route.query;
  if (peca) alvo.value = { tipo: 'peca', id: Number(peca) };
  else if (slot) alvo.value = { tipo: 'slot', id: Number(slot) };
  carregar();
});
</script>

<template>
  <div
    class="flex h-full w-full flex-col gap-4 overflow-y-auto bg-n-background p-4 sm:p-8"
  >
    <RamonPageHeader class="!mb-0" :title="t('RAMON.PLANNER.TITLE')">
      <template v-if="dados?.pode_editar" #actions>
        <SubirPlano @changed="carregar" />
        <Button
          data-testid="peca-nova"
          sm
          class="max-sm:!h-11"
          :label="t('RAMON.PLANNER.PECA_NOVA')"
          @click="ideiaAberta = true"
        />
      </template>
    </RamonPageHeader>
    <p v-if="hasError" :class="[AVISO, TOM.ruby]" class="self-start">
      {{ t('RAMON.PLANNER.LOAD_ERROR') }}
    </p>

    <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
      <nav class="flex w-full sm:w-auto">
        <button
          v-for="v in VISOES"
          :key="v"
          type="button"
          :data-testid="`aba-${v}`"
          :class="[ABA, v === visao ? ABA_ATIVA : ABA_INATIVA]"
          class="max-sm:flex-1 max-sm:justify-center max-sm:!py-3"
          @click="trocarVisao(v)"
        >
          {{ t(`RAMON.PLANNER.VISAO.${v.toUpperCase()}`) }}
        </button>
      </nav>
      <div
        v-if="!semNavegacao"
        class="flex w-full items-center justify-between gap-2 sm:ms-auto sm:w-auto sm:justify-start"
      >
        <Button
          data-testid="mes-anterior"
          ghost
          slate
          sm
          class="max-sm:!size-11"
          icon="i-lucide-chevron-left"
          :title="
            t(`RAMON.PLANNER.${visao === 'semana' ? 'SEMANA' : 'MES'}_ANTERIOR`)
          "
          @click="mudar(-1)"
        />
        <h2 class="min-w-40 text-center text-base font-medium text-n-slate-12">
          {{ titulo }}
        </h2>
        <Button
          data-testid="mes-proximo"
          ghost
          slate
          sm
          class="max-sm:!size-11"
          icon="i-lucide-chevron-right"
          :title="
            t(`RAMON.PLANNER.${visao === 'semana' ? 'SEMANA' : 'MES'}_PROXIMO`)
          "
          @click="mudar(1)"
        />
      </div>
    </div>

    <div
      v-if="!semNavegacao"
      class="flex flex-wrap gap-1.5"
      role="group"
      :aria-label="t('RAMON.PLANNER.FILTRO')"
    >
      <button
        v-for="f in dados?.formatos || []"
        :key="f"
        type="button"
        data-testid="filtro-formato"
        :aria-pressed="filtro === f"
        :class="[
          CHIP,
          TOM_FORMATO[f]?.cheio,
          filtro && filtro !== f && 'opacity-40',
        ]"
        @click="filtro = filtro === f ? '' : f"
      >
        {{ rotuloFormato(t, f) }}
      </button>
    </div>

    <FaixaFila v-if="!semNavegacao" :fila="dados?.fila" />

    <VisaoQuadro
      v-if="noQuadro"
      ref="quadro"
      :pode-editar="!!dados?.pode_editar"
      @abrir="alvo = $event"
      @carregado="aoCarregarQuadro"
    />
    <VisaoGrid
      v-else-if="visao === 'grid' && dados"
      :dias="dados.dias"
      @abrir="alvo = $event"
    />
    <div
      v-else-if="dados"
      class="grid items-start gap-4 lg:grid-cols-[1fr_260px]"
    >
      <VisaoMes
        v-if="visao === 'mes'"
        :dias="dados.dias"
        :mes-atual="ancora.slice(0, 7)"
        :hoje="hoje"
        :pode-editar="!!dados.pode_editar"
        :filtro="filtro"
        @abrir="alvo = $event"
        @vincular="vincular"
        @evento="eventoAberto = $event"
      />
      <VisaoSemana
        v-else-if="visao === 'semana'"
        :dias="dados.dias"
        :pode-editar="!!dados.pode_editar"
        :filtro="filtro"
        @abrir="alvo = $event"
        @vincular="vincular"
        @evento="eventoAberto = $event"
      />
      <VisaoLista
        v-else
        :dias="dados.dias"
        :pode-editar="!!dados.pode_editar"
        :filtro="filtro"
        @abrir="alvo = $event"
        @evento="eventoAberto = $event"
      />
      <PainelLateral
        :sem-data="dados.sem_data"
        :ideias="dados.ideias"
        :pode-editar="!!dados.pode_editar"
        @abrir="alvo = $event"
      />
    </div>

    <EventoJanela
      v-if="eventoAberto"
      :evento="eventoAberto.evento"
      :data="eventoAberto.data"
      @salvar="salvarEvento"
      @apagar="apagarEvento"
      @close="eventoAberto = null"
    />
    <IdeiaJanela
      v-if="ideiaAberta"
      @changed="ideiaCriada"
      @close="ideiaAberta = false"
    />
    <GavetaPeca
      v-if="alvo && dados"
      :alvo="alvo"
      :dados="dados"
      :formatos="dados.formatos"
      :pode-editar="!!dados.pode_editar"
      :token-ig="conteudo.tokenIg"
      :status="statusDoAlvo"
      @changed="mudou"
      @close="alvo = null"
    />
  </div>
</template>
