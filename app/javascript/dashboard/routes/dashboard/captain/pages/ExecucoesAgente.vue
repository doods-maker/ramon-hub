<script setup>
// Aba "Agente Claude" das Execuções (I-EX4): a trilha que o runner da VPS grava
// em agente_execucoes a cada pedido numa nota — pedido, resposta, ações,
// duração — e o uso do teto do dia. Leitura pura; o custo fica em Uso e custo.
// IA-19: status, período e "carregar mais" como a aba Ferramentas; IA-13: tabela densa.
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import RamonAgenteExecucoesAPI from 'dashboard/api/ramonAgenteExecucoes';
import AvisoFalha from 'dashboard/routes/dashboard/ramon/components/AvisoFalha.vue';
import EstadoVazio from 'dashboard/routes/dashboard/ramon/components/EstadoVazio.vue';
import FiltrosAtivos from 'dashboard/routes/dashboard/ramon/components/FiltrosAtivos.vue';
import {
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
import { STATUS_TOM, fmtHora, rotuloCaso } from './execucoes';
import { useAbrirNoFunil } from 'dashboard/routes/dashboard/ramon/composables/useAbrirNoFunil';
import { useListaFiltrada } from 'dashboard/routes/dashboard/ramon/composables/useListaFiltrada';

defineOptions({ name: 'CaptainExecucoesAgente' });

const { t } = useI18n();
const { abrirLead, abrirNaCaixa } = useAbrirNoFunil();

const aberto = ref(null);
const status = ref('');
const periodo = ref('');
const STATUS = ['ok', 'erro', 'limite', 'cap', 'timeout'];
const PERIODOS = [
  { valor: '', rotulo: 'INTEL.EXECUCOES.PERIODO.TUDO' },
  { valor: 'hoje', rotulo: 'INTEL.EXECUCOES.PERIODO.HOJE' },
  { valor: '7d', rotulo: 'INTEL.EXECUCOES.PERIODO.D7' },
  { valor: '30d', rotulo: 'INTEL.EXECUCOES.PERIODO.D30' },
];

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
  filtros: { status, periodo },
  buscar: params => RamonAgenteExecucoesAPI.list(params),
});
// Filtro ligado como etiqueta removível (7.4).
const etiquetas = computed(() =>
  [
    status.value && {
      chave: 'status',
      rotulo: t('RAMON.FILTROS_ATIVOS.STATUS'),
      valor:
        status.value === 'problema'
          ? t('INTEL.EXECUCOES.AGENTE.PROBLEMA')
          : t(`INTEL.EXECUCOES.STATUS.${status.value}`),
    },
    periodo.value && {
      chave: 'periodo',
      rotulo: t('INTEL.VISAO_GERAL.PERIODO'),
      valor: t(PERIODOS.find(item => item.valor === periodo.value).rotulo),
    },
  ].filter(Boolean)
);
onMounted(fetchData);

const resumo = computed(
  () => data.value?.resumo ?? { hoje: 0, teto: 0, problemas_hoje: 0 }
);

// texto montado no script: o template não aceita string crua (eslint i18n)
const duracao = item =>
  item.duracao_ms == null
    ? ''
    : t('INTEL.EXECUCOES.DURACAO_S', {
        n: Math.round(item.duracao_ms / 1000),
      });
const modelo = item => [item.modelo, item.esforco].filter(Boolean).join(' · ');
const acaoTexto = acao => `${acao.tipo} → ${acao.ref}`;
const toggle = id => {
  aberto.value = aberto.value === id ? null : id;
};
const COLUNAS = 6;
</script>

