<script setup>
// Painel do time (operação comercial, doc 04 §3–§4): KPIs do SDR e do Closer
// contra as metas do plano. Gestor vê o time todo, cada pessoa e a tabela por
// pessoa; SDR/Closer veem só os próprios números (o backend filtra).
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { PERIODOS } from '../helpers/periodos';
import { useRouter } from 'vue-router';
import { useStore } from 'dashboard/composables/store';
import { useAccount } from 'dashboard/composables/useAccount';
import { EMPTY_FILTERS } from 'dashboard/store/modules/leads';
import RamonPainelTimeAPI from 'dashboard/api/ramonPainelTime';
import AvisoFalha from '../components/AvisoFalha.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import Segmentado from '../components/Segmentado.vue';
import Variacao from '../components/Variacao.vue';
import { useUltimoPedido } from '../composables/useUltimoPedido';
import {
  AVISO,
  BOTAO_CABECALHO,
  CARTAO,
  CARTAO_STATUS,
  CHIP,
  ESQUELETO,
  FILETE,
  FOCO_ANEL,
  ROTULO,
  SELECT,
  TEXTO_DESTAQUE,
  TEXTO_META,
  TITULO,
  TOM,
} from '../helpers/ui';
import { COR_STATUS, formatarKpi, statusKpi } from '../helpers/painelTime';
import { diaCurto, hojeBr } from '../helpers/dataLocal';
import { montarPeriodo } from '../helpers/periodoFiltro';

defineOptions({ name: 'RamonPainelTime' });

const PAPEIS = ['sdr', 'closer'];
// Blocos de cartões por papel (ordem do mockup aprovado 06/10).
const BLOCOS = {
  sdr: [
    {
      titulo: 'VELOCIDADE',
      kpis: ['primeira_resposta', 'sem_resposta', 'registro_completo'],
    },
    {
      titulo: 'QUALIDADE',
      kpis: ['qualificado_agendada', 'show', 'nao_qualificada'],
    },
  ],
  closer: [
    {
      titulo: 'FECHAMENTO',
      kpis: ['conversao', 'assinado_na_reuniao', 'vou_pensar_48h'],
    },
    {
      titulo: 'POS_FECHAMENTO',
      kpis: ['docs_7d', 'cancelamento_7d', 'painel', 'dossie_24h'],
    },
  ],
};
// Colunas da tabela por pessoa (só o gestor vê).
const COLUNAS = {
  sdr: ['primeira_resposta', 'sem_resposta', 'show', 'nao_qualificada'],
  closer: [
    'conversao',
    'assinado_na_reuniao',
    'docs_7d',
    'cancelamento_7d',
    'painel',
  ],
};
const COR_TEXTO = {
  atencao: 'text-n-amber-11',
  cobrar: 'text-n-ruby-11',
};

const { t } = useI18n();
const store = useStore();
const router = useRouter();
const { accountScopedRoute } = useAccount();
const isAdmin = computed(
  () => store.getters.getCurrentRole === 'administrator'
);

const papel = ref('sdr');
const periodo = ref('mes');
// 'time' ou o id da pessoa escolhida (só o gestor escolhe)
const alvo = ref('time');
const dados = ref(null);
const loading = ref(true);
const error = ref(false);

const pessoas = computed(() => dados.value?.pessoas ?? []);
const metas = computed(() => dados.value?.metas ?? {});
// Linha em foco: o time (gestor), a pessoa escolhida, ou a própria (agente).
const linha = computed(() => {
  if (!dados.value) return null;
  if (!dados.value.time) return pessoas.value[0] ?? null;
  if (alvo.value === 'time') return dados.value.time;
  return pessoas.value.find(p => p.user.id === alvo.value) ?? dados.value.time;
});
const vazio = computed(() => !pessoas.value.length);

// Agente abre no SDR; se não está no time SDR, vai uma vez pro Closer.
// RS-33: trocar SDR → Closer rápido descarta a resposta do papel/período que saiu da tela.
let foiProCloser = false;
const pedido = useUltimoPedido();
const carregar = async () => {
  const atual = pedido.novo();
  loading.value = true;
  error.value = false;
  try {
    const { data } = await RamonPainelTimeAPI.get({
      papel: papel.value,
      periodo: periodo.value,
    });
    if (!atual()) return;
    dados.value = data;
    if (!isAdmin.value && !data.pessoas.length && !foiProCloser) {
      foiProCloser = true;
      if (papel.value === 'sdr') papel.value = 'closer';
    }
  } catch {
    if (atual()) error.value = true;
  } finally {
    if (atual()) loading.value = false;
  }
};

