<script setup>
// Planner do Marketing (substitui Conteúdo + Calendário): mês/semana/lista com buracos a preencher, faixas da
// fila e do prazo para aprovar, "Sem data" arrastável, datas comemorativas, "+ Peça" (ideia), subir plano e gaveta da peça/horário. Deep links: ?peca=<id> e ?slot=<id>&dia=AAAA-MM-DD.
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonPlannerAPI from 'dashboard/api/ramonPlanner';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import VisaoMes from '../components/planner/VisaoMes.vue';
import VisaoSemana from '../components/planner/VisaoSemana.vue';
import VisaoLista from '../components/planner/VisaoLista.vue';
import VisaoGrid from '../components/planner/VisaoGrid.vue';
import VisaoQuadro from '../components/planner/VisaoQuadro.vue';
import EventoJanela from '../components/planner/EventoJanela.vue';
import IdeiaJanela from '../components/planner/IdeiaJanela.vue';
import SubirPlano from '../components/planner/SubirPlano.vue';
import FaixaFila from '../components/planner/FaixaFila.vue';
import FaixaPrazo from '../components/planner/FaixaPrazo.vue';
import PainelLateral from '../components/planner/PainelLateral.vue';
import GavetaPeca from '../components/planner/GavetaPeca.vue';
import { useConteudoIndice } from '../components/planner/useConteudoIndice';
import {
  AVISO,
  CHIP,
  ITEM_MENU,
  SEGMENTADO,
  TOM,
  segmento,
} from '../helpers/ui';
import { mensagemErro } from '../helpers/erro';
import { rotuloFormato } from '../helpers/calendario';
import {
  TOM_FORMATO,
  VISOES,
  deslocar,
  periodoDaVisao,
  visaoInicial,
} from '../helpers/planner';
import { diaCurto, hojeBr } from '../helpers/dataLocal';

// `hojeFixo` só para a story/prints congelarem o dia.
const props = defineProps({ hojeFixo: { type: String, default: '' } });
defineOptions({ name: 'RamonPlanner' });

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const TZ = 'America/Sao_Paulo';
const hoje = props.hojeFixo || hojeBr();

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
const subirPlano = ref(null);
const quadro = ref(null);
const noQuadro = computed(() => visao.value === 'quadro');
// Quadro e Grid têm período próprio: sem navegação de mês, filtro nem faixa da fila.
const semNavegacao = computed(() => ['quadro', 'grid'].includes(visao.value));
// Token do IG e status das peças (índice do Conteúdo): o Quadro avisa a cada recarga; nas outras visões
// busca uma vez ao abrir a primeira peça (e de novo quando algo muda na gaveta).
const conteudo = useConteudoIndice(alvo);
watch(alvo, a => {
  if (a?.tipo === 'peca' && !noQuadro.value && !conteudo.tentou.value) {
    conteudo.carregar();
  }
});

// Feed real do Instagram para o Grid: busca ao entrar no Grid (o servidor guarda 15 min); deu certo uma vez,
// não busca de novo; com erro, tenta outra vez na próxima entrada.
const instagram = ref(null);
let buscandoInstagram = false;
const carregarInstagram = async () => {
  if (buscandoInstagram || (instagram.value && !instagram.value.erro)) return;
  buscandoInstagram = true;
  try {
    const { data } = await RamonPlannerAPI.instagram();
    instagram.value = data;
  } catch (e) {
    instagram.value = {
      conectado: true,
      erro: mensagemErro(e, t('RAMON.PLANNER.LOAD_ERROR')),
      posts: [],
    };
  } finally {
    buscandoInstagram = false;
  }
};
watch(visao, v => v === 'grid' && carregarInstagram(), { immediate: true });

