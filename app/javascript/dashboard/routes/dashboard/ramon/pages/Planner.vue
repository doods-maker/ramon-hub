<script setup>
// Planner do Marketing (substitui Conteúdo + Calendário): mês com buracos a preencher, faixa da fila,
// "Sem data" arrastável e gaveta da peça/horário. Deep links: ?peca=<id> e ?slot=<id>&dia=AAAA-MM-DD.
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonPlannerAPI from 'dashboard/api/ramonPlanner';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import VisaoMes from '../components/planner/VisaoMes.vue';
import FaixaFila from '../components/planner/FaixaFila.vue';
import PainelLateral from '../components/planner/PainelLateral.vue';
import GavetaPeca from '../components/planner/GavetaPeca.vue';
import { ABA, ABA_ATIVA, ABA_INATIVA, AVISO, CHIP, TOM } from '../helpers/ui';
import { mensagemErro } from '../helpers/erro';
import { rotuloFormato } from '../helpers/calendario';
import {
  TOM_FORMATO,
  deslocar,
  periodoDaVisao,
  visaoInicial,
} from '../helpers/planner';

defineOptions({ name: 'RamonPlanner' });

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const TZ = 'America/Sao_Paulo';
const hoje = new Date().toLocaleDateString('en-CA', { timeZone: TZ });

// ponytail: só o Mês por enquanto; Semana, Lista e as outras entram nas tarefas seguintes.
const VISOES_PRONTAS = ['mes'];
const visaoDaUrl = visaoInicial(route.query.visao, window.innerWidth);
const visao = ref(VISOES_PRONTAS.includes(visaoDaUrl) ? visaoDaUrl : 'mes');
const ancora = ref(
  /^\d{4}-\d{2}-\d{2}$/.test(route.query.dia) ? route.query.dia : hoje
);
const dados = ref(null);
const dadosChave = ref('');
const hasError = ref(false);
const filtro = ref('');
const alvo = ref(null);

const periodo = computed(() => periodoDaVisao(visao.value, ancora.value));
const titulo = computed(() => {
  const [a, m] = ancora.value.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, 15, 12)).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: TZ,
  });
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
    <RamonPageHeader class="!mb-0" :title="t('RAMON.PLANNER.TITLE')" />
    <p v-if="hasError" :class="[AVISO, TOM.ruby]" class="self-start">
      {{ t('RAMON.PLANNER.LOAD_ERROR') }}
    </p>

    <div class="flex flex-wrap items-center gap-3">
      <nav class="flex">
        <button
          v-for="v in VISOES_PRONTAS"
          :key="v"
          type="button"
          :class="[ABA, v === visao ? ABA_ATIVA : ABA_INATIVA]"
          @click="trocarVisao(v)"
        >
          {{ t(`RAMON.PLANNER.VISAO.${v.toUpperCase()}`) }}
        </button>
      </nav>
      <div class="ms-auto flex items-center gap-2">
        <Button
          data-testid="mes-anterior"
          ghost
          slate
          sm
          icon="i-lucide-chevron-left"
          :title="t('RAMON.PLANNER.MES_ANTERIOR')"
          @click="mudar(-1)"
        />
        <h2
          class="min-w-40 text-center text-base font-medium capitalize text-n-slate-12"
        >
          {{ titulo }}
        </h2>
        <Button
          data-testid="mes-proximo"
          ghost
          slate
          sm
          icon="i-lucide-chevron-right"
          :title="t('RAMON.PLANNER.MES_PROXIMO')"
          @click="mudar(1)"
        />
      </div>
    </div>

    <div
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

    <FaixaFila :fila="dados?.fila" />

    <div v-if="dados" class="grid items-start gap-4 lg:grid-cols-[1fr_260px]">
      <VisaoMes
        :dias="dados.dias"
        :mes-atual="ancora.slice(0, 7)"
        :hoje="hoje"
        :pode-editar="!!dados.pode_editar"
        :filtro="filtro"
        @abrir="alvo = $event"
        @vincular="vincular"
      />
      <PainelLateral
        :sem-data="dados.sem_data"
        :ideias="dados.ideias"
        :pode-editar="!!dados.pode_editar"
        @abrir="alvo = $event"
      />
    </div>

    <GavetaPeca
      v-if="alvo && dados"
      :alvo="alvo"
      :dados="dados"
      :formatos="dados.formatos"
      :pode-editar="!!dados.pode_editar"
      @changed="carregar"
      @close="alvo = null"
    />
  </div>
</template>