<template>
  <div>
    <p class="text-sm text-n-slate-10">
      {{ t('INTEL.EXECUCOES.AGENTE.SUBTITULO') }}
    </p>

    <AvisoFalha
      v-if="error"
      data-testid="agente-erro"
      class="mt-4"
      :frase="t('CAPTAIN_RAMON.LOAD_ERROR')"
      @tentar="fetchData"
    />

    <div class="flex flex-wrap items-center gap-2 mt-4">
      <span data-testid="agente-hoje" :class="[CHIP, TOM.blue]">
        {{
          t('INTEL.EXECUCOES.AGENTE.HOJE', {
            n: resumo.hoje,
            teto: resumo.teto,
          })
        }}
      </span>
      <span v-if="resumo.problemas_hoje" :class="[CHIP, TOM.ruby]">
        {{
          t('INTEL.EXECUCOES.AGENTE.PROBLEMAS', { n: resumo.problemas_hoje })
        }}
      </span>
      <select
        v-model="status"
        data-testid="agente-status"
        class="!w-48 ml-auto"
        :class="SELECT"
        :aria-label="t('INTEL.EXECUCOES.AGENTE.TODOS_STATUS')"
        @change="fetchData"
      >
        <option value="">{{ t('INTEL.EXECUCOES.AGENTE.TODOS_STATUS') }}</option>
        <option value="problema">
          {{ t('INTEL.EXECUCOES.AGENTE.PROBLEMA') }}
        </option>
        <option v-for="item in STATUS" :key="item" :value="item">
          {{ t(`INTEL.EXECUCOES.STATUS.${item}`) }}
        </option>
      </select>
      <select
        v-model="periodo"
        data-testid="agente-periodo"
        class="!w-44"
        :class="SELECT"
        :aria-label="t('INTEL.VISAO_GERAL.PERIODO')"
        @change="fetchData"
      >
        <option v-for="item in PERIODOS" :key="item.valor" :value="item.valor">
          {{ t(item.rotulo) }}
        </option>
      </select>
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
      data-testid="agente-vazio"
      class="mt-4"
      icone="i-lucide-search"
      :titulo="t('INTEL.EXECUCOES.VAZIO_FILTRO')"
      :texto="t('INTEL.EXECUCOES.VAZIO_FILTRO_TEXTO')"
    >
      <button
        type="button"
        class="mt-3"
        :class="[LINK, TEXTO_META]"
        @click="limparFiltros"
      >
        {{ t('INTEL.EXECUCOES.LIMPAR') }}
      </button>
    </EstadoVazio>
    <EstadoVazio
      v-else-if="!linhas.length && !error"
      data-testid="agente-vazio"
      class="mt-4"
      icone="i-lucide-bot"
      :titulo="t('INTEL.EXECUCOES.AGENTE.VAZIO')"
    />

    <div
      v-else-if="linhas.length"
      class="mt-4 overflow-x-auto rounded-xl border border-n-weak bg-n-solid-1"
      :class="{ [RECARREGANDO]: loading }"
    >
      <table :class="TABELA">
        <thead>
          <tr>
            <th :class="TABELA_TH">{{ t('INTEL.EXECUCOES.COLUNA.STATUS') }}</th>
            <th :class="TABELA_TH">{{ t('INTEL.EXECUCOES.COLUNA.PEDIDO') }}</th>
            <th :class="TABELA_TH">{{ t('INTEL.EXECUCOES.COLUNA.CASO') }}</th>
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
          <template v-for="item in linhas" :key="item.id">
            <tr
              data-testid="agente-linha"
              class="cursor-pointer align-top hover:bg-n-alpha-1"
              @click="toggle(item.id)"
            >
              <td :class="TABELA_TD" class="py-2">
                <span :class="[CHIP, STATUS_TOM[item.status] || TOM.slate]">
                  {{ t(`INTEL.EXECUCOES.STATUS.${item.status}`) }}
                </span>
              </td>
              <td :class="TABELA_TD" class="max-w-md py-2">
                <p class="text-n-slate-12 line-clamp-2">{{ item.pedido }}</p>
                <p v-if="modelo(item)" class="text-xs text-n-slate-10">
                  {{ modelo(item) }}
                </p>
              </td>
              <td :class="TABELA_TD" class="py-2" @click.stop>
                <div class="flex flex-col items-start gap-0.5">
                  <button
                    v-if="item.lead_id"
                    type="button"
                    data-testid="execucoes-caso"
                    :class="[LINK, TEXTO_META]"
                    @click="abrirLead(item.lead_id)"
                  >
                    {{ rotuloCaso(t, item) }}
                  </button>
                  <button
                    v-if="item.conversa_display_id"
                    type="button"
                    data-testid="execucoes-conversa"
                    :class="[LINK, TEXTO_META]"
                    @click="abrirNaCaixa(item.conversa_display_id)"
                  >
                    {{
                      t('INTEL.EXECUCOES.CONVERSA', {
                        id: item.conversa_display_id,
                      })
                    }}
                  </button>
                  <span
                    v-if="!item.lead_id && !item.conversa_display_id"
                    class="text-n-slate-10"
                  >
                    {{ t('INTEL.EXECUCOES.SEM_CASO') }}
                  </span>
                </div>
              </td>
              <td
                :class="[TABELA_TD, TABELA_NUMERO]"
                class="whitespace-nowrap py-2"
              >
                {{ fmtHora(item.created_at) }}
              </td>
              <td
                :class="[TABELA_TD, TABELA_NUMERO]"
                class="whitespace-nowrap py-2"
              >
                {{ duracao(item) }}
              </td>
              <td :class="TABELA_TD" class="w-10 py-2" @click.stop>
                <button
                  type="button"
                  data-testid="agente-ver"
                  class="grid rounded-md size-7 place-items-center text-n-slate-11 hover:bg-n-alpha-2"
                  :class="FOCO_ANEL"
                  :aria-expanded="aberto === item.id"
                  :aria-label="
                    aberto === item.id
                      ? t('INTEL.EXECUCOES.AGENTE.ESCONDER')
                      : t('INTEL.EXECUCOES.AGENTE.VER_RESULTADO')
                  "
                  :title="
                    aberto === item.id
                      ? t('INTEL.EXECUCOES.AGENTE.ESCONDER')
                      : t('INTEL.EXECUCOES.AGENTE.VER_RESULTADO')
                  "
                  @click="toggle(item.id)"
                >
                  <span
                    class="size-4"
                    :class="
                      aberto === item.id
                        ? 'i-lucide-chevron-up'
                        : 'i-lucide-chevron-down'
                    "
                  />
                </button>
              </td>
            </tr>
            <tr v-if="aberto === item.id" data-testid="agente-detalhe">
              <td :colspan="COLUNAS" :class="TABELA_TD" class="py-3">
                <p
                  class="p-2 overflow-auto text-xs whitespace-pre-wrap rounded-lg bg-n-alpha-2 text-n-slate-11 max-h-64"
                >
                  {{ item.resumo || t('INTEL.EXECUCOES.AGENTE.SEM_RESUMO') }}
                </p>
                <p class="mt-2" :class="TITULO">
                  {{ t('INTEL.EXECUCOES.AGENTE.ACOES') }}
                </p>
                <ul
                  v-if="(item.acoes || []).length"
                  class="flex flex-col gap-1 mt-1 list-none"
                >
                  <li
                    v-for="(acao, posicao) in item.acoes"
                    :key="posicao"
                    class="text-xs break-all text-n-slate-11"
                  >
                    {{ acaoTexto(acao) }}
                  </li>
                </ul>
                <p v-else class="mt-1 text-xs text-n-slate-10">
                  {{ t('INTEL.EXECUCOES.AGENTE.NENHUMA_ACAO') }}
                </p>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
    <button
      v-if="data?.mais && linhas.length"
      type="button"
      data-testid="agente-mais"
      class="mt-3"
      :class="[LINK, TEXTO_META]"
      :disabled="carregandoMais"
      @click="carregarMais"
    >
      {{ t('INTEL.EXECUCOES.CARREGAR_MAIS') }}
    </button>
  </div>
</template>
