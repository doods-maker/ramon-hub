<script setup>
// Como a IA atende (Inteligência, só admin): o Perfil da IA do padrão do escritório, de cada tese e de cada
// caixa sem tese — perfil pronto, Marcador na Trilha, Permissões e Gatilhos por Etapa (spec 2026-10-17).
// Tudo é rascunho na tela até "Salvar alterações", que manda só os alvos mudados (cfg inteiro; null = segue o padrão).
// Números por Etapa com o "Passar pra Sozinha?" e "Testar este perfil" (abre o Testar com o cfg da tela, não salvo).
// Avisos de dependência (âmbar, do que está salvo) e o Histórico = Registro de ações filtrado no tipo ia.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import { useStore } from 'dashboard/composables/store';
import Button from 'dashboard/components-next/button/Button.vue';
import AvisoFalha from 'dashboard/routes/dashboard/ramon/components/AvisoFalha.vue';
import EsqueletoLinhas from 'dashboard/routes/dashboard/ramon/components/EsqueletoLinhas.vue';
import ConfirmModal from 'dashboard/routes/dashboard/ramon/components/ConfirmModal.vue';
import { useConfirmarSaida } from 'dashboard/routes/dashboard/ramon/composables/useConfirmarSaida';
import RamonIaAtendimentoAPI from 'dashboard/api/ramonIaAtendimento';
import {
  AVISO,
  CHIP,
  ESQUELETO,
  ITEM_MENU,
  ITEM_MENU_ALTO,
  TEXTO_META,
  TOM,
  TEXTO_UI,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import {
  COR_DO_ESTADO,
  TOM_DO_ESTADO,
  ajustes,
  baseDe,
  efetivo,
  estadoDaEtapa,
  guardarTela,
  limitesParaComparar,
  marcadorDe,
  marcadorDepoisDe,
  paraGravar,
  retomarTela,
  rotaDoAviso,
} from 'dashboard/routes/dashboard/ramon/helpers/perfilIa';
import ListaAlvos from './comoIaAtende/ListaAlvos.vue';
import Trilha from './comoIaAtende/Trilha.vue';
import LimitesDaEtapa from './comoIaAtende/LimitesDaEtapa.vue';
import LimitesGerais from './comoIaAtende/LimitesGerais.vue';
import AssistentePorEtapa from './comoIaAtende/AssistentePorEtapa.vue';
import NumerosDaEtapa from './comoIaAtende/NumerosDaEtapa.vue';
import PaginaIntranet from 'dashboard/routes/dashboard/ramon/components/PaginaIntranet.vue';

defineOptions({ name: 'CaptainComoIaAtende' });

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const K = 'RAMON.COMO_IA';
const PERFIS = ['cautelosa', 'equilibrada', 'acelerada'];

const dados = ref(null);
const erro = ref(false);
const salvando = ref(false);
// alvo ('padrao' | 'tese:<id>' | 'caixa:<id>') → cfg | null (segue o padrão): o do servidor e o da tela
const salvos = ref({});
const cfgs = ref({});
// limites gerais do escritório (só no Padrão): o do servidor e o da tela
const limitesSalvos = ref(null);
const limites = ref(null);
const alvoId = ref('padrao');
const etapaSel = ref('');
// IA-06: "Quem atende nas etapas de ganho" no mesmo rascunho e no mesmo PATCH (id da etapa → assistente ou null).
const assistentesEtapa = ref({});
const store = useStore();

const copia = valor => JSON.parse(JSON.stringify(valor));
const aplicar = corpo => {
  dados.value = corpo;
  salvos.value = {
    padrao: corpo.padrao,
    ...Object.fromEntries(corpo.teses.map(x => [`tese:${x.id}`, x.cfg])),
    ...Object.fromEntries(corpo.caixas.map(x => [`caixa:${x.id}`, x.cfg])),
  };
  cfgs.value = copia(salvos.value);
  limitesSalvos.value = corpo.limites;
  limites.value = copia(corpo.limites);
  if (!etapaSel.value) etapaSel.value = corpo.etapas[0]?.chave ?? '';
};

const carregar = async () => {
  erro.value = false;
  try {
    const { data } = await RamonIaAtendimentoAPI.get();
    aplicar(data);
    // volta do "Testar este perfil": o que não foi salvo reaparece
    const volta = retomarTela();
    if (volta) {
      Object.assign(cfgs.value, volta.cfgs);
      if (volta.limites) limites.value = volta.limites;
      alvoId.value = volta.alvoId;
      etapaSel.value = volta.etapaSel;
    }
    if (route.query.alvo in cfgs.value) alvoId.value = route.query.alvo;
  } catch (e) {
    erro.value = true;
  }
};

const prontos = computed(() => dados.value.prontos);
const etapas = computed(() => dados.value.etapas);
// Etapas de ganho que a IA conduz (Documentos): fora da Trilha, sempre Sozinha, com gatilhos próprios.
const conduzidas = computed(() => dados.value.conduzidas ?? []);
// Trilha + conduzidas: onde há gatilhos (ajustes, mudanças e o que vai no PATCH).
const comGatilhos = computed(() => [...etapas.value, ...conduzidas.value]);
const cfgDe = id => cfgs.value[id] ?? cfgs.value.padrao;
const nomePerfil = base => t(`${K}.PERFIS.${base}.NOME`);
const miniDe = cfg => {
  const marcador = marcadorDe(cfg, prontos.value, etapas.value);
  return etapas.value.map(e => estadoDaEtapa(e.chave, marcador, etapas.value));
};
const nAjustes = cfg => ajustes(cfg, prontos.value, comGatilhos.value);
const comAjustes = (cfg, chave) => {
  const n = nAjustes(cfg);
  if (!n) return nomePerfil(baseDe(cfg));
  return t(`${K}.${chave}${n === 1 ? '_UM' : ''}`, {
    perfil: nomePerfil(baseDe(cfg)),
    n,
  });
};

const alvos = computed(() =>
  [
    { id: 'padrao', tipo: 'padrao', nome: t(`${K}.PADRAO`) },
    ...dados.value.teses.map(x => ({
      id: `tese:${x.id}`,
      tipo: 'tese',
      nome: x.nome,
    })),
    ...dados.value.caixas.map(x => ({
      id: `caixa:${x.id}`,
      tipo: 'caixa',
      nome: x.nome,
    })),
  ].map(alvo => {
    const segue = cfgs.value[alvo.id] === null;
    const cfg = cfgDe(alvo.id);
    return {
      ...alvo,
      estado: segue ? t(`${K}.LISTA.SEGUE`) : comAjustes(cfg, 'LISTA.AJUSTES'),
      personalizado: !segue && nAjustes(cfg) > 0,
      mini: miniDe(cfg),
    };
  })
);

const atual = computed(() => alvos.value.find(a => a.id === alvoId.value));
const segue = computed(() => cfgs.value[alvoId.value] === null);
const cfgAtual = computed(() => cfgDe(alvoId.value));
const base = computed(() => baseDe(cfgAtual.value));
const ajustesAtuais = computed(() => nAjustes(cfgAtual.value));
const selo = computed(() =>
  ajustesAtuais.value
    ? comAjustes(cfgAtual.value, 'SELO.PERSONALIZADO')
    : t(`${K}.SELO.PERFIL`, { perfil: nomePerfil(base.value) })
);
const marcadorAtual = computed(() =>
  marcadorDe(cfgAtual.value, prontos.value, etapas.value)
);
const etapaAtual = computed(() =>
  comGatilhos.value.find(e => e.chave === etapaSel.value)
);

// Mudou = o que a IA faria (ou o "segue o padrão") é outro que o salvo.
// Gatilhos em ordem fixa: tirar e pôr de volta um gatilho não é mudança.
const chave = cfg => {
  if (!cfg) return 'null';
  const ef = efetivo(cfg, prontos.value, comGatilhos.value);
  return JSON.stringify({
    ...ef,
    gatilhos: Object.fromEntries(
      Object.entries(ef.gatilhos).map(([e, lista]) => [e, [...lista].sort()])
    ),
  });
};
const mudados = computed(() =>
  dados.value
    ? Object.keys(cfgs.value).filter(
        id => chave(cfgs.value[id]) !== chave(salvos.value[id])
      )
    : []
);
const limitesMudaram = computed(
  () =>
    !!limites.value &&
    JSON.stringify(limitesParaComparar(limites.value)) !==
      JSON.stringify(limitesParaComparar(limitesSalvos.value))
);
const nMudancas = computed(
  () =>
    mudados.value.length +
    (limitesMudaram.value ? 1 : 0) +
    Object.keys(assistentesEtapa.value).length
);
const naoSalvas = computed(() =>
  nMudancas.value === 1
    ? t(`${K}.NAO_SALVAS_UMA`)
    : t(`${K}.NAO_SALVAS`, { n: nMudancas.value })
);

const definir = cfg => {
  cfgs.value[alvoId.value] = cfg;
};
const editar = muda => muda(cfgs.value[alvoId.value]);
const escolherPerfil = k => definir({ base: k });
const desfazer = () => definir({ base: base.value });
const personalizar = () => definir(copia(cfgs.value.padrao));
const voltarAoPadrao = () => definir(null);
const mudarMarcador = marcador =>
  editar(cfg => {
    cfg.marcador = marcador;
  });
const mudarPermissao = (acao, valor) =>
  editar(cfg => {
    cfg.permissoes = { ...cfg.permissoes, [acao]: valor };
  });
const mudarGatilhos = (etapa, lista) =>
  editar(cfg => {
    cfg.gatilhos = { ...cfg.gatilhos, [etapa]: lista };
  });

// Números da Etapa selecionada (só deste alvo); a sugestão some se a Etapa já está Sozinha na tela.
const numerosDaEtapa = computed(
  () => dados.value.numeros?.[alvoId.value]?.[etapaSel.value] ?? null
);
const sugerirSozinha = computed(
  () =>
    !segue.value &&
    !!numerosDaEtapa.value?.sugerir_sozinha &&
    estadoDaEtapa(etapaSel.value, marcadorAtual.value, etapas.value) ===
      'rascunho'
);
// Avisos do alvo (Ramon::PerfilIa::Avisos): os da ação vão na linha dela (LimitesDaEtapa); os do alvo todo, no topo.
const avisos = computed(() =>
  (dados.value.avisos?.[alvoId.value] ?? []).map(aviso => {
    const destino = rotaDoAviso(aviso, alvoId.value);
    return {
      ...aviso,
      rota: { ...destino, params: { ...route.params, ...destino.params } },
    };
  })
);
const avisosDoAlvo = computed(() => avisos.value.filter(a => !a.acao));
const avisosDasAcoes = computed(() => avisos.value.filter(a => a.acao));
const abrirHistorico = () =>
  router.push({
    name: 'ramon_registro_acoes',
    params: { ...route.params },
    query: { tipo: 'ia' },
  });

const passarSozinha = () =>
  mudarMarcador(marcadorDepoisDe(etapaSel.value, etapas.value));

// Testar: caixa → o assistente dela; tese → o da caixa da tese (o servidor já cai no global); padrão → o da 1ª
// caixa com IA. Nenhum = botão desligado.
const assistenteDoTeste = computed(() => {
  if (!dados.value) return null;
  const { tipo } = atual.value;
  if (tipo === 'padrao') return dados.value.assistente_id ?? null;
  const lista = tipo === 'tese' ? dados.value.teses : dados.value.caixas;
  const linha = lista.find(x => `${tipo}:${x.id}` === alvoId.value);
  return linha?.assistente_id ?? null;
});
let indoTestar = false;
const testar = () => {
  // só o que mudou: o resto volta do servidor
  guardarTela({
    cfgs: Object.fromEntries(mudados.value.map(id => [id, cfgs.value[id]])),
    limites: limitesMudaram.value ? limites.value : null,
    alvoId: alvoId.value,
    etapaSel: etapaSel.value,
  });
  indoTestar = true;
  const [tipo, numero] = alvoId.value.split(':');
  // navegação abortada/falha (outro guard, erro): fica na tela — o guard de saída volta a valer e nada fica guardado
  const desistir = () => {
    indoTestar = false;
    retomarTela();
  };
  router
    .push({
      name: 'captain_assistants_playground_index',
      params: { ...route.params, assistantId: assistenteDoTeste.value },
      state: {
        perfilTeste: copia(paraGravar(cfgAtual.value, comGatilhos.value)),
        thesisId: tipo === 'tese' ? Number(numero) : null,
      },
    })
    .then(falha => falha && desistir())
    .catch(desistir);
};

const salvar = async () => {
  const corpo = {};
  mudados.value.forEach(id => {
    const cfg = paraGravar(cfgs.value[id], comGatilhos.value);
    if (id === 'padrao') {
      corpo.padrao = cfg;
      return;
    }
    const [tipo, numero] = id.split(':');
    const secao = tipo === 'tese' ? 'teses' : 'caixas';
    corpo[secao] = { ...corpo[secao], [numero]: cfg };
  });
  if (limitesMudaram.value) {
    const {
      agente_dia: _somenteLeitura,
      retomadas_no_fluxo: _tambem,
      ...editaveis
    } = limites.value;
    corpo.limites = editaveis;
  }
  // IA-06: as etapas vão no mesmo PATCH (uma transação no servidor: tudo ou nada)
  const etapasMudaram = Object.keys(assistentesEtapa.value).length > 0;
  if (etapasMudaram) corpo.etapas = assistentesEtapa.value;
  salvando.value = true;
  try {
    const { data } = await RamonIaAtendimentoAPI.salvar(corpo);
    aplicar(data);
    if (etapasMudaram) {
      assistentesEtapa.value = {};
      store.dispatch('leadConfig/get');
    }
    useAlert(t(`${K}.SALVO`));
  } catch (e) {
    useAlert(e?.response?.data?.error || t(`${K}.ERRO_SALVAR`));
  } finally {
    salvando.value = false;
  }
};

const avisarSaida = e => {
  if (!nMudancas.value) return;
  e.preventDefault();
  e.returnValue = '';
};
onMounted(() => {
  window.addEventListener('beforeunload', avisarSaida);
  carregar();
});
onBeforeUnmount(() => window.removeEventListener('beforeunload', avisarSaida));
// Sair com alteração não salva pergunta na janela do kit. Indo ao Testar o
// não salvo fica guardado (guardarTela): sem pergunta.
const { perguntandoSaida, responderSaida } = useConfirmarSaida(
  () => !indoTestar && nMudancas.value > 0
);
</script>

<template>
  <PaginaIntranet
    :titulo="t(`${K}.TITULO`)"
    :sobrescrito="t(`${K}.INTELIGENCIA`)"
    largura="quadro"
  >
    <template #acoes>
      <span
        v-if="nMudancas"
        data-testid="nao-salvas"
        class="text-xs text-n-slate-10"
      >
        {{ naoSalvas }}
      </span>
      <Button
        size="sm"
        icon="i-lucide-check"
        :label="t(`${K}.SALVAR`)"
        :disabled="!nMudancas || salvando"
        :is-loading="salvando"
        data-testid="salvar"
        @click="salvar"
      />
    </template>
    <!-- 7.1: Salvar é a ação; Histórico e Testar vão para o "⋯" -->
    <template v-if="dados" #menu>
      <button
        type="button"
        role="menuitem"
        data-testid="historico"
        :class="ITEM_MENU"
        @click="abrirHistorico"
      >
        <span class="i-lucide-history size-4 shrink-0 text-n-slate-11" />
        {{ t(`${K}.HISTORICO`) }}
      </button>
      <!-- Sem IA: segue focável (aria-disabled) e o motivo fica escrito no item; dica no
           :title nunca chega ao teclado. -->
      <button
        v-if="assistenteDoTeste"
        type="button"
        role="menuitem"
        data-testid="testar-perfil"
        :class="ITEM_MENU"
        :title="t(`${K}.TESTAR.DICA`)"
        @click="testar"
      >
        <span class="i-lucide-flask-conical size-4 shrink-0 text-n-slate-11" />
        {{ t(`${K}.TESTAR.BOTAO`) }}
      </button>
      <button
        v-else
        type="button"
        role="menuitem"
        data-testid="testar-perfil"
        aria-disabled="true"
        aria-describedby="testar-perfil-motivo"
        :class="ITEM_MENU_ALTO"
        @click.stop
      >
        <span
          class="i-lucide-flask-conical mt-0.5 size-4 shrink-0 text-n-slate-10"
        />
        <span class="flex min-w-0 flex-col">
          {{ t(`${K}.TESTAR.BOTAO`) }}
          <span
            id="testar-perfil-motivo"
            data-testid="testar-perfil-motivo"
            :class="TEXTO_META"
          >
            {{ t(`${K}.TESTAR.SEM_IA`) }}
          </span>
        </span>
      </button>
    </template>

    <AvisoFalha
      v-if="erro"
      class="m-4"
      :frase="t(`${K}.ERRO`)"
      @tentar="carregar"
    />
    <!-- Carregando: esqueleto com a forma da lista de alvos e do detalhe (7.2) -->
    <div
      v-else-if="!dados"
      data-testid="como-ia-carregando"
      aria-busy="true"
      class="flex flex-1 min-h-0 flex-col md:flex-row"
    >
      <div class="flex flex-col gap-2 border-n-weak p-3 md:w-64 md:border-e">
        <EsqueletoLinhas :n="5" :apoio="false" />
      </div>
      <div class="flex flex-1 flex-col gap-3 px-6 pt-6">
        <span :class="ESQUELETO" class="h-3 w-24" />
        <span :class="ESQUELETO" class="h-6 w-56" />
        <span
          :class="ESQUELETO"
          class="mt-4 h-20 w-full max-w-4xl !rounded-xl"
        />
        <span :class="ESQUELETO" class="h-40 w-full max-w-4xl !rounded-xl" />
      </div>
    </div>

    <!-- lista de alvos + detalhe de borda a borda (largura="quadro") -->
    <div
      v-else
      class="flex flex-col flex-1 min-h-0 overflow-y-auto md:flex-row md:overflow-hidden"
    >
      <ListaAlvos v-model="alvoId" :alvos="alvos" />

      <main class="flex-1 min-w-0 md:overflow-y-auto">
        <div class="w-full max-w-4xl px-6 pt-6 pb-16 lg:px-9">
          <div class="flex items-start gap-4">
            <div class="flex-1 min-w-0">
              <p class="text-xs text-n-slate-10">
                {{ t(`${K}.TIPO.${atual.tipo}`) }}
              </p>
              <h2
                data-testid="alvo-nome"
                class="text-base font-semibold leading-6 text-n-slate-12"
              >
                {{ atual.nome }}
              </h2>
              <div
                class="flex flex-wrap items-center gap-2 mt-2 text-n-slate-11"
                :class="TEXTO_UI"
              >
                <span v-if="atual.tipo === 'padrao'">
                  {{ t(`${K}.VALE_TUDO`) }}
                </span>
                <template v-if="!segue">
                  <span
                    data-testid="selo"
                    :class="[CHIP, ajustesAtuais ? TOM.blue : TOM.slate]"
                  >
                    <span
                      v-if="ajustesAtuais"
                      class="i-lucide-sliders-horizontal size-3"
                      aria-hidden="true"
                    />
                    {{ selo }}
                  </span>
                  <button
                    v-if="ajustesAtuais"
                    type="button"
                    data-testid="desfazer"
                    class="font-medium text-n-blue-11 hover:underline"
                    @click="desfazer"
                  >
                    {{ t(`${K}.DESFAZER`) }}
                  </button>
                </template>
              </div>
            </div>
            <Button
              v-if="atual.tipo !== 'padrao' && !segue"
              size="sm"
              variant="outline"
              color="slate"
              icon="i-lucide-undo-2"
              :label="t(`${K}.VOLTAR_PADRAO`)"
              data-testid="voltar-padrao"
              @click="voltarAoPadrao"
            />
          </div>

          <p
            v-for="aviso in avisosDoAlvo"
            :key="aviso.tipo"
            data-testid="aviso-alvo"
            class="flex flex-wrap items-center gap-2 mt-4"
            :class="[AVISO, TOM.amber]"
          >
            <span
              class="i-lucide-triangle-alert size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span class="flex-1 min-w-0">
              {{ t(`${K}.AVISOS.${aviso.tipo}`) }}
            </span>
            <router-link :to="aviso.rota" class="font-medium hover:underline">
              {{ t(`${K}.AVISOS.LINK.${aviso.link}`) }}
            </router-link>
          </p>

          <div
            v-if="segue"
            data-testid="herda"
            class="flex flex-wrap items-center gap-3 px-3.5 py-3 mt-4 text-[13px] rounded-xl"
            :class="TOM.blue"
          >
            <span
              class="i-lucide-git-branch size-4 shrink-0"
              aria-hidden="true"
            />
            <span class="flex-1 min-w-0 text-n-slate-12">
              {{
                t(`${K}.HERDA.${atual.tipo}`, {
                  perfil: nomePerfil(baseDe(cfgs.padrao)),
                })
              }}
            </span>
            <Button
              size="sm"
              variant="faded"
              icon="i-lucide-pencil"
              :label="t(`${K}.PERSONALIZAR`)"
              data-testid="personalizar"
              @click="personalizar"
            />
          </div>

          <section class="mt-7" :class="{ 'opacity-50': segue }">
            <div class="flex flex-wrap items-baseline gap-2.5 mb-2.5">
              <h3 class="text-sm font-semibold text-n-slate-12">
                {{ t(`${K}.PERFIL.TITULO`) }}
              </h3>
              <span class="text-n-slate-10" :class="TEXTO_UI">
                {{ t(`${K}.PERFIL.DICA`) }}
              </span>
            </div>
            <div class="grid gap-2.5 md:grid-cols-3">
              <button
                v-for="k in PERFIS"
                :key="k"
                type="button"
                :data-testid="`perfil-${k}`"
                :disabled="segue"
                :aria-pressed="k === base"
                class="flex flex-col gap-1.5 p-3 text-left border border-solid rounded-xl disabled:cursor-not-allowed"
                :class="
                  k === base
                    ? 'border-n-blue-9 bg-n-blue-9/[0.08] ring-1 ring-inset ring-n-blue-9'
                    : 'border-n-weak hover:border-n-slate-6 hover:bg-n-alpha-2'
                "
                @click="escolherPerfil(k)"
              >
                <span
                  class="flex items-center gap-2 text-sm font-semibold text-n-slate-12"
                >
                  {{ nomePerfil(k) }}
                  <span
                    v-if="k === 'equilibrada'"
                    class="ml-auto"
                    :class="[CHIP, TOM.blue]"
                  >
                    {{ t(`${K}.PERFIL.RECOMENDADO`) }}
                  </span>
                </span>
                <span class="text-n-slate-11" :class="TEXTO_UI">
                  {{ t(`${K}.PERFIS.${k}.DESCRICAO`) }}
                </span>
                <span class="flex gap-0.5 mt-1" aria-hidden="true">
                  <span
                    v-for="(estado, i) in miniDe({ base: k })"
                    :key="i"
                    class="flex-1 h-1 rounded-sm"
                    :class="COR_DO_ESTADO[estado]"
                  />
                </span>
              </button>
            </div>
          </section>

          <section class="mt-7" :class="{ 'opacity-50': segue }">
            <div class="flex flex-wrap items-baseline gap-2.5 mb-2.5">
              <h3 class="text-sm font-semibold text-n-slate-12">
                {{ t(`${K}.TRILHA.TITULO`) }}
              </h3>
              <span class="text-n-slate-10" :class="TEXTO_UI">
                {{ t(`${K}.TRILHA.DICA`) }}
              </span>
            </div>
            <Trilha
              v-model:selecionada="etapaSel"
              :etapas="etapas"
              :marcador="marcadorAtual"
              :travada="segue"
              @update:marcador="mudarMarcador"
            />
            <div v-if="conduzidas.length" class="flex flex-wrap gap-2 mt-3">
              <button
                v-for="e in conduzidas"
                :key="e.chave"
                type="button"
                :data-testid="`etapa-${e.chave}`"
                :aria-pressed="e.chave === etapaSel"
                class="flex flex-col items-start gap-1.5 rounded-xl border border-solid px-3 py-2 text-left"
                :class="
                  e.chave === etapaSel
                    ? 'border-n-slate-12'
                    : 'border-n-weak hover:border-n-slate-8'
                "
                @click="etapaSel = e.chave"
              >
                <span class="text-[13px] font-medium text-n-slate-12">
                  {{ e.nome }}
                </span>
                <span :class="[CHIP, TOM_DO_ESTADO.sozinha]">
                  <span class="size-1.5 rounded-full bg-current" />
                  {{ t(`${K}.ESTADO.sozinha`) }}
                </span>
                <span class="text-[12px] text-n-slate-10">
                  {{ t(`${K}.TRILHA.CONDUZIDA`) }}
                </span>
              </button>
            </div>
          </section>

          <section
            v-if="etapaAtual"
            class="mt-7"
            :class="{ 'opacity-50': segue }"
          >
            <LimitesDaEtapa
              :etapa="etapaAtual"
              :cfg="cfgAtual"
              :dados="dados"
              :travado="segue"
              :avisos="avisosDasAcoes"
              @permissao="mudarPermissao"
              @gatilhos="mudarGatilhos"
            />
            <NumerosDaEtapa
              :etapa="etapaAtual"
              :numeros="numerosDaEtapa"
              :sugerir="sugerirSozinha"
              :segue="segue"
              @sozinha="passarSozinha"
            />
          </section>

          <section v-if="alvoId === 'padrao' && limites" class="mt-9">
            <LimitesGerais v-model="limites" />
          </section>
          <section v-if="alvoId === 'padrao'" class="mt-9">
            <AssistentePorEtapa v-model="assistentesEtapa" />
          </section>
        </div>
      </main>
    </div>
    <ConfirmModal
      v-if="perguntandoSaida"
      data-testid="sair-sem-salvar"
      :title="t(`${K}.SAIR_TITULO`)"
      :message="t(`${K}.SAIR`)"
      :confirm-label="t(`${K}.SAIR_ACAO`)"
      :cancel-label="t(`${K}.SAIR_FICAR`)"
      @confirm="responderSaida(true)"
      @cancel="responderSaida(false)"
    />
  </PaginaIntranet>
</template>
