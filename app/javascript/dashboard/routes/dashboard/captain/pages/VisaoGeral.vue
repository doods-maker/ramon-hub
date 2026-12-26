<script setup>
// Visão geral da Inteligência (I-VG1–3): a entrada da área. Junta o que o hub
// já grava — aprovações, régua da D7, rascunhos, 1ª resposta, transferências,
// ferramentas, agente Claude, base de conhecimento e o Vigia. Leitura pura;
// cada bloco leva à tela onde se age. IA-09: um período só no topo, com a
// variação contra o período anterior; IA-08: editados e descartados abrem a lista.
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAdmin } from 'dashboard/composables/useAdmin';
import Button from 'dashboard/components-next/button/Button.vue';
import AvisoFalha from 'dashboard/routes/dashboard/ramon/components/AvisoFalha.vue';
import IconeCheio from 'dashboard/routes/dashboard/ramon/components/IconeCheio.vue';
import Variacao from 'dashboard/routes/dashboard/ramon/components/Variacao.vue';
import RamonInteligenciaAPI from 'dashboard/api/ramonInteligencia';
import AssistenteDaBancaAPI from 'dashboard/api/captain/assistenteDaBanca';
import CaptainToolRunsAPI from 'dashboard/api/captainToolRuns';
import {
  CARTAO,
  CARTAO_STATUS,
  CHIP,
  ESQUELETO,
  FILETE,
  FOCO_ANEL,
  RECARREGANDO,
  SEGMENTADO,
  SEGMENTADO_ATIVO,
  SEGMENTADO_BOTAO,
  TEXTO_DESTAQUE,
  TITULO,
  TOM,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { ferramentaInfo } from 'dashboard/routes/dashboard/ramon/helpers/ferramentas';
import VigiaBloco from './VigiaBloco.vue';
import RascunhosIa from './RascunhosIa.vue';
import { aproveitamento, avaliados as contarAvaliados } from './rascunhos';
import { fmtHora } from './execucoes';
import { usePainelAgentes } from 'dashboard/routes/dashboard/ramon/composables/usePainelAgentes';
import PaginaIntranet from 'dashboard/routes/dashboard/ramon/components/PaginaIntranet.vue';

defineOptions({ name: 'CaptainVisaoGeral' });

const { t } = useI18n();
// Esteira de petições (agentes Claude na VPS) mora no Painel dos agentes; aqui só o atalho.
const { url: painelAgentes } = usePainelAgentes();
const router = useRouter();
const { accountScopedRoute } = useAccount();
const { isAdmin } = useAdmin();

// IA-09: o mesmo seletor do Uso e custo; 30 dias era a janela fixa de antes.
const PERIODOS = ['hoje', '7d', '30d', 'mes'];
const periodo = ref('30d');
const visao = ref(null);
const assistentes = ref([]);
const execucoes = ref(null);
const loading = ref(true);
const error = ref(false);
const erroAssistentes = ref(false);
const erroExecucoes = ref(false);
// IA-08: desfecho cuja lista está aberta ('' = nenhuma)
const listaDesfecho = ref('');

// Cada pedido cai sozinho (Astryx: uma parte que falha não derruba a tela): sem a visão, aviso no topo
// (e o que já estava fica); sem ações ou assistentes, só o bloco deles avisa.
const fetchData = async () => {
  loading.value = true;
  error.value = false;
  const [respVisao, respAssistentes, respExecucoes] = await Promise.allSettled([
    RamonInteligenciaAPI.visao({ periodo: periodo.value }),
    AssistenteDaBancaAPI.stats(),
    CaptainToolRunsAPI.list({ periodo: periodo.value }),
  ]);
  if (respVisao.status === 'fulfilled') visao.value = respVisao.value.data;
  else error.value = true;
  erroAssistentes.value = respAssistentes.status === 'rejected';
  if (!erroAssistentes.value)
    assistentes.value = respAssistentes.value.data.payload;
  erroExecucoes.value = respExecucoes.status === 'rejected';
  execucoes.value = erroExecucoes.value ? null : respExecucoes.value.data;
  loading.value = false;
};
onMounted(fetchData);

const trocarPeriodo = valor => {
  if (valor === periodo.value) return;
  periodo.value = valor;
  fetchData();
};
const alternarLista = chave => {
  listaDesfecho.value = listaDesfecho.value === chave ? '' : chave;
};

// <progress> nativo pintado só com Tailwind (sem style).
const BARRA =
  'mt-2 block h-2 w-full appearance-none overflow-hidden rounded-full bg-n-slate-9/10 [&::-webkit-progress-bar]:bg-n-slate-9/10 [&::-webkit-progress-value]:bg-n-blue-9 [&::-moz-progress-bar]:bg-n-blue-9';
const DESFECHOS = [
  { chave: 'igual', tom: TOM.teal },
  { chave: 'editado', tom: TOM.blue },
  { chave: 'descartado', tom: TOM.ruby },
  { chave: 'sem_resposta', tom: TOM.slate },
  { chave: 'pendente', tom: TOM.slate },
];
const LADOS = ['com_ia', 'sem_ia'];
// IA-08: só o que a equipe corrigiu leva à lista
const CLICAVEIS = ['editado', 'descartado'];

const rascunhos = computed(() => visao.value.rascunhos);
const totalRascunhos = computed(() =>
  Object.values(rascunhos.value).reduce((soma, n) => soma + n, 0)
);
const anterior = computed(() => visao.value.anterior ?? null);
// IA-09: enviados sem edição ÷ avaliados, agora e no período anterior (Variacao em pontos)
const taxa = computed(() => aproveitamento(rascunhos.value));
const taxaAnterior = computed(() =>
  anterior.value ? aproveitamento(anterior.value.rascunhos) : null
);
const avaliados = computed(() => contarAvaliados(rascunhos.value));
const resposta = computed(() => visao.value.primeira_resposta);
const transferencias = computed(() => visao.value.transferencias);
const aprovacoes = computed(() => visao.value.aprovacoes);
const agente = computed(() => visao.value.agente);
const caderno = computed(() => visao.value.caderno || []);

const faqsPendentes = computed(() =>
  assistentes.value.reduce((soma, item) => soma + item.faqs_pendentes, 0)
);
const assistenteComPendentes = computed(
  () =>
    [...assistentes.value].sort(
      (a, b) => b.faqs_pendentes - a.faqs_pendentes
    )[0]
);
const temAprovacao = computed(
  () => aprovacoes.value.sugestoes > 0 || faqsPendentes.value > 0
);

const resumoTools = computed(() => execucoes.value?.resumo ?? {});
const topTools = computed(() =>
  Object.entries(resumoTools.value.por_tool || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, total]) => ({
      ...ferramentaInfo(id, execucoes.value?.catalogo),
      total,
    }))
);