// RS-29: o número leva à lista. KPI acionável → Funil com a MESMA regra e as
// MESMAS pessoas da contagem (backend: Ramon::LeadRadar.painel_filters): o time
// inteiro ou a pessoa em foco, só pelo papel do cartão (SDR ou Closer).
// '0' = ninguém (lista vazia), nunca o funil inteiro.
const idsEmFoco = () => {
  const grupo =
    dados.value?.time && linha.value === dados.value.time
      ? pessoas.value
      : [linha.value];
  return (
    grupo
      .map(p => p?.user?.id)
      .filter(Boolean)
      .join(',') || '0'
  );
};
const FILTRO_KPI = {
  sem_resposta: () => ({ sdrIds: idsEmFoco(), semResposta: true }),
  vou_pensar_48h: () => ({
    closerIds: idsEmFoco(),
    vouPensarSemRetorno: montarPeriodo(dados.value.inicio, dados.value.fim),
  }),
};
const abrirFunil = chave => {
  router.push(accountScopedRoute('ramon_funil'));
  store.dispatch('leads/setFilters', {
    ...EMPTY_FILTERS,
    ...FILTRO_KPI[chave](),
  });
};

// Tema 7.10: todo número diz de quando ("hoje", "esta semana", "dezembro").
// O "sem resposta" é contado agora e já diz isso no rótulo.
const rotuloPeriodo = computed(() => {
  if (['hoje', 'semana'].includes(periodo.value))
    return t(`RAMON.PAINEL_TIME.PERIODO_ROTULO.${periodo.value}`);
  if (!dados.value?.inicio) return '';
  return new Date(dados.value.inicio).toLocaleDateString('pt-BR', {
    month: 'long',
    timeZone: 'America/Sao_Paulo',
  });
});

const trocarPapel = valor => {
  papel.value = valor;
  alvo.value = 'time';
};

// ----- cartões
const statusDe = (chave, kpi) => statusKpi(kpi?.valor, metas.value[chave]);
const filete = status => (status ? FILETE[COR_STATUS[status]] : '');
const alvoTexto = chave => {
  const meta = metas.value[chave];
  if (!meta) return '';
  if (meta.alvo === 0) return t('RAMON.PAINEL_TIME.ALVO.ZERO');
  return t(`RAMON.PAINEL_TIME.ALVO.${meta.sentido}`, {
    alvo: formatarKpi(meta.alvo, meta.unidade),
  });
};
const detalhe = kpi => {
  if (!kpi || !kpi.num) return '';
  if (kpi.den == null)
    return t('RAMON.PAINEL_TIME.RESPOSTAS', { n: kpi.num }, kpi.num);
  return t('RAMON.PAINEL_TIME.DE', { num: kpi.num, den: kpi.den });
};
const valorDe = (chave, kpi) =>
  formatarKpi(kpi?.valor, metas.value[chave]?.unidade);

const cartoes = computed(() =>
  BLOCOS[papel.value].map(bloco => ({
    titulo: bloco.titulo,
    itens: bloco.kpis.map(chave => {
      const kpi = linha.value?.kpis?.[chave];
      const anterior = linha.value?.anterior?.kpis?.[chave];
      const status = statusDe(chave, kpi);
      const item = {
        chave,
        valor: valorDe(chave, kpi),
        atual: kpi?.valor ?? null,
        anterior: anterior?.valor ?? null,
        meta: metas.value[chave] ?? {},
        alvo: alvoTexto(chave),
        detalhe: detalhe(kpi),
        periodo: chave === 'sem_resposta' ? '' : rotuloPeriodo.value,
        status,
      };
      // "Vou pensar": o número é a contagem da lista do Funil; a taxa vai de apoio.
      if (chave !== 'vou_pensar_48h' || kpi?.sem_retorno == null) return item;
      return {
        ...item,
        valor: formatarKpi(kpi.sem_retorno, 'n'),
        atual: kpi.sem_retorno,
        anterior: anterior?.sem_retorno ?? null,
        meta: { unidade: 'n', sentido: 'max' },
        detalhe: kpi.den
          ? t('RAMON.PAINEL_TIME.TAXA_RETOMADA', {
              taxa: formatarKpi(kpi.valor, '%'),
              num: kpi.num,
              den: kpi.den,
            })
          : '',
      };
    }),
  }))
);

