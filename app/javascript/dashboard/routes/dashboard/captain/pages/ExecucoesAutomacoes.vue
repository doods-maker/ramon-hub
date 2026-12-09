<script setup>
// IA-10: Histórico → Automações. O que TODAS as automações fizeram sozinhas (sem ensaios), numa tabela
// densa: status, automação, caso, erro, quando. Clicar na linha abre a tela "caminho aceso" da execução;
// o "Falharam 24h" da Lista de automações chega aqui com ?status=falhou&periodo=24h. Só admin.
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAccount } from 'dashboard/composables/useAccount';
import RamonAutomacoesExecucoesAPI from 'dashboard/api/ramonAutomacoesExecucoes';
import AvisoFalha from 'dashboard/routes/dashboard/ramon/components/AvisoFalha.vue';
import EstadoVazio from 'dashboard/routes/dashboard/ramon/components/EstadoVazio.vue';
import {
  CAMPO,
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
  TOM,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { fmtHora } from './execucoes';

defineOptions({ name: 'CaptainExecucoesAutomacoes' });

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const { accountScopedRoute } = useAccount();

const STATUS = ['rodando', 'esperando', 'concluida', 'falhou', 'cancelada'];
const PERIODOS = ['', '24h', 'hoje', '7d', '30d'];
// mesmas cores da tela da execução (automacoes/Execucao.vue)
const COR_STATUS = {
  concluida: TOM.teal,
  esperando: TOM.amber,
  falhou: TOM.ruby,
  cancelada: TOM.slate,
  rodando: TOM.slate,
};

const daUrl = (chave, validos) =>
  validos.includes(route.query?.[chave]) ? route.query[chave] : '';
const status = ref(daUrl('status', STATUS));
const periodo = ref(daUrl('periodo', PERIODOS));
const fluxoId = ref(route.query?.fluxo_id ? String(route.query.fluxo_id) : '');
const busca = ref('');

const linhas = ref([]);
const fluxos = ref([]);
const mais = ref(false);
const carregado = ref(false);
const carregando = ref(false);
const carregandoMais = ref(false);
const erro = ref(false);

const montarParams = antesDe => {
  const params = {};
  if (status.value) params.status = status.value;
  if (fluxoId.value) params.fluxo_id = fluxoId.value;
  if (periodo.value) params.periodo = periodo.value;
  if (antesDe) params.antes_de = antesDe;
  return params;
};

const carregar = async () => {
  carregando.value = true;
  erro.value = false;
  try {
    const { data } = await RamonAutomacoesExecucoesAPI.list(montarParams());
    linhas.value = data.payload;
    fluxos.value = data.fluxos;
    mais.value = data.mais;
    carregado.value = true;
  } catch (e) {
    erro.value = true;
  } finally {
    carregando.value = false;
  }
};
onMounted(carregar);

const carregarMais = async () => {
  carregandoMais.value = true;
  try {
    const { data } = await RamonAutomacoesExecucoesAPI.list(
      montarParams(linhas.value[linhas.value.length - 1].id)
    );
    linhas.value = [...linhas.value, ...data.payload];
    mais.value = data.mais;
  } catch (e) {
    erro.value = true;
  } finally {
    carregandoMais.value = false;
  }
};

// busca pelo caso no que já veio (sem acento nem caixa, como a Lista de automações)
// ponytail: filtra só as linhas carregadas; busca no servidor se a lista do período passar de algumas centenas.
const limpo = txt =>
  String(txt || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
const visiveis = computed(() => {
  const termo = limpo(busca.value.trim());
  if (!termo) return linhas.value;
  return linhas.value.filter(item => limpo(item.alvo_nome).includes(termo));
});

const temFiltro = computed(
  () => !!(status.value || periodo.value || fluxoId.value || busca.value)
);
const limparFiltros = () => {
  status.value = '';
  periodo.value = '';
  fluxoId.value = '';
  busca.value = '';
  carregar();
};

const abrir = item =>
  router.push(
    accountScopedRoute('captain_automacoes_execucao', {
      fluxoId: item.fluxo_id,
      execId: item.id,
    })
  );

const detalhe = item => {
  if (item.erro) return item.erro;
  if (item.status === 'esperando' && item.retomar_em)
    return t('CAPTAIN_RAMON.FLUXOS.EXECUCAO.ESPERANDO_ATE', {
      quando: fmtHora(item.retomar_em),
    });
  return t('INTEL.AUTOMACOES_HIST.SEM_DETALHE');
};
const rotuloPeriodo = valor =>
  t(`INTEL.AUTOMACOES_HIST.PERIODO.${valor || 'TUDO'}`);
</script>

<template>
  <section class="flex flex-col w-full h-full overflow-auto bg-n-surface-1">
    <div class="w-full max-w-5xl px-6 py-6 mx-auto">
      <h1 class="text-xl font-medium text-n-slate-12">
        {{ t('INTEL.AUTOMACOES_HIST.TITULO') }}
      </h1>
      <p class="mt-1 text-sm text-n-slate-10">
        {{ t('INTEL.AUTOMACOES_HIST.SUBTITULO') }}
      </p>

      <AvisoFalha
        v-if="erro"
        class="mt-4"
        :frase="t('INTEL.AUTOMACOES_HIST.ERRO')"
        @tentar="carregar"
      />

      <div class="flex flex-wrap gap-2 mt-5">
        <select
          v-model="status"
          data-testid="hist-auto-status"
          class="!w-44"
          :class="SELECT"
          :aria-label="t('INTEL.AUTOMACOES_HIST.TODOS_STATUS')"
          @change="carregar"
        >
          <option value="">
            {{ t('INTEL.AUTOMACOES_HIST.TODOS_STATUS') }}
          </option>
          <option v-for="item in STATUS" :key="item" :value="item">
            {{ t(`CAPTAIN_RAMON.FLUXOS.STATUS.${item}`) }}
          </option>
        </select>
        <select
          v-model="fluxoId"
          data-testid="hist-auto-fluxo"
          class="!w-60"
          :class="SELECT"
          :aria-label="t('INTEL.AUTOMACOES_HIST.TODOS_FLUXOS')"
          @change="carregar"
        >
          <option value="">
            {{ t('INTEL.AUTOMACOES_HIST.TODOS_FLUXOS') }}
          </option>
          <option
            v-for="fluxo in fluxos"
            :key="fluxo.id"
            :value="String(fluxo.id)"
          >
            {{ fluxo.nome }}
          </option>
        </select>
        <select
          v-model="periodo"
          data-testid="hist-auto-periodo"
          class="!w-48"
          :class="SELECT"
          :aria-label="t('INTEL.VISAO_GERAL.PERIODO')"
          @change="carregar"
        >
          <option v-for="item in PERIODOS" :key="item" :value="item">
            {{ rotuloPeriodo(item) }}
          </option>
        </select>
        <input
          v-model="busca"
          type="search"
          data-testid="hist-auto-busca"
          class="!w-56"
          :class="CAMPO"
          :placeholder="t('INTEL.AUTOMACOES_HIST.BUSCA')"
          :aria-label="t('INTEL.AUTOMACOES_HIST.BUSCA')"
        />
      </div>

      <div
        v-if="!carregado && !erro"
        aria-busy="true"
        class="flex flex-col gap-2 mt-4"
      >
        <span v-for="n in 4" :key="n" class="h-10" :class="ESQUELETO" />
      </div>
      <EstadoVazio
        v-else-if="carregado && !visiveis.length && temFiltro"
        data-testid="hist-auto-vazio"
        class="mt-4"
        icone="i-lucide-search"
        :titulo="t('INTEL.EXECUCOES.VAZIO_FILTRO')"
        :texto="t('INTEL.EXECUCOES.VAZIO_FILTRO_TEXTO')"
      >
        <button
          type="button"
          data-testid="hist-auto-limpar"
          class="mt-3"
          :class="LINK"
          @click="limparFiltros"
        >
          {{ t('INTEL.EXECUCOES.LIMPAR') }}
        </button>
      </EstadoVazio>
      <EstadoVazio
        v-else-if="carregado && !visiveis.length"
        data-testid="hist-auto-vazio"
        class="mt-4"
        icone="i-lucide-workflow"
        :titulo="t('INTEL.AUTOMACOES_HIST.VAZIO')"
        :texto="t('INTEL.AUTOMACOES_HIST.VAZIO_TEXTO')"
      />

      <div
        v-else-if="visiveis.length"
        class="mt-4 overflow-x-auto rounded-xl border border-n-weak bg-n-solid-1"
        :class="{ [RECARREGANDO]: carregando }"
      >
        <table :class="TABELA">
          <thead>
            <tr>
              <th :class="TABELA_TH">
                {{ t('INTEL.AUTOMACOES_HIST.COLUNA.STATUS') }}
              </th>
              <th :class="TABELA_TH">
                {{ t('INTEL.AUTOMACOES_HIST.COLUNA.FLUXO') }}
              </th>
              <th :class="TABELA_TH">
                {{ t('INTEL.AUTOMACOES_HIST.COLUNA.CASO') }}
              </th>
              <th :class="TABELA_TH">
                {{ t('INTEL.AUTOMACOES_HIST.COLUNA.DETALHE') }}
              </th>
              <th :class="[TABELA_TH, TABELA_NUMERO]">
                {{ t('INTEL.AUTOMACOES_HIST.COLUNA.INICIO') }}
              </th>
              <th :class="[TABELA_TH, TABELA_NUMERO]">
                {{ t('INTEL.AUTOMACOES_HIST.COLUNA.ATIVIDADE') }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in visiveis"
              :key="item.id"
              data-testid="hist-auto-linha"
              class="group cursor-pointer hover:bg-n-alpha-1"
              @click="abrir(item)"
            >
              <td :class="TABELA_TD">
                <span :class="[CHIP, COR_STATUS[item.status] || TOM.slate]">
                  {{ t(`CAPTAIN_RAMON.FLUXOS.STATUS.${item.status}`) }}
                </span>
              </td>
              <td :class="TABELA_TD" class="text-n-slate-12">
                <!-- o botão da linha: Enter/Espaço abrem como o clique (Astryx "Teclado") -->
                <button
                  type="button"
                  data-testid="hist-auto-abrir"
                  class="text-left font-medium rounded-sm"
                  :class="FOCO_ANEL"
                  :aria-label="
                    t('INTEL.AUTOMACOES_HIST.ABRIR', { id: item.id })
                  "
                  @click.stop="abrir(item)"
                >
                  {{ item.fluxo_nome }}
                </button>
              </td>
              <td :class="TABELA_TD">
                {{ item.alvo_nome || t('INTEL.AUTOMACOES_HIST.SEM_CASO') }}
              </td>
              <td
                :class="TABELA_TD"
                class="max-w-xs truncate"
                :title="item.erro || ''"
              >
                <span :class="item.erro ? 'text-n-ruby-11' : 'text-n-slate-10'">
                  {{ detalhe(item) }}
                </span>
              </td>
              <td :class="[TABELA_TD, TABELA_NUMERO]" class="whitespace-nowrap">
                {{ fmtHora(item.created_at) }}
              </td>
              <td :class="[TABELA_TD, TABELA_NUMERO]" class="whitespace-nowrap">
                {{ fmtHora(item.updated_at) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <button
        v-if="mais && linhas.length"
        type="button"
        class="mt-3"
        :class="LINK"
        :disabled="carregandoMais"
        @click="carregarMais"
      >
        {{ t('INTEL.EXECUCOES.CARREGAR_MAIS') }}
      </button>
    </div>
  </section>
</template>