const periodo = computed(() => periodoDaVisao(visao.value, ancora.value));
const titulo = computed(() => {
  if (visao.value === 'semana') {
    return `${diaCurto(periodo.value.de)} – ${diaCurto(periodo.value.ate)}`;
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
  else if (conteudo.tentou.value) conteudo.carregar();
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
  useAlert(t('RAMON.PLANNER.IDEIA_ENVIADA'));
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
  <PaginaIntranet :titulo="t('RAMON.PLANNER.TITLE')" largura="cheia">
    <template v-if="dados?.pode_editar" #acoes>
      <Button
        data-testid="peca-nova"
        sm
        class="max-sm:!h-11"
        :label="t('RAMON.PLANNER.PECA_NOVA')"
        @click="ideiaAberta = true"
      />
    </template>
    <!-- 7.1: "+ Peça" é a ação; "Subir plano" vai para o "⋯" (o seletor fica fora do menu) -->
    <template v-if="dados?.pode_editar" #menu>
      <button
        type="button"
        role="menuitem"
        data-testid="subir-plano-botao"
        :class="ITEM_MENU"
        @click="subirPlano?.abrir()"
      >
        <span class="i-lucide-upload size-4 shrink-0 text-n-slate-11" />
        {{ t('RAMON.PLANNER.PLANO.SUBIR') }}
      </button>
    </template>
    <SubirPlano
      v-if="dados?.pode_editar"
      ref="subirPlano"
      sem-botao
      @changed="carregar"
    />

    <p v-if="hasError" :class="[AVISO, TOM.ruby]" class="self-start">
      {{ t('RAMON.PLANNER.LOAD_ERROR') }}
    </p>

    <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div
        role="group"
        :aria-label="t('RAMON.PLANNER.VISAO_ROTULO')"
        class="max-sm:w-full"
        :class="SEGMENTADO"
      >
        <button
          v-for="v in VISOES"
          :key="v"
          type="button"
          :data-testid="`aba-${v}`"
          :aria-pressed="v === visao ? 'true' : 'false'"
          class="max-sm:flex-1 max-sm:justify-center"
          :class="segmento(v === visao)"
          @click="trocarVisao(v)"
        >
          {{ t(`RAMON.PLANNER.VISAO.${v.toUpperCase()}`) }}
        </button>
      </div>
      <div
        v-if="!semNavegacao"
        class="flex w-full items-center justify-between gap-2 sm:ms-auto sm:w-auto sm:justify-start"
      >
        <Button
          v-tooltip.top="
            t(`RAMON.PLANNER.${visao === 'semana' ? 'SEMANA' : 'MES'}_ANTERIOR`)
          "
          data-testid="mes-anterior"
          ghost
          slate
          sm
          class="max-sm:!size-11"
          icon="i-lucide-chevron-left"
          :aria-label="
            t(`RAMON.PLANNER.${visao === 'semana' ? 'SEMANA' : 'MES'}_ANTERIOR`)
          "
          @click="mudar(-1)"
        />
        <h2 class="min-w-40 text-center text-base font-medium text-n-slate-12">
          {{ titulo }}
        </h2>
        <Button
          v-tooltip.top="
            t(
              `RAMON.PLANNER.${visao === 'semana' ? 'SEMANA_PROXIMA' : 'MES_PROXIMO'}`
            )
          "
          data-testid="mes-proximo"
          ghost
          slate
          sm
          class="max-sm:!size-11"
          icon="i-lucide-chevron-right"
          :aria-label="
            t(
              `RAMON.PLANNER.${visao === 'semana' ? 'SEMANA_PROXIMA' : 'MES_PROXIMO'}`
            )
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
    <FaixaPrazo
      v-if="!semNavegacao && dados"
      :dias="dados.dias"
      @abrir="alvo = $event"
    />

    <VisaoQuadro
      v-if="noQuadro"
      ref="quadro"
      :pode-editar="!!dados?.pode_editar"
      @abrir="alvo = $event"
      @carregado="conteudo.receber"
    />
    <VisaoGrid
      v-else-if="visao === 'grid' && dados"
      :dias="dados.dias"
      :hoje="hoje"
      :instagram="instagram"
      @abrir="alvo = $event"
    />
    <div
      v-else-if="dados"
      class="grid items-start gap-4 xl:grid-cols-[1fr_260px]"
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
      :token-ig="conteudo.tokenIg.value"
      :status="conteudo.statusDoAlvo.value"
      @changed="mudou"
      @close="alvo = null"
      @trocar="alvo = { tipo: 'peca', id: $event }"
    />
  </PaginaIntranet>
</template>