// ----- meta do mês
const metaMes = computed(() => linha.value?.meta_mes ?? null);
const metaPct = computed(() => {
  const m = metaMes.value;
  if (!m?.meta) return 0;
  return Math.min(100, Math.round((m.realizado / m.meta) * 100));
});
const metaLinha = computed(() => {
  const m = metaMes.value;
  if (!m?.meta) return t('RAMON.PAINEL_TIME.META.SEM_META');
  const faltam = m.meta - m.realizado;
  if (faltam <= 0) return t('RAMON.PAINEL_TIME.META.BATIDA');
  if (!m.dias_uteis_restantes) return `${metaPct.value}%`;
  const ritmo = (faltam / m.dias_uteis_restantes).toLocaleString('pt-BR', {
    maximumFractionDigits: 1,
  });
  return `${metaPct.value}% · ${t('RAMON.PAINEL_TIME.META.FALTAM', {
    n: faltam,
    dias: m.dias_uteis_restantes,
    ritmo,
  })}`;
});

// ----- volume
const serie = computed(() => linha.value?.volume?.serie ?? []);
const maxSerie = computed(() => Math.max(1, ...serie.value.map(p => p.n)));
const alturaBarra = n =>
  `${Math.max(4, Math.round((n / maxSerie.value) * 100))}%`;
// média por dia útil já fechado (SDR): seg–sex antes de hoje, no dia de SP.
// Sem nenhum dia fechado (1º dia útil do período), a média fica vazia.
const mediaDiaUtil = computed(() => {
  const hoje = hojeBr();
  const dias = serie.value.filter(p => {
    const dia = new Date(`${p.inicio}T12:00:00`).getDay();
    return p.inicio < hoje && dia !== 0 && dia !== 6;
  });
  if (!dias.length) return null;
  const total = dias.reduce((soma, p) => soma + p.n, 0);
  return (total / dias.length).toLocaleString('pt-BR', {
    maximumFractionDigits: 1,
  });
});

const volumeLinha = computed(() => {
  const total = t('RAMON.PAINEL_TIME.VOLUME.TOTAL', {
    n: linha.value?.volume?.total ?? 0,
  });
  // "Hoje" é um dia só: média por dia útil não faz sentido.
  if (papel.value !== 'sdr' || periodo.value === 'hoje') return total;
  const media = mediaDiaUtil.value
    ? t('RAMON.PAINEL_TIME.VOLUME.MEDIA', { media: mediaDiaUtil.value })
    : t('RAMON.PAINEL_TIME.VOLUME.SEM_MEDIA');
  return `${total} · ${media}`;
});

// RS-35: o gráfico fala (resumo para o leitor de tela), hoje em destaque e as datas das pontas.
const hojeVolume = computed(() => hojeBr());
const resumoVolume = computed(
  () => `${t(`RAMON.PAINEL_TIME.VOLUME.${papel.value}`)}: ${volumeLinha.value}`
);

// ----- tabela por pessoa
const celula = (pessoa, chave) => {
  const kpi = pessoa.kpis[chave];
  return {
    texto: valorDe(chave, kpi),
    cor: COR_TEXTO[statusDe(chave, kpi)] ?? 'text-n-slate-12',
  };
};

// Papel, período e pessoa: o seletor segmentado do kit (7.4), no lugar do segmento() feito à mão.
const opcoesPapel = computed(() =>
  PAPEIS.map(p => ({
    valor: p,
    rotulo: t(`RAMON.PAINEL_TIME.PAPEL.${p}`),
    testid: `painel-papel-${p}`,
  }))
);
const opcoesPeriodo = computed(() =>
  PERIODOS.map(p => ({
    valor: p,
    rotulo: t(`RAMON.PERIODO.${p}`),
    testid: `painel-periodo-${p}`,
  }))
);
// Pessoa: N pessoas (não 2 a 5 modos), então select; o valor volta a número (o id).
const escolherAlvo = valor => {
  alvo.value = valor === 'time' ? 'time' : Number(valor);
};

