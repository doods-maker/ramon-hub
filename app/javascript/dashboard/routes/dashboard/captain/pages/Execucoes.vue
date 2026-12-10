<script setup>
// Tela Execuções: o log auditável do que a IA executou — ferramenta, dados, o
// que voltou, duração — com o caso, a conversa e o assistente de cada linha
// (I-EX2). Leitura pura. IA-13: tabela densa com linha que expande (no lugar
// da pilha de cartões); IA-09: os números de cima seguem o período escolhido.
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import CaptainToolRunsAPI from 'dashboard/api/captainToolRuns';
import AvisoFalha from 'dashboard/routes/dashboard/ramon/components/AvisoFalha.vue';
import EstadoVazio from 'dashboard/routes/dashboard/ramon/components/EstadoVazio.vue';
import FiltrosAtivos from 'dashboard/routes/dashboard/ramon/components/FiltrosAtivos.vue';
import {
  ABA_PAGINA_ALINHADA,
  ABA_PAGINA_ATIVA,
  ABA_PAGINA_INATIVA,
  FILA_ABAS,
  CARTAO,
  CHIP,
  ESQUELETO,
  FOCO_ANEL,
  LINK,
  RECARREGANDO,
  SELECT,
  TABELA,
  TABELA_NUMERO,
  TABELA_TD,
  TABELA_TH,
  TEXTO_META,
  TITULO,
  TOM,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { ferramentaInfo } from 'dashboard/routes/dashboard/ramon/helpers/ferramentas';
import { STATUS_TOM, fmtHora, rotuloCaso } from './execucoes';
import { useAbrirNoFunil } from 'dashboard/routes/dashboard/ramon/composables/useAbrirNoFunil';
import { useListaFiltrada } from 'dashboard/routes/dashboard/ramon/composables/useListaFiltrada';
import ExecucoesAgente from './ExecucoesAgente.vue';
import PaginaIntranet from 'dashboard/routes/dashboard/ramon/components/PaginaIntranet.vue';

defineOptions({ name: 'CaptainExecucoes' });

const { t } = useI18n();
const { abrirLead, abrirNaCaixa } = useAbrirNoFunil();

// I-EX4: a Visão geral abre direto a aba do agente com ?aba=agente.
const route = useRoute();
const ABAS = ['ferramentas', 'agente'];
const aba = ref(route?.query?.aba === 'agente' ? 'agente' : 'ferramentas');
const rotuloAba = item =>
  item === 'agente'
    ? t('INTEL.EXECUCOES.ABA_AGENTE')
    : t('INTEL.EXECUCOES.ABA_FERRAMENTAS');

const aberto = ref(null);
const PERIODOS = [
  { valor: '', rotulo: 'INTEL.EXECUCOES.PERIODO.TUDO' },
  { valor: 'hoje', rotulo: 'INTEL.EXECUCOES.PERIODO.HOJE' },
  { valor: '7d', rotulo: 'INTEL.EXECUCOES.PERIODO.D7' },
  { valor: '30d', rotulo: 'INTEL.EXECUCOES.PERIODO.D30' },
  { valor: 'mes', rotulo: 'IA_USO.PERIODO.mes' },
];
// Números que levam à lista (Astryx "Números"): a Visão geral chega com ?periodo e ?status.
const daUrl = (chave, validos) =>
  validos.includes(route?.query?.[chave]) ? route.query[chave] : '';
const filtroTool = ref('');
const filtroStatus = ref(daUrl('status', ['ok', 'erro']));
const periodo = ref(
  daUrl(
    'periodo',
    PERIODOS.map(item => item.valor)
  )
);

const {
  dados: data,
  linhas,
  carregando: loading,
  carregandoMais,
  carregado,
  erro: error,
  temFiltro,
  carregar: fetchData,
  carregarMais,
  limparFiltros,
  tirarFiltro,
} = useListaFiltrada({
  filtros: { tool_name: filtroTool, status: filtroStatus, periodo },
  buscar: params => CaptainToolRunsAPI.list(params),
});
onMounted(fetchData);

// I-EX5: atalho "só erros de hoje".
const soErrosDeHoje = () => {
  filtroStatus.value = 'erro';
  periodo.value = 'hoje';
  fetchData();
};
// Cartão "Execuções" tira o filtro de status; "Erros" filtra só os erros (no mesmo período).
const filtrarStatus = valor => {
  filtroStatus.value = valor;
  fetchData();
};

const resumo = computed(() => data.value?.resumo ?? {});
const tools = computed(() => resumo.value.tools ?? []);
const catalogo = computed(() => data.value?.catalogo ?? []);
const ferramenta = id => ferramentaInfo(id, catalogo.value);
// Filtro ligado como etiqueta removível (7.4): "Ação: Buscar no ADVBOX ✕".
const etiquetas = computed(() =>
  [
    filtroTool.value && {
      chave: 'tool_name',
      rotulo: t('RAMON.FILTROS_ATIVOS.ACAO'),
      valor: ferramenta(filtroTool.value).title,
    },
    filtroStatus.value && {
      chave: 'status',
      rotulo: t('RAMON.FILTROS_ATIVOS.STATUS'),
      valor: t(`INTEL.EXECUCOES.STATUS.${filtroStatus.value}`),
    },
    periodo.value && {
      chave: 'periodo',
      rotulo: t('INTEL.VISAO_GERAL.PERIODO'),
      valor: t(PERIODOS.find(item => item.valor === periodo.value).rotulo),
    },
  ].filter(Boolean)
);
const nivelLabel = nivel =>
  ({
    consulta: t('CAPTAIN_RAMON.NIVEL.consulta'),
    sugestao: t('CAPTAIN_RAMON.NIVEL.sugestao'),
    rascunho: t('CAPTAIN_RAMON.NIVEL.rascunho'),
    interna: t('CAPTAIN_RAMON.NIVEL.interna'),
  })[nivel];

const paramsResumo = run => {
  const entries = Object.entries(run.params || {});
  if (!entries.length) return '';
  return entries.map(([k, v]) => `${k}: ${v}`).join(' · ');
};

const toggle = id => {
  aberto.value = aberto.value === id ? null : id;
};

// [rótulo, campo do resumo, status que o cartão aplica]
const NUMEROS = [
  ['INTEL.EXECUCOES.TOTAL', 'total', ''],
  ['INTEL.EXECUCOES.ERROS', 'erros', 'erro'],
];
const COLUNAS = 7;
</script>

<template>
  <PaginaIntranet :titulo="t('CAPTAIN_RAMON.EXECUCOES.TITLE')">
    <div>
      <nav :class="FILA_ABAS">
        <button
          v-for="item in ABAS"
          :key="item"
          type="button"
          :data-testid="`execucoes-aba-${item}`"
          :class="[
            ABA_PAGINA_ALINHADA,
            aba === item ? ABA_PAGINA_ATIVA : ABA_PAGINA_INATIVA,
          ]"
          @click="aba = item"
        >
          {{ rotuloAba(item) }}
        </button>
      </nav>

      <ExecucoesAgente v-if="aba === 'agente'" class="mt-4" />
      <p v-else class="mt-4 text-sm text-n-slate-10">
        {{ t('CAPTAIN_RAMON.EXECUCOES.SUBTITLE') }}
      </p>

      <template v-if="aba === 'ferramentas'">
        <AvisoFalha
          v-if="error"
          data-testid="execucoes-error"
          class="mt-4"
          :frase="t('CAPTAIN_RAMON.LOAD_ERROR')"
          @tentar="fetchData"
        />

        <div class="grid grid-cols-3 gap-3 mt-5">
          <button
            v-for="[rotulo, campo, status] in NUMEROS"
            :key="campo"
            type="button"
            :data-testid="`execucoes-cartao-${campo}`"
            :aria-pressed="filtroStatus === status"
            class="text-left hover:border-n-strong hover:bg-n-alpha-1"
            :class="[CARTAO, FOCO_ANEL]"
            @click="filtrarStatus(status)"
          >
            <span class="block" :class="TITULO">{{ t(rotulo) }}</span>
            <span
              :data-testid="`execucoes-${campo}`"
              class="block mt-1 font-mono text-2xl font-semibold tabular-nums"
              :class="
                campo === 'erros' && resumo.erros
                  ? 'text-n-ruby-11'
                  : 'text-n-slate-12'
              "
            >
              {{ resumo[campo] ?? 0 }}
            </span>
          </button>
          <div :class="CARTAO">
            <p :class="TITULO">
              {{ t('CAPTAIN_RAMON.EXECUCOES.TOOLS_USADAS') }}
            </p>
            <p
              class="mt-1 font-mono text-2xl font-semibold tabular-nums text-n-slate-12"
            >
              {{ Object.keys(resumo.por_tool || {}).length }}
            </p>
          </div>
        </div>

        <div class="flex flex-wrap gap-2 mt-5">
          <select
            v-model="filtroTool"
            data-testid="execucoes-filtro-tool"
            class="!w-60"
            :class="SELECT"
            :aria-label="t('CAPTAIN_RAMON.EXECUCOES.ALL_TOOLS')"
            @change="fetchData"
          >
            <option value="">
              {{ t('CAPTAIN_RAMON.EXECUCOES.ALL_TOOLS') }}
            </option>
            <option v-for="tool in tools" :key="tool" :value="tool">
              {{ ferramenta(tool).title }}
            </option>
          </select>
          <select
            v-model="filtroStatus"
            class="!w-44"
            :class="SELECT"
            :aria-label="t('CAPTAIN_RAMON.EXECUCOES.ALL_STATUS')"
            @change="fetchData"
          >
            <option value="">
              {{ t('CAPTAIN_RAMON.EXECUCOES.ALL_STATUS') }}
            </option>
            <option value="ok">{{ t('INTEL.EXECUCOES.STATUS.ok') }}</option>
            <option value="erro">
              {{ t('INTEL.EXECUCOES.STATUS.erro') }}
            </option>
          </select>
          <select
            v-model="periodo"
            data-testid="execucoes-periodo"
            class="!w-44"
            :class="SELECT"
            :aria-label="t('INTEL.VISAO_GERAL.PERIODO')"
            @change="fetchData"
          >
            <option
              v-for="item in PERIODOS"
              :key="item.valor"
              :value="item.valor"
            >
              {{ t(item.rotulo) }}
            </option>
          </select>
          <button
            type="button"
            data-testid="execucoes-so-erros-hoje"
            class="hover:brightness-110"
            :class="[CHIP, TOM.ruby, FOCO_ANEL]"
            @click="soErrosDeHoje"
          >
            {{ t('INTEL.EXECUCOES.SO_ERROS_HOJE') }}
          </button>
        </div>
        <FiltrosAtivos
          class="mt-3"
          :itens="etiquetas"
          @tirar="tirarFiltro"
          @limpar="limparFiltros"
        />

        <div
          v-if="!carregado && !error"
          aria-busy="true"
          class="flex flex-col gap-2 mt-4"
        >
          <span v-for="n in 4" :key="n" class="h-10" :class="ESQUELETO" />
        </div>
        <EstadoVazio
          v-else-if="!linhas.length && !error && temFiltro"
          data-testid="execucoes-vazio"
          class="mt-4"
          icone="i-lucide-search"
          :titulo="t('INTEL.EXECUCOES.VAZIO_FILTRO')"
          :texto="t('INTEL.EXECUCOES.VAZIO_FILTRO_TEXTO')"
        >
          <button
            type="button"
            data-testid="execucoes-limpar"
            class="mt-3"
            :class="[LINK, TEXTO_META]"
            @click="limparFiltros"
          >
            {{ t('INTEL.EXECUCOES.LIMPAR') }}
          </button>
        </EstadoVazio>
        <EstadoVazio
          v-else-if="!linhas.length && !error"
          data-testid="execucoes-vazio"
          class="mt-4"
          icone="i-lucide-activity"
          :titulo="t('CAPTAIN_RAMON.EXECUCOES.EMPTY')"
        />

        <div
          v-else-if="linhas.length"
          class="mt-4 overflow-x-auto rounded-xl border border-n-weak bg-n-solid-1"
          :class="{ [RECARREGANDO]: loading }"
        >
          <table :class="TABELA">
            <thead>
              <tr>
                <th :class="TABELA_TH">
                  {{ t('INTEL.EXECUCOES.COLUNA.STATUS') }}
                </th>
                <th :class="TABELA_TH">
                  {{ t('INTEL.EXECUCOES.COLUNA.ACAO') }}
                </th>
                <th :class="TABELA_TH">
                  {{ t('INTEL.EXECUCOES.COLUNA.CASO') }}
                </th>
                <th :class="TABELA_TH" />
                <th :class="[TABELA_TH, TABELA_NUMERO]">
                  {{ t('INTEL.EXECUCOES.COLUNA.QUANDO') }}
                </th>
                <th :class="[TABELA_TH, TABELA_NUMERO]">
                  {{ t('INTEL.EXECUCOES.COLUNA.DURACAO') }}
                </th>
                <th :class="TABELA_TH">
                  <span class="sr-only">
                    {{ t('INTEL.EXECUCOES.COLUNA.DETALHE') }}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              <template v-for="run in linhas" :key="run.id">
                <tr
                  data-testid="execucoes-linha"
                  class="cursor-pointer hover:bg-n-alpha-1"
                  @click="toggle(run.id)"
                >
                  <td :class="TABELA_TD">
                    <span :class="[CHIP, STATUS_TOM[run.status] || TOM.slate]">
                      {{ t(`INTEL.EXECUCOES.STATUS.${run.status}`) }}
                    </span>
                  </td>
                  <td :class="TABELA_TD">
                    <div class="flex items-center gap-2">
                      <span class="font-medium text-n-slate-12">
                        {{ ferramenta(run.tool_name).title }}
                      </span>
                      <span
                        v-if="ferramenta(run.tool_name).nivel"
                        data-testid="execucoes-nivel"
                        :class="[CHIP, ferramenta(run.tool_name).tom]"
                      >
                        {{ nivelLabel(ferramenta(run.tool_name).nivel) }}
                      </span>
                    </div>
                  </td>
                  <td :class="TABELA_TD" @click.stop>
                    <div class="flex flex-wrap items-center gap-x-3">
                      <button
                        v-if="run.lead_id"
                        type="button"
                        data-testid="execucoes-caso"
                        :class="[LINK, TEXTO_META]"
                        @click="abrirLead(run.lead_id)"
                      >
                        {{ rotuloCaso(t, run) }}
                      </button>
                      <button
                        v-if="run.conversa_display_id"
                        type="button"
                        data-testid="execucoes-conversa"
                        :class="[LINK, TEXTO_META]"
                        @click="abrirNaCaixa(run.conversa_display_id)"
                      >
                        {{
                          t('INTEL.EXECUCOES.CONVERSA', {
                            id: run.conversa_display_id,
                          })
                        }}
                      </button>
                      <span
                        v-if="!run.lead_id && !run.conversa_display_id"
                        class="text-n-slate-10"
                      >
                        {{ t('INTEL.EXECUCOES.SEM_CASO') }}
                      </span>
                    </div>
                  </td>
                  <td :class="TABELA_TD">
                    <span
                      v-if="run.assistente_nome"
                      data-testid="execucoes-assistente"
                    >
                      {{ run.assistente_nome }}
                    </span>
                  </td>
                  <td
                    :class="[TABELA_TD, TABELA_NUMERO]"
                    class="whitespace-nowrap"
                  >
                    {{ fmtHora(run.created_at) }}
                  </td>
                  <td
                    :class="[TABELA_TD, TABELA_NUMERO]"
                    class="whitespace-nowrap"
                  >
                    {{
                      t('INTEL.EXECUCOES.DURACAO_MS', { n: run.duration_ms })
                    }}
                  </td>
                  <td :class="TABELA_TD" class="w-10" @click.stop>
                    <button
                      type="button"
                      data-testid="execucoes-expandir"
                      class="grid rounded-md size-7 place-items-center text-n-slate-11 hover:bg-n-alpha-2"
                      :class="FOCO_ANEL"
                      :aria-expanded="aberto === run.id"
                      :aria-label="
                        aberto === run.id
                          ? t('CAPTAIN_RAMON.EXECUCOES.HIDE_RESULT')
                          : t('CAPTAIN_RAMON.EXECUCOES.SHOW_RESULT')
                      "
                      :title="
                        aberto === run.id
                          ? t('CAPTAIN_RAMON.EXECUCOES.HIDE_RESULT')
                          : t('CAPTAIN_RAMON.EXECUCOES.SHOW_RESULT')
                      "
                      @click="toggle(run.id)"
                    >
                      <span
                        class="size-4"
                        :class="
                          aberto === run.id
                            ? 'i-lucide-chevron-up'
                            : 'i-lucide-chevron-down'
                        "
                      />
                    </button>
                  </td>
                </tr>
                <tr v-if="aberto === run.id" data-testid="execucoes-detalhe">
                  <td :colspan="COLUNAS" :class="TABELA_TD" class="py-3">
                    <p
                      v-if="paramsResumo(run)"
                      class="mb-2 text-xs text-n-slate-11"
                    >
                      {{ paramsResumo(run) }}
                    </p>
                    <div
                      class="p-2 overflow-auto font-mono text-xs whitespace-pre-wrap rounded-lg bg-n-alpha-2 text-n-slate-11 max-h-64"
                    >
                      {{ run.resultado }}
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <button
          v-if="data?.mais && linhas.length"
          type="button"
          data-testid="execucoes-mais"
          class="mt-3"
          :class="[LINK, TEXTO_META]"
          :disabled="carregandoMais"
          @click="carregarMais"
        >
          {{ t('INTEL.EXECUCOES.CARREGAR_MAIS') }}
        </button>
      </template>
    </div>
  </PaginaIntranet>
</template>