const linkExecucoes = status =>
  accountScopedRoute(
    'captain_execucoes_index',
    {},
    status ? { periodo: periodo.value, status } : { periodo: periodo.value }
  );

const ir = (name, params = {}, query = {}) =>
  router.push(accountScopedRoute(name, params, query));
</script>

<template>
  <PaginaIntranet
    :titulo="t('CAPTAIN_RAMON.VISAO_GERAL.TITLE')"
    :subtitulo="t('CAPTAIN_RAMON.VISAO_GERAL.SUBTITLE')"
  >
    <!-- o período é filtro, não ação (7.1) -->
    <template #filtros>
      <!-- IA-09: um período só para a tela toda (o do Uso e custo) -->
      <div
        role="group"
        data-testid="vg-periodos"
        :aria-label="t('INTEL.VISAO_GERAL.PERIODO')"
        :class="SEGMENTADO"
      >
        <button
          v-for="valor in PERIODOS"
          :key="valor"
          type="button"
          :data-testid="`vg-periodo-${valor}`"
          :aria-pressed="periodo === valor"
          class="px-3"
          :class="[
            SEGMENTADO_BOTAO,
            FOCO_ANEL,
            periodo === valor && SEGMENTADO_ATIVO,
          ]"
          @click="trocarPeriodo(valor)"
        >
          {{ t(`IA_USO.PERIODO.${valor}`) }}
        </button>
      </div>
    </template>
    <div>
      <router-link
        v-if="painelAgentes"
        data-testid="vg-painel-agentes"
        :to="accountScopedRoute('ramon_agentes')"
        class="inline-flex items-center gap-1 mb-2 text-xs underline text-n-blue-11"
      >
        <span class="i-lucide-bot size-3.5" />
        {{ t('CAPTAIN_RAMON.VISAO_GERAL.PAINEL_AGENTES') }}
      </router-link>

      <AvisoFalha
        v-if="error"
        data-testid="visao-geral-error"
        class="mt-4"
        :frase="t('CAPTAIN_RAMON.LOAD_ERROR')"
        @tentar="fetchData"
      />
      <div
        v-if="!visao && !error"
        aria-busy="true"
        data-testid="vg-carregando"
        class="grid gap-3 mt-5 lg:grid-cols-2"
      >
        <span v-for="n in 4" :key="n" class="h-36" :class="ESQUELETO" />
      </div>

      <div
        v-if="visao"
        class="grid gap-3 mt-5 lg:grid-cols-2"
        :class="{ [RECARREGANDO]: loading }"
      >
        <!-- I-VG3: aprovações esperando você -->
        <section
          data-testid="vg-aprovacoes"
          :class="[CARTAO_STATUS, temAprovacao ? FILETE.amber : FILETE.teal]"
        >
          <h2 :class="TITULO" class="flex items-center gap-2">
            <IconeCheio cor="ramon-cor-ambar" icone="i-lucide-circle-alert" />
            {{ t('CAPTAIN_RAMON.VISAO_GERAL.APROVACOES.TITULO') }}
          </h2>
          <p v-if="!temAprovacao" class="mt-2 text-sm text-n-slate-11">
            {{ t('CAPTAIN_RAMON.VISAO_GERAL.APROVACOES.NADA') }}
          </p>
          <div v-if="aprovacoes.sugestoes" class="mt-2">
            <p class="text-sm text-n-slate-12">
              {{
                t('CAPTAIN_RAMON.VISAO_GERAL.APROVACOES.SUGESTOES', {
                  n: aprovacoes.sugestoes,
                })
              }}
            </p>
            <div class="flex flex-wrap gap-1.5 mt-1">
              <button
                v-for="(n, tipo) in aprovacoes.sugestoes_por_tipo"
                :key="tipo"
                type="button"
                data-testid="vg-sugestao-tipo"
                class="hover:underline"
                :class="[CHIP, TOM.amber]"
                @click="ir('ramon_index', {}, { sugestoes: tipo })"
              >
                {{
                  t('CAPTAIN_RAMON.VISAO_GERAL.APROVACOES.TIPO_N', {
                    tipo: t(
                      `CAPTAIN_RAMON.VISAO_GERAL.APROVACOES.TIPO.${tipo}`
                    ),
                    n,
                  })
                }}
              </button>
            </div>
            <Button
              class="mt-2"
              size="xs"
              variant="faded"
              color="amber"
              icon="i-lucide-arrow-right"
              :label="t('CAPTAIN_RAMON.VISAO_GERAL.APROVACOES.ABRIR_SUGESTOES')"
              @click="ir('ramon_index', {}, { sugestoes: 'todas' })"
            />
          </div>
          <div v-if="faqsPendentes" class="mt-3">
            <p class="text-sm text-n-slate-12">
              {{
                t('CAPTAIN_RAMON.VISAO_GERAL.APROVACOES.FAQS', {
                  n: faqsPendentes,
                })
              }}
            </p>
            <Button
              class="mt-1"
              size="xs"
              variant="faded"
              color="amber"
              icon="i-lucide-arrow-right"
              :label="t('CAPTAIN_RAMON.VISAO_GERAL.APROVACOES.ABRIR_FAQS')"
              @click="
                ir('captain_assistants_faq_suggestions', {
                  assistantId: assistenteComPendentes.id,
                })
              "
            />
          </div>
        </section>

        <!-- rascunhos da IA: IA-09 o aproveitamento é o número grande (decide a IA sozinha numa etapa) -->
        <section data-testid="vg-rascunhos" :class="CARTAO">
          <h2 :class="TITULO" class="flex items-center gap-2">
            <IconeCheio cor="ramon-cor-roxo" icone="i-lucide-pen-line" />
            {{ t('INTEL.VISAO_GERAL.APROVEITAMENTO') }}
          </h2>
          <p
            data-testid="vg-aproveitamento"
            class="mt-2 font-mono tabular-nums text-n-slate-12"
            :class="TEXTO_DESTAQUE"
          >
            {{
              taxa == null
                ? t('INTEL.VISAO_GERAL.SEM_AVALIADOS')
                : t('INTEL.VISAO_GERAL.PORCENTO', { n: taxa })
            }}
          </p>
          <Variacao
            :atual="taxa"
            :anterior="taxaAnterior"
            unidade="%"
            :periodo="anterior"
            class="mt-1"
          />
          <p class="mt-1 text-xs text-n-slate-10">
            {{
              t('INTEL.VISAO_GERAL.APROVEITAMENTO_AJUDA', {
                n: avaliados,
                total: totalRascunhos,
              })
            }}
          </p>
          <div class="flex flex-wrap gap-1.5 mt-2">
            <template v-for="desfecho in DESFECHOS" :key="desfecho.chave">
              <!-- IA-08: editados e descartados abrem a lista para virar correção -->
              <button
                v-if="CLICAVEIS.includes(desfecho.chave)"
                type="button"
                :data-testid="`vg-desfecho-${desfecho.chave}`"
                :aria-expanded="listaDesfecho === desfecho.chave"
                class="underline-offset-2 hover:underline"
                :class="[
                  CHIP,
                  desfecho.tom,
                  FOCO_ANEL,
                  listaDesfecho === desfecho.chave && 'underline',
                ]"
                @click="alternarLista(desfecho.chave)"
              >
                {{
                  t('CAPTAIN_RAMON.VISAO_GERAL.RASCUNHOS.DESFECHO_N', {
                    desfecho: t(
                      `CAPTAIN_RAMON.VISAO_GERAL.RASCUNHOS.${desfecho.chave}`
                    ),
                    n: rascunhos[desfecho.chave] ?? 0,
                  })
                }}
              </button>
              <span v-else :class="[CHIP, desfecho.tom]">
                {{
                  t('CAPTAIN_RAMON.VISAO_GERAL.RASCUNHOS.DESFECHO_N', {
                    desfecho: t(
                      `CAPTAIN_RAMON.VISAO_GERAL.RASCUNHOS.${desfecho.chave}`
                    ),
                    n: rascunhos[desfecho.chave] ?? 0,
                  })
                }}
              </span>
            </template>
          </div>
        </section>

        <!-- IA-08: a lista do desfecho escolhido, largura cheia logo abaixo -->
        <section
          v-if="listaDesfecho"
          data-testid="vg-lista-rascunhos"
          class="lg:col-span-2"
          :class="CARTAO"
        >
          <div class="flex items-center justify-between gap-2">
            <h2 :class="TITULO" class="flex items-center gap-2">
              <IconeCheio cor="ramon-cor-roxo" icone="i-lucide-pen-line" />
              {{ t(`INTEL.RASCUNHOS.TITULO.${listaDesfecho}`) }}
            </h2>
            <Button
              size="xs"
              variant="ghost"
              color="slate"
              icon="i-lucide-x"
              :aria-label="t('INTEL.RASCUNHOS.FECHAR')"
              :title="t('INTEL.RASCUNHOS.FECHAR')"
              @click="listaDesfecho = ''"
            />
          </div>
          <RascunhosIa
            class="mt-3"
            :desfecho="listaDesfecho"
            :periodo="periodo"
          />
        </section>

        <!-- tempo até a 1ª resposta -->
        <section data-testid="vg-resposta" :class="CARTAO">
          <h2 :class="TITULO" class="flex items-center gap-2">
            <IconeCheio cor="ramon-cor-azul" icone="i-lucide-timer" />
            {{ t('CAPTAIN_RAMON.VISAO_GERAL.RESPOSTA.TITULO') }}
          </h2>
          <div class="grid grid-cols-2 gap-3 mt-2">
            <div v-for="lado in LADOS" :key="lado">
              <p class="text-xs text-n-slate-10">
                {{ t(`CAPTAIN_RAMON.VISAO_GERAL.RESPOSTA.${lado}`) }}
              </p>
              <p
                class="text-2xl font-semibold font-mono tabular-nums text-n-slate-12"
              >
                {{
                  resposta[lado]
                    ? t('CAPTAIN_RAMON.VISAO_GERAL.RESPOSTA.MEDIANA', {
                        min: resposta[lado].mediana_min.toLocaleString('pt-BR'),
                      })
                    : t('CAPTAIN_RAMON.VISAO_GERAL.RESPOSTA.SEM_DADOS')
                }}
              </p>
              <!-- 1ª resposta: menor é melhor -->
              <Variacao
                :atual="resposta[lado]?.mediana_min ?? null"
                :anterior="
                  anterior?.primeira_resposta?.[lado]?.mediana_min ?? null
                "
                :periodo="anterior"
                sentido="max"
              />
              <p class="text-xs text-n-slate-10">
                {{
                  t('CAPTAIN_RAMON.VISAO_GERAL.RESPOSTA.CONVERSAS', {
                    n: resposta[lado]?.conversas ?? 0,
                  })
                }}
              </p>
            </div>
          </div>
          <p class="mt-2 text-xs text-n-slate-10">
            {{ t('CAPTAIN_RAMON.VISAO_GERAL.RESPOSTA.NOTA') }}
          </p>
        </section>

        <!-- transferências pra humano -->
        <section data-testid="vg-transferencias" :class="CARTAO">
          <h2 :class="TITULO" class="flex items-center gap-2">
            <IconeCheio cor="ramon-cor-rosa" icone="i-lucide-hand" />
            {{ t('CAPTAIN_RAMON.VISAO_GERAL.TRANSFERENCIAS.TITULO') }}
          </h2>
          <p
            class="mt-2 text-2xl font-semibold font-mono tabular-nums"
            :class="
              transferencias.total ? 'text-n-slate-12' : 'text-n-slate-10'
            "
          >
            {{ transferencias.total }}
          </p>
          <Variacao
            :atual="transferencias.total"
            :anterior="anterior?.transferencias ?? null"
            :periodo="anterior"
            unidade="n"
            sentido="max"
          />
          <p class="text-xs text-n-slate-10">
            {{ t('CAPTAIN_RAMON.VISAO_GERAL.TRANSFERENCIAS.TOTAL') }}
          </p>
          <div
            v-if="transferencias.conversas.length"
            class="flex flex-wrap gap-1.5 mt-2"
          >
            <button
              v-for="id in transferencias.conversas"
              :key="id"
              type="button"
              class="hover:underline"
              :class="[CHIP, TOM.blue]"
              @click="ir('inbox_conversation', { conversation_id: id })"
            >
              {{
                t('CAPTAIN_RAMON.VISAO_GERAL.TRANSFERENCIAS.CONVERSA', { id })
              }}
            </button>
          </div>
        </section>

        <!-- ferramentas 24h -->
        <section data-testid="vg-ferramentas" :class="CARTAO">
          <h2 :class="TITULO" class="flex items-center gap-2">
            <IconeCheio cor="ramon-cor-verde" icone="i-lucide-blocks" />
            {{ t('CAPTAIN_RAMON.VISAO_GERAL.FERRAMENTAS.TITULO') }}
          </h2>
          <AvisoFalha
            v-if="erroExecucoes"
            class="mt-2"
            :frase="t('INTEL.VISAO_GERAL.FALHA_BLOCO')"
            @tentar="fetchData"
          />
          <!-- Astryx "Números": cada chip leva às Execuções no mesmo período (e só os erros) -->
          <div v-else class="flex flex-wrap gap-1.5 mt-2">
            <router-link
              data-testid="vg-ferramentas-total"
              :to="linkExecucoes()"
              class="hover:underline"
              :class="[CHIP, TOM.slate, FOCO_ANEL]"
            >
              {{
                t('CAPTAIN_RAMON.VISAO_GERAL.FERRAMENTAS.EXECUCOES', {
                  n: resumoTools.total ?? 0,
                })
              }}
            </router-link>
            <router-link
              data-testid="vg-ferramentas-erros"
              :to="linkExecucoes('erro')"
              class="hover:underline"
              :class="[
                CHIP,
                resumoTools.erros ? TOM.ruby : TOM.slate,
                FOCO_ANEL,
              ]"
            >
              {{
                t('CAPTAIN_RAMON.VISAO_GERAL.FERRAMENTAS.ERROS', {
                  n: resumoTools.erros ?? 0,
                })
              }}
            </router-link>
          </div>
          <ul v-if="topTools.length" class="flex flex-col gap-1 mt-2">
            <li
              v-for="tool in topTools"
              :key="tool.id"
              class="flex items-center gap-2 text-sm text-n-slate-12"
            >
              <span class="truncate">{{ tool.title }}</span>
              <span v-if="tool.nivel" :class="[CHIP, tool.tom]">
                {{ t(`CAPTAIN_RAMON.NIVEL.${tool.nivel}`) }}
              </span>
              <span
                class="ml-auto font-mono text-xs tabular-nums text-n-slate-10"
              >
                {{ tool.total }}
              </span>
            </li>
          </ul>
          <p v-else-if="!erroExecucoes" class="mt-2 text-sm text-n-slate-11">
            {{ t('CAPTAIN_RAMON.VISAO_GERAL.FERRAMENTAS.NADA') }}
          </p>
          <Button
            class="mt-2"
            size="xs"
            variant="ghost"
            color="slate"
            icon="i-lucide-arrow-right"
            :label="t('CAPTAIN_RAMON.VISAO_GERAL.FERRAMENTAS.VER')"
            @click="ir('captain_execucoes_index')"
          />
        </section>

        <!-- agente Claude -->
        <section data-testid="vg-agente" :class="CARTAO">
          <h2 :class="TITULO" class="flex items-center gap-2">
            <IconeCheio cor="ramon-cor-ciano" icone="i-lucide-bot" />
            {{ t('CAPTAIN_RAMON.VISAO_GERAL.AGENTE.TITULO') }}
          </h2>
          <p class="mt-2 text-sm text-n-slate-12">
            {{
              t('CAPTAIN_RAMON.VISAO_GERAL.AGENTE.HOJE', {
                n: agente.hoje,
                teto: agente.teto,
              })
            }}
          </p>
          <progress :class="BARRA" :value="agente.hoje" :max="agente.teto" />
          <span
            v-if="agente.problemas_hoje"
            class="mt-2"
            :class="[CHIP, TOM.ruby]"
          >
            {{
              t('CAPTAIN_RAMON.VISAO_GERAL.AGENTE.PROBLEMAS', {
                n: agente.problemas_hoje,
              })
            }}
          </span>
          <p class="mt-2 text-xs text-n-slate-10">
            {{
              agente.ultima_em
                ? t('CAPTAIN_RAMON.VISAO_GERAL.AGENTE.ULTIMA', {
                    quando: fmtHora(agente.ultima_em),
                  })
                : t('CAPTAIN_RAMON.VISAO_GERAL.AGENTE.NUNCA')
            }}
          </p>
          <Button
            class="mt-2"
            size="xs"
            variant="ghost"
            color="slate"
            icon="i-lucide-arrow-right"
            data-testid="vg-agente-trilha"
            :label="t('INTEL.VISAO_GERAL.VER_TRILHA')"
            @click="ir('captain_execucoes_index', {}, { aba: 'agente' })"
          />
        </section>

        <!-- base de conhecimento -->
        <section data-testid="vg-base" :class="CARTAO">
          <h2 :class="TITULO" class="flex items-center gap-2">
            <IconeCheio cor="ramon-cor-azul" icone="i-lucide-book-open" />
            {{ t('CAPTAIN_RAMON.VISAO_GERAL.BASE.TITULO') }}
          </h2>
          <AvisoFalha
            v-if="erroAssistentes"
            class="mt-2"
            :frase="t('INTEL.VISAO_GERAL.FALHA_BLOCO')"
            @tentar="fetchData"
          />
          <ul v-else class="flex flex-col gap-2 mt-2 list-none">
            <li v-for="assistente in assistentes" :key="assistente.id">
              <p class="text-sm font-medium text-n-slate-12">
                {{ assistente.name }}
              </p>
              <div class="flex flex-wrap gap-1.5 mt-1">
                <!-- Skills é tela de admin (IA-03): para o agente o chip só informa. -->
                <button
                  type="button"
                  class="enabled:hover:underline disabled:cursor-default"
                  :class="[CHIP, TOM.slate]"
                  :disabled="!isAdmin"
                  @click="
                    ir('captain_assistants_scenarios_index', {
                      assistantId: assistente.id,
                    })
                  "
                >
                  {{
                    t('CAPTAIN_RAMON.ASSISTENTES.SKILLS', {
                      n: assistente.skills_ativas,
                    })
                  }}
                </button>
                <button
                  type="button"
                  class="hover:underline"
                  :class="[CHIP, TOM.slate]"
                  @click="
                    ir('captain_assistants_responses_index', {
                      assistantId: assistente.id,
                    })
                  "
                >
                  {{
                    t('CAPTAIN_RAMON.ASSISTENTES.FAQS', {
                      n: assistente.faqs_aprovadas,
                    })
                  }}
                </button>
                <span
                  v-if="assistente.faqs_pendentes"
                  :class="[CHIP, TOM.amber]"
                >
                  {{
                    t('CAPTAIN_RAMON.ASSISTENTES.FAQS_PENDENTES', {
                      n: assistente.faqs_pendentes,
                    })
                  }}
                </span>
              </div>
            </li>
          </ul>
        </section>

        <!-- I-X6: caderno de provas (última rodada concluída por assistente).
             Largura cheia, assistentes lado a lado: é o 9º cartão da grade e
             sozinho na coluna deixava um buraco à direita. -->
        <section
          data-testid="vg-caderno"
          class="lg:col-span-2"
          :class="[CARTAO]"
        >
          <h2 :class="TITULO" class="flex items-center gap-2">
            <IconeCheio cor="ramon-cor-ambar" icone="i-lucide-notebook-pen" />
            {{ t('INTEL.VISAO_GERAL.CADERNO.TITULO') }}
          </h2>
          <p v-if="!caderno.length" class="mt-2 text-sm text-n-slate-10">
            {{ t('INTEL.VISAO_GERAL.CADERNO.NUNCA') }}
          </p>
          <ul v-else class="grid gap-2 mt-2 list-none lg:grid-cols-2">
            <li
              v-for="item in caderno"
              :key="item.assistant_id"
              data-testid="vg-caderno-linha"
            >
              <div class="flex flex-wrap items-center gap-2">
                <span
                  :class="[
                    CHIP,
                    item.passou === item.total ? TOM.teal : TOM.ruby,
                  ]"
                >
                  {{
                    t('INTEL.VISAO_GERAL.CADERNO.LINHA', {
                      nome: item.nome,
                      n: item.passou,
                      total: item.total,
                    })
                  }}
                </span>
                <Button
                  v-if="isAdmin"
                  size="xs"
                  variant="ghost"
                  color="slate"
                  icon="i-lucide-arrow-right"
                  :label="t('INTEL.VISAO_GERAL.CADERNO.ABRIR')"
                  @click="
                    ir('captain_assistants_casos_teste_index', {
                      assistantId: item.assistant_id,
                    })
                  "
                />
              </div>
              <p class="mt-1 text-xs text-n-slate-10">
                {{
                  t('INTEL.VISAO_GERAL.CADERNO.QUANDO', {
                    quando: fmtHora(item.em * 1000),
                  })
                }}
              </p>
            </li>
          </ul>
        </section>

        <VigiaBloco class="lg:col-span-2" />
      </div>
    </div>
  </PaginaIntranet>
</template>