watch([papel, periodo], carregar);
onMounted(carregar);
</script>

<template>
  <PaginaIntranet
    :titulo="t('RAMON.PAINEL_TIME.TITLE')"
    :subtitulo="t('RAMON.PAINEL_TIME.SUBTITLE')"
  >
    <div class="flex flex-wrap items-center gap-2">
      <Segmentado
        :model-value="papel"
        data-testid="painel-papel"
        :rotulo="t('RAMON.PAINEL_TIME.GRUPO.PAPEL')"
        :opcoes="opcoesPapel"
        @update:model-value="trocarPapel"
      />
      <Segmentado
        v-model="periodo"
        data-testid="painel-periodo"
        :rotulo="t('RAMON.PAINEL_TIME.GRUPO.PERIODO')"
        :opcoes="opcoesPeriodo"
      />
      <label
        v-if="isAdmin && pessoas.length"
        :class="ROTULO"
        class="!flex-row items-center"
      >
        {{ t('RAMON.PAINEL_TIME.GRUPO.PESSOA') }}
        <select
          data-testid="painel-alvo"
          :class="SELECT"
          class="!w-48"
          :value="alvo"
          @change="escolherAlvo($event.target.value)"
        >
          <option value="time">{{ t('RAMON.PAINEL_TIME.TIME_TODO') }}</option>
          <option
            v-for="pessoa in pessoas"
            :key="pessoa.user.id"
            :value="pessoa.user.id"
          >
            {{ pessoa.user.name }}
          </option>
        </select>
      </label>
    </div>

    <!-- Carregando: esqueleto com a forma da meta e dos cartões (7.2) -->
    <div
      v-if="loading && !dados"
      data-testid="painel-carregando"
      aria-busy="true"
      class="flex flex-col gap-5"
    >
      <div :class="CARTAO" class="flex max-w-xl flex-col gap-2">
        <span :class="ESQUELETO" class="h-3 w-40" />
        <span :class="ESQUELETO" class="h-8 w-24" />
        <span :class="ESQUELETO" class="h-1.5 w-full !rounded-full" />
      </div>
      <div class="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(210px,1fr))]">
        <div
          v-for="n in 4"
          :key="n"
          :class="CARTAO"
          class="flex flex-col gap-2 !px-3"
        >
          <span :class="ESQUELETO" class="h-3 w-32" />
          <span :class="ESQUELETO" class="h-8 w-16" />
        </div>
      </div>
    </div>
    <AvisoFalha
      v-else-if="error"
      :frase="t('RAMON.PAINEL_TIME.LOAD_ERROR')"
      @tentar="carregar"
    />
    <div v-else-if="vazio" data-testid="painel-vazio" :class="CARTAO">
      <EstadoVazio
        icone="i-lucide-users"
        :titulo="
          t(
            isAdmin
              ? 'RAMON.PAINEL_TIME.VAZIO_TITULO'
              : 'RAMON.PAINEL_TIME.VAZIO_AGENTE',
            { papel: t(`RAMON.PAINEL_TIME.PAPEL.${papel}`) }
          )
        "
        :texto="
          t(
            isAdmin
              ? 'RAMON.PAINEL_TIME.VAZIO_TEXTO'
              : 'RAMON.PAINEL_TIME.VAZIO_AGENTE_TEXTO'
          )
        "
        largo
      >
        <button
          v-if="isAdmin"
          type="button"
          :class="BOTAO_CABECALHO"
          class="mt-3"
          @click="router.push(accountScopedRoute('ramon_configuracoes'))"
        >
          <span class="i-lucide-settings size-4" />
          {{ t('RAMON.PAINEL_TIME.ABRIR_CONFIG') }}
        </button>
      </EstadoVazio>
    </div>
    <template v-else-if="linha">
      <section class="flex flex-col gap-2">
        <h2 class="m-0" :class="TITULO">
          {{ t('RAMON.PAINEL_TIME.BLOCO.META') }}
        </h2>
        <div data-testid="painel-meta" :class="CARTAO" class="max-w-xl !px-4">
          <p class="m-0 text-xs text-n-slate-11">
            {{ t(`RAMON.PAINEL_TIME.META.${papel}`) }}
          </p>
          <p
            class="m-0 mt-0.5 font-mono tabular-nums text-n-slate-12"
            :class="TEXTO_DESTAQUE"
          >
            {{ metaMes.realizado }}
            <span v-if="metaMes.meta" class="text-base text-n-slate-10">
              {{ `/ ${metaMes.meta}` }}
            </span>
          </p>
          <span
            class="mt-2 block h-1.5 overflow-hidden rounded-full bg-n-alpha-2"
          >
            <span
              class="block h-full rounded-full bg-n-blue-9"
              :style="{ width: `${metaPct}%` }"
            />
          </span>
          <p class="m-0 mt-1.5 text-n-slate-10" :class="TEXTO_META">
            {{ metaLinha }}
          </p>
          <p
            v-if="metaMes.aguardando"
            data-testid="painel-aguardando"
            class="m-0 text-n-slate-10"
            :class="TEXTO_META"
          >
            {{
              t('RAMON.PAINEL_TIME.META.AGUARDANDO', {
                n: metaMes.aguardando,
              })
            }}
          </p>
        </div>
      </section>

      <section
        v-for="bloco in cartoes"
        :key="bloco.titulo"
        class="flex flex-col gap-2"
      >
        <h2 class="m-0" :class="TITULO">
          {{ t(`RAMON.PAINEL_TIME.BLOCO.${bloco.titulo}`) }}
        </h2>
        <div
          class="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(210px,1fr))]"
        >
          <component
            :is="FILTRO_KPI[item.chave] ? 'button' : 'div'"
            v-for="item in bloco.itens"
            :key="item.chave"
            :type="FILTRO_KPI[item.chave] ? 'button' : undefined"
            :data-testid="`painel-kpi-${item.chave}`"
            :data-status="item.status || 'sem_dado'"
            :class="[
              item.status ? CARTAO_STATUS : CARTAO,
              filete(item.status),
              FILTRO_KPI[item.chave]
                ? `relative w-full text-left hover:border-n-strong ${FOCO_ANEL}`
                : '',
            ]"
            class="!px-3"
            @click="FILTRO_KPI[item.chave] && abrirFunil(item.chave)"
          >
            <span
              v-if="FILTRO_KPI[item.chave]"
              class="i-lucide-arrow-up-right absolute right-2.5 top-2.5 size-3.5 text-n-slate-10"
              aria-hidden="true"
            />
            <span v-if="FILTRO_KPI[item.chave]" class="sr-only">
              {{ t('RAMON.PAINEL_TIME.ABRIR_NO_FUNIL') }}
            </span>
            <span class="block pe-4 text-xs text-n-slate-11">
              {{ t(`RAMON.PAINEL_TIME.KPI.${item.chave}`) }}
              <span
                v-if="item.periodo"
                data-testid="painel-kpi-periodo"
                class="text-n-slate-10"
              >
                {{ `· ${item.periodo}` }}
              </span>
            </span>
            <span
              data-testid="painel-kpi-valor"
              class="mt-0.5 block font-mono tabular-nums text-n-slate-12"
              :class="TEXTO_DESTAQUE"
            >
              {{ item.valor }}
            </span>
            <Variacao
              :atual="item.atual"
              :anterior="item.anterior"
              :unidade="item.meta.unidade"
              :sentido="item.meta.sentido"
              :periodo="dados?.anterior"
            />
            <span
              class="flex flex-wrap items-center gap-1.5 text-xs text-n-slate-10"
            >
              <span>{{ item.alvo }}</span>
              <span v-if="item.detalhe" class="font-mono tabular-nums">
                {{ `· ${item.detalhe}` }}
              </span>
              <span
                :class="[
                  CHIP,
                  item.status ? TOM[COR_STATUS[item.status]] : TOM.slate,
                ]"
              >
                {{
                  item.status
                    ? t(`RAMON.PAINEL_TIME.STATUS.${item.status}`)
                    : t('RAMON.PAINEL_TIME.STATUS.SEM_DADO')
                }}
              </span>
            </span>
          </component>
        </div>
      </section>

      <section class="flex flex-col gap-2">
        <h2 class="m-0" :class="TITULO">
          {{ t('RAMON.PAINEL_TIME.BLOCO.VOLUME') }}
        </h2>
        <div data-testid="painel-volume" :class="CARTAO" class="max-w-xl !px-4">
          <p class="m-0 text-xs text-n-slate-11">
            {{ t(`RAMON.PAINEL_TIME.VOLUME.${papel}`) }}
          </p>
          <div
            data-testid="painel-volume-grafico"
            role="img"
            :aria-label="resumoVolume"
            class="mt-1.5 flex h-11 items-end gap-[3px]"
          >
            <span
              v-for="ponto in serie"
              :key="ponto.inicio"
              class="block flex-1 rounded-sm"
              :class="
                ponto.inicio === hojeVolume ? 'bg-n-blue-9' : 'bg-n-blue-9/35'
              "
              :title="`${ponto.inicio}: ${ponto.n}`"
              :style="{ height: alturaBarra(ponto.n) }"
            />
          </div>
          <p
            v-if="serie.length"
            data-testid="painel-volume-datas"
            class="m-0 mt-1 flex justify-between font-mono tabular-nums text-n-slate-10"
            :class="TEXTO_META"
          >
            <span>{{ diaCurto(serie[0].inicio) }}</span>
            <span>{{ diaCurto(serie[serie.length - 1].inicio) }}</span>
          </p>
          <p
            data-testid="painel-volume-total"
            class="m-0 mt-1.5 font-mono tabular-nums text-n-slate-10"
            :class="TEXTO_META"
          >
            {{ volumeLinha }}
          </p>
          <Variacao
            :atual="linha?.volume?.total ?? null"
            :anterior="linha?.anterior?.volume_total ?? null"
            :periodo="dados?.anterior"
          />
        </div>
      </section>

      <section
        v-if="dados.time"
        data-testid="painel-tabela"
        class="flex flex-col gap-2"
      >
        <h2 class="m-0" :class="TITULO">
          {{ t('RAMON.PAINEL_TIME.BLOCO.POR_PESSOA') }}
        </h2>
        <div :class="CARTAO" class="overflow-x-auto !p-0">
          <table class="w-full text-[13px]">
            <thead>
              <tr>
                <th class="px-3 py-2 text-left" :class="TITULO">
                  {{ t(`RAMON.PAINEL_TIME.PAPEL.${papel}`) }}
                </th>
                <th class="px-3 py-2 text-right" :class="TITULO">
                  {{ t('RAMON.PAINEL_TIME.COLUNA.META') }}
                </th>
                <th
                  v-for="chave in COLUNAS[papel]"
                  :key="chave"
                  class="px-3 py-2 text-right"
                  :class="TITULO"
                >
                  {{ t(`RAMON.PAINEL_TIME.COLUNA.${chave}`) }}
                </th>
                <th class="px-3 py-2 text-right" :class="TITULO">
                  {{
                    t(
                      papel === 'sdr'
                        ? 'RAMON.PAINEL_TIME.COLUNA.LEADS'
                        : 'RAMON.PAINEL_TIME.COLUNA.CONTRATOS'
                    )
                  }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="pessoa in pessoas"
                :key="pessoa.user.id"
                data-testid="painel-linha-pessoa"
                class="border-t border-n-weak"
              >
                <td class="px-3 py-2 text-n-slate-12">
                  {{ pessoa.user.name }}
                </td>
                <td
                  class="px-3 py-2 text-right font-mono tabular-nums text-n-slate-12"
                >
                  {{ pessoa.meta_mes.realizado }}
                  {{ `/ ${pessoa.meta_mes.meta ?? '—'}` }}
                </td>
                <td
                  v-for="chave in COLUNAS[papel]"
                  :key="chave"
                  class="px-3 py-2 text-right font-mono tabular-nums"
                  :class="celula(pessoa, chave).cor"
                >
                  {{ celula(pessoa, chave).texto }}
                </td>
                <td
                  class="px-3 py-2 text-right font-mono tabular-nums text-n-slate-12"
                >
                  {{ pessoa.volume.total }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <p :class="[AVISO, TOM.blue]" class="m-0">
        {{ t('RAMON.PAINEL_TIME.NOTA') }}
      </p>
    </template>
  </PaginaIntranet>
</template>
