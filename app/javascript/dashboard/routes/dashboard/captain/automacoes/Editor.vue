<script setup>
// Editor de um fluxo (B2, mockup tela 2): cabeçalho 52 (chave Ativa, Versões,
// Testar, indicador Salvo, Publicar vN), quadro vertical, paleta e painel do passo.
// Sem passo selecionado, o painel mostra as execuções recentes do fluxo.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { onClickOutside } from '@vueuse/core';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAlert } from 'dashboard/composables';
import { useKeyboardEvents } from 'dashboard/composables/useKeyboardEvents';
import { haJanelaAberta } from 'dashboard/routes/dashboard/ramon/components/Janela.vue';
import { oferecerDesfazer } from 'dashboard/routes/dashboard/ramon/components/AvisoDesfazer.vue';
import { useMapGetter, useStore } from 'dashboard/composables/store';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonFluxosAPI from 'dashboard/api/ramonFluxos';
import {
  ATALHO,
  AVISO,
  CHIP,
  CHIP_20,
  CHIP_NEUTRO,
  FOCO_ANEL,
  MENU,
  TEXTO_META,
  TEXTO_TITULO,
  TOM,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import {
  adicionarPasso,
  duplicarPasso,
  estadoDaChave,
  gatilhoInfo,
  idDoErro,
  inserirNaSeta,
  ligar,
  podarSetas,
  quando,
  resumoDaExecucao,
  tituloDoPasso,
  trocarConfig,
} from './fluxo';
import { useFluxoEditor } from './useFluxoEditor';
import Chave from './Chave.vue';
import Quadro from './Quadro.vue';
import Paleta from './Paleta.vue';
import PainelPasso from './PainelPasso.vue';
import TestarComLead from './TestarComLead.vue';
import FichaSistema from './FichaSistema.vue';

defineOptions({ name: 'CaptainAutomacaoEditor' });

const K = 'CAPTAIN_RAMON.FLUXOS';
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const store = useStore();
const { accountScopedRoute } = useAccount();
const etapas = useMapGetter('leadConfig/getStages');
const pessoas = useMapGetter('agents/getAgents');
const teses = useMapGetter('theses/getTheses');

const {
  fluxo,
  nodes,
  edges,
  sujo,
  estadoSalvo,
  estadoRascunho,
  errosFront,
  errosServidor,
  mostrarErros,
  nosComErro,
  carregar,
  salvar,
  atualizar,
  publicar,
  ensaiar,
  rodar,
  podeDesfazer,
  desfazer,
  podeRefazer,
  refazer,
  voltarPublicada,
} = useFluxoEditor({
  // IA-05: passo ou seta apagada (Delete ou menu) volta pelo aviso ou pelo Ctrl+Z
  aoApagar: tipo =>
    oferecerDesfazer(
      t(`${K}.EDITOR.${tipo === 'seta' ? 'SETA_APAGADA' : 'PASSO_APAGADO'}`),
      () => desfazer()
    ),
});

const quadro = ref(null);
const selecionado = ref(null);
const paleta = ref(false);
const setaInserir = ref(null); // "+" no meio de uma seta: a paleta insere ali
const entrou = ref(null); // passo recém-criado (animação de entrada)
const versoesAbertas = ref(false);
const versoesRef = ref(null);
const testando = ref(false);
const ocupadoTeste = ref(false);
const errosTeste = ref([]);
const execucoes = ref([]);
const publicando = ref(false);
onClickOutside(versoesRef, () => {
  versoesAbertas.value = false;
});

const fluxoId = computed(() => Number(route.params.fluxoId));
const carregarExecucoes = async () => {
  const { data } = await RamonFluxosAPI.execucoes(fluxoId.value);
  execucoes.value = data.payload.slice(0, 20);
};

// Não perde a última edição: avisa ao fechar a aba e salva ao sair da tela.
const avisarSaida = e => {
  if (sujo.value) e.preventDefault();
};
const erroCarga = ref(false);
const abrirFluxo = async () => {
  erroCarga.value = false;
  try {
    await carregar(fluxoId.value);
  } catch (e) {
    erroCarga.value = true;
    return;
  }
  carregarExecucoes();
};
onMounted(() => {
  window.addEventListener('beforeunload', avisarSaida);
  if (!etapas.value.length) store.dispatch('leadConfig/get');
  if (!pessoas.value.length) store.dispatch('agents/get');
  if (!teses.value.length) store.dispatch('theses/get');
  abrirFluxo();
});
// "Abrir o fluxo" (ficha do sistema) navega de um editor para outro: a rota é a mesma, o Vue reaproveita a tela.
// Sem id (a rota saindo do editor): nada a carregar.
watch(fluxoId, id => {
  if (!id) return;
  selecionado.value = null;
  abrirFluxo();
});
// fluxo do sistema (D7): só leitura — o back recusa salvar, publicar e rodar
const somenteLeitura = computed(() => fluxo.value?.origem === 'sistema');
onBeforeRouteLeave(async () => {
  if (!sujo.value) return true;
  try {
    await salvar();
    return true;
  } catch (e) {
    useAlert(t(`${K}.EDITOR.ERRO_SALVAR`));
    return false;
  }
});
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', avisarSaida);
  if (sujo.value) salvar().catch(() => {});
});

const noSelecionado = computed(
  () => nodes.value.find(n => n.id === selecionado.value) || null
);
// B5-conta: o alvo do gatilho (lead/conversa ou a conta toda) — muda a paleta, as rotinas e o "Testar"
const alvoGatilho = computed(
  () =>
    gatilhoInfo(
      nodes.value.find(n => n.data.tipo === 'gatilho')?.data.config?.tipo
    )?.alvo || 'lead'
);
// Delete/Backspace apaga direto no v-model do quadro: solta a seleção que sumiu.
watch(nodes, lista => {
  if (selecionado.value && !lista.some(n => n.id === selecionado.value))
    selecionado.value = null;
});

const textoErro = e =>
  e.codigo === 'FALTA'
    ? t(`${K}.ERROS.FALTA`, {
        campo: t(`${K}.CAMPOS_OBRIGATORIOS.${e.params.campo}`),
      })
    : t(`${K}.ERROS.${e.codigo}`, e.params);
const errosDoNo = computed(() => {
  if (!noSelecionado.value) return [];
  const id = noSelecionado.value.id;
  return [
    ...(mostrarErros.value
      ? errosFront.value.filter(e => e.no === id).map(textoErro)
      : []),
    ...errosServidor.value.filter(m => idDoErro(m) === id),
  ];
});
const camposComErro = computed(
  () =>
    new Set(
      !mostrarErros.value || !noSelecionado.value
        ? []
        : errosFront.value
            .filter(
              e => e.no === noSelecionado.value.id && e.codigo === 'FALTA'
            )
            .map(e => e.params.campo)
    )
);
// Quadro: o 1º texto de erro de cada passo (mesmo cálculo do errosDoNo)
const textosErro = computed(() => {
  const mapa = new Map();
  const poe = (id, texto) => id && !mapa.has(id) && mapa.set(id, texto);
  if (mostrarErros.value)
    errosFront.value.forEach(e => poe(e.no, textoErro(e)));
  errosServidor.value.forEach(m => poe(idDoErro(m), m));
  return mapa;
});
const errosGerais = computed(() => [
  ...(mostrarErros.value
    ? errosFront.value.filter(e => !e.no).map(textoErro)
    : []),
  ...errosServidor.value.filter(m => !idDoErro(m)),
]);

// quadro — toda seta nova passa pelo ligar() (recusa laço/próprio passo, troca a da porta)
const conectar = conexao => {
  const novas = ligar(edges.value, conexao);
  if (novas) edges.value = novas;
};
const abrirPaleta = id => {
  selecionado.value = id;
  setaInserir.value = null;
  paleta.value = true;
};
const fecharPaleta = () => {
  paleta.value = false;
  setaInserir.value = null;
};
const abrirPaletaNaSeta = id => {
  setaInserir.value = id;
  paleta.value = true;
};
const adicionar = item => {
  const r = setaInserir.value
    ? inserirNaSeta(nodes.value, edges.value, item, setaInserir.value)
    : adicionarPasso(nodes.value, edges.value, item, selecionado.value);
  setaInserir.value = null;
  paleta.value = false;
  if (!r) return;
  nodes.value = r.nodes;
  edges.value = r.edges;
  selecionado.value = r.id;
  entrou.value = r.id;
};
const mudarConfig = config => {
  const id = selecionado.value;
  nodes.value = trocarConfig(nodes.value, id, config);
  const f = podarSetas(
    edges.value,
    nodes.value.find(n => n.id === id)
  );
  if (f.length !== edges.value.length) edges.value = f;
};
const duplicar = () => {
  const r = duplicarPasso(nodes.value, selecionado.value);
  nodes.value = r.nodes;
  selecionado.value = r.id;
};
const excluirPasso = () => {
  const id = selecionado.value;
  // o gatilho é único: não se apaga
  if (noSelecionado.value?.data.tipo === 'gatilho') return;
  nodes.value = nodes.value.filter(n => n.id !== id);
  edges.value = edges.value.filter(e => e.source !== id && e.target !== id);
  selecionado.value = null;
};
const duplicarNo = id => {
  selecionado.value = id;
  duplicar();
};
const excluirNo = id => {
  selecionado.value = id;
  excluirPasso();
};

// IA-05: Ctrl+Z desfaz a última mudança do desenho e Ctrl+Shift+Z refaz (mudos em campo focado e atrás de janela).
const atalhoDoDesenho = (pode, acao) => ({
  action: e => {
    if (somenteLeitura.value || haJanelaAberta() || !pode.value) return;
    e.preventDefault();
    acao();
  },
});
useKeyboardEvents({
  '$mod+KeyZ': atalhoDoDesenho(podeDesfazer, desfazer),
  '$mod+Shift+KeyZ': atalhoDoDesenho(podeRefazer, refazer),
});
const desfazerPeloMenu = () => {
  versoesAbertas.value = false;
  desfazer();
};
// Descartar o rascunho e voltar ao que está no ar; o aviso (e o Ctrl+Z) traz o rascunho de volta.
const clicarVoltarPublicada = () => {
  versoesAbertas.value = false;
  voltarPublicada();
  oferecerDesfazer(
    t(`${K}.EDITOR.VOLTOU_PUBLICADA`, { versao: fluxo.value.versao }),
    () => desfazer()
  );
};

// cabeçalho
const chave = computed(() =>
  estadoDaChave({
    versao: fluxo.value?.versao,
    ativo: fluxo.value?.ativo,
    nErros: nosComErro.value.size,
  })
);
const rotuloSalvo = computed(() => {
  const k = { salvo: 'SALVO', erro: 'NAO_SALVO' }[estadoSalvo.value];
  return t(`${K}.EDITOR.${k || 'SALVANDO'}`);
});
const motivoChave = computed(() =>
  chave.value.corrija ? chave.value.rotulo : null
);
const textoErrosNos = computed(() =>
  t(
    `${K}.EDITOR.${nosComErro.value.size === 1 ? 'ERROS_NOS_UM' : 'ERROS_NOS'}`,
    { n: nosComErro.value.size }
  )
);
// clique em "Corrija N passos": seleciona o 1º passo com erro (ordem do quadro) e leva a vista até ele
const irAoPrimeiroErro = () => {
  const id = nodes.value.find(n => nosComErro.value.has(n.id))?.id;
  if (!id) return;
  selecionado.value = id;
  quadro.value?.centralizar?.(id);
};
// re-render devolve ao campo (nome) o valor salvo
// (o contador remonta só o LimitePorDia: limite/hoje chegam como os mesmos primitivos e o :value do campo não se reaplicaria)
const desfeitos = ref(0);
const desfazerCampos = () => {
  fluxo.value = { ...fluxo.value };
  desfeitos.value += 1;
};
const limitePainel = computed(() => ({
  limite: fluxo.value?.limite_dia ?? null,
  hoje: fluxo.value?.hoje ?? 0,
}));
const salvarSeguro = async attrs => {
  try {
    await atualizar(attrs);
  } catch (e) {
    useAlert(t(`${K}.EDITOR.ERRO_SALVAR`));
    desfazerCampos();
  }
};
const mudarLimite = valor => salvarSeguro({ limite_dia: valor });
const mudarNome = nome =>
  nome.trim() ? salvarSeguro({ nome: nome.trim() }) : desfazerCampos();
const clicarPublicar = async () => {
  publicando.value = true;
  try {
    const versao = await publicar();
    if (versao) useAlert(t(`${K}.EDITOR.PUBLICADO`, { versao }));
  } catch (e) {
    useAlert(t(`${K}.EDITOR.ERRO_SALVAR`));
  } finally {
    publicando.value = false;
  }
};

// testar
const podeRodar = computed(
  () =>
    fluxo.value?.gatilho_tipo === 'manual' &&
    Boolean(fluxo.value?.versao) &&
    fluxo.value?.ativo
);
const abrirExecucao = execId =>
  router.push(
    accountScopedRoute('captain_automacoes_execucao', {
      fluxoId: fluxoId.value,
      execId,
    })
  );
const testar = async (acao, alvo) => {
  ocupadoTeste.value = true;
  errosTeste.value = [];
  try {
    const exec = acao === 'rodar' ? await rodar(alvo) : await ensaiar(alvo);
    abrirExecucao(exec.id);
  } catch (e) {
    const dados = e.response?.data || {};
    if (dados.erro === 'FLUXO_NAO_RODOU')
      errosTeste.value = [t(`${K}.TESTAR.NAO_RODOU`)];
    else errosTeste.value = dados.erros || [t(`${K}.TESTAR.ERRO`)];
  } finally {
    ocupadoTeste.value = false;
  }
};

// fluxo publicado e desligado: faixa neutra e quadro a 50%
const desligada = computed(
  () =>
    !somenteLeitura.value && Boolean(fluxo.value?.versao) && !fluxo.value?.ativo
);
// ao entrar em Desligada o quadro apaga (50%): nada fica selecionado (prompt-v7:2105)
watch(desligada, v => {
  if (v) selecionado.value = null;
});

// Execuções recentes: ícone por status e resumo de uma linha
const ICONE_EXEC = {
  concluida: 'i-lucide-circle-check text-[rgb(var(--ramon-sucesso-texto))]',
  falhou: 'i-lucide-circle-x text-[rgb(var(--ramon-perigo-texto))]',
  esperando: 'i-lucide-hourglass text-[rgb(var(--ramon-atencao-texto))]',
};
const iconeExec = status =>
  ICONE_EXEC[status] || 'i-lucide-circle-dashed text-n-slate-10';
// mesma regra do título do NoPasso (fluxo.js); passo que não existe mais cai no nome do tipo
const nomeDoPasso = (id, tipo) =>
  tituloDoPasso(tipo, nodes.value.find(n => n.id === id)?.data.config, t);
const resumoExec = ex => {
  const r = resumoDaExecucao(ex);
  const texto = {
    FALHOU_EM: () =>
      t(`${K}.EXEC_RESUMO.FALHOU_EM`, { passo: nomeDoPasso(r.no, r.tipo) }),
    CONCLUIDA: () => t(`${K}.EXEC_RESUMO.CONCLUIDA`, { n: r.n }),
    ESPERANDO: () =>
      t(`${K}.EXECUCAO.ESPERANDO_ATE`, { quando: quando(r.quando) }),
    STATUS: () => t(`${K}.STATUS.${r.status}`),
  }[r.chave]();
  return ex.ensaio ? `${texto} · ${t(`${K}.EXECUCAO.ENSAIO`)}` : texto;
};
</script>

<template>
  <section class="flex flex-col w-full h-full bg-n-canvas">
    <div
      class="flex h-[52px] shrink-0 items-center gap-2 border-b border-n-weak bg-n-canvas px-4"
    >
      <router-link
        :to="
          accountScopedRoute(
            'captain_automacoes_index',
            {},
            somenteLeitura ? { aba: 'sistema' } : {}
          )
        "
        :class="FOCO_ANEL"
        class="-ml-1 inline-flex h-7 items-center gap-0.5 rounded-md pl-0.5 pr-1.5 text-[13px] font-medium text-n-slate-11 hover:bg-n-hover hover:text-n-slate-12"
      >
        <i class="i-lucide-chevron-left size-4 text-n-slate-10" />
        {{ t(`${K}.EDITOR.VOLTAR`) }}
      </router-link>
      <span class="mx-1 h-5 w-px shrink-0 bg-n-weak" />
      <template v-if="fluxo">
        <input
          :class="TEXTO_TITULO"
          class="reset-base -ml-1.5 min-w-[96px] max-w-[380px] shrink truncate rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-n-slate-12 outline-none [field-sizing:content] hover:border-n-weak focus:border-n-brand"
          :aria-label="t(`${K}.EDITOR.NOME`)"
          :title="fluxo.nome"
          :readonly="somenteLeitura"
          :value="fluxo.nome"
          @change="mudarNome($event.target.value)"
        />
        <template v-if="somenteLeitura">
          <span :class="CHIP_NEUTRO">
            {{ t(`${K}.EDITOR.SOMENTE_LEITURA`) }}
          </span>
          <span
            v-if="fluxo.alcance"
            data-testid="sistema-alcance"
            :class="[CHIP_20, TOM.amber]"
          >
            <i class="i-lucide-triangle-alert size-3" />
            {{ t(`${K}.SISTEMA.ALCANCE.${fluxo.alcance}`) }}
          </span>
          <span
            v-if="fluxo.fixa"
            data-testid="sistema-fixa"
            :class="CHIP_NEUTRO"
            :title="t(`${K}.SISTEMA.FIXA_DICA`)"
          >
            {{ t(`${K}.SELO.REGRA_FIXA`) }}
          </span>
          <span
            v-else
            data-testid="sistema-no-fluxo"
            :class="[CHIP_20, TOM.teal]"
          >
            {{ t(`${K}.SELO.NO_FLUXO`) }}
          </span>
        </template>
        <template v-else>
          <span
            v-if="fluxo.versao"
            :class="CHIP_NEUTRO"
            class="font-mono"
            :title="t(`${K}.EDITOR.SELO_VERSAO`)"
          >
            {{ `v${fluxo.versao}` }}
          </span>
          <span
            v-if="estadoRascunho === 'publicado'"
            :class="[CHIP_20, TOM.teal]"
          >
            {{ t(`${K}.EDITOR.SELO_PUBLICADO`) }}
          </span>
          <span
            v-else
            :class="CHIP_NEUTRO"
            :title="
              estadoRascunho === 'nunca'
                ? t(`${K}.EDITOR.SELO_NUNCA_TITULO`)
                : undefined
            "
          >
            <i class="size-1.5 rounded-full bg-n-slate-10" />
            {{
              t(
                `${K}.EDITOR.${estadoRascunho === 'nunca' ? 'SELO_NUNCA' : 'SELO_RASCUNHO'}`
              )
            }}
          </span>
          <span :class="CHIP_NEUTRO" :title="t(`${K}.EDITOR.SO_ADMIN_TITULO`)">
            <i class="i-lucide-lock size-3" />
            {{ t(`${K}.EDITOR.SO_ADMIN`) }}
          </span>
        </template>

        <span class="grow" />
        <template v-if="!somenteLeitura">
          <span
            class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[13px] font-medium text-n-slate-12"
          >
            <Chave
              :model-value="Boolean(fluxo.ativo)"
              :disabled="chave.desabilitada"
              :rotulo="t(`${K}.EDITOR.ATIVA`)"
              :title="chave.titulo ? t(`${K}.${chave.titulo}`) : undefined"
              :descrita-por="motivoChave ? 'chave-motivo' : undefined"
              @update:model-value="v => salvarSeguro({ ativo: v })"
            />
            <button
              v-if="motivoChave"
              id="chave-motivo"
              type="button"
              data-testid="chave-motivo"
              :class="FOCO_ANEL"
              class="inline-flex items-center gap-1 whitespace-nowrap rounded-md text-[13px] font-medium text-[rgb(var(--ramon-perigo-texto))] hover:underline"
              :title="
                t(
                  `${K}.EDITOR.${nosComErro.size === 1 ? 'CORRIJA_TITULO_UM' : 'CORRIJA_TITULO'}`,
                  { n: nosComErro.size }
                )
              "
              @click="irAoPrimeiroErro"
            >
              <i class="i-lucide-circle-alert size-3.5" />
              {{ t(`${K}.EDITOR.${motivoChave}`, { n: nosComErro.size }) }}
            </button>
            <span v-else :class="chave.desabilitada ? 'text-n-slate-8' : ''">
              {{ t(`${K}.EDITOR.${chave.rotulo}`) }}
            </span>
          </span>
          <span class="mx-1 h-5 w-px shrink-0 bg-n-weak" />
          <div ref="versoesRef" class="relative">
            <Button
              ghost
              slate
              sm
              icon="i-lucide-history"
              :aria-label="t(`${K}.EDITOR.VERSOES`)"
              @click="versoesAbertas = !versoesAbertas"
            />
            <div
              v-if="versoesAbertas"
              :class="MENU"
              class="absolute right-0 top-full z-20 mt-1 w-56"
            >
              <p
                v-if="!fluxo.versoes?.length"
                class="p-2 text-xs text-n-slate-10"
              >
                {{ t(`${K}.EDITOR.SEM_VERSOES`) }}
              </p>
              <div
                v-for="v in fluxo.versoes"
                :key="v.numero"
                class="flex items-center justify-between px-2 py-1.5 text-[13px] text-n-slate-12"
              >
                {{
                  t(`${K}.EDITOR.VERSAO_ITEM`, {
                    numero: v.numero,
                    data: quando(v.created_at),
                  })
                }}
                <span
                  v-if="v.numero === fluxo.versao"
                  :class="[CHIP, TOM.teal]"
                >
                  {{ t(`${K}.EDITOR.NO_AR`) }}
                </span>
              </div>
              <div class="my-1 h-px bg-n-weak" />
              <button
                type="button"
                data-testid="versoes-desfazer"
                :disabled="!podeDesfazer"
                :class="FOCO_ANEL"
                class="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-n-slate-12 hover:bg-n-hover disabled:cursor-not-allowed disabled:text-n-slate-10 disabled:hover:bg-transparent"
                @click="desfazerPeloMenu"
              >
                {{ t(`${K}.EDITOR.DESFAZER_PASSO`) }}
                <kbd :class="ATALHO">{{
                  t(`${K}.EDITOR.ATALHO_DESFAZER`)
                }}</kbd>
              </button>
              <button
                v-if="fluxo.publicada && estadoRascunho === 'rascunho'"
                type="button"
                data-testid="versoes-voltar-publicada"
                :class="FOCO_ANEL"
                class="w-full rounded-md px-2 py-1.5 text-left text-[13px] text-n-slate-12 hover:bg-n-hover"
                @click="clicarVoltarPublicada"
              >
                {{
                  t(`${K}.EDITOR.VOLTAR_PUBLICADA`, { versao: fluxo.versao })
                }}
              </button>
            </div>
          </div>
          <Button
            ghost
            slate
            sm
            class="shrink-0 whitespace-nowrap"
            icon="i-lucide-flask-conical"
            data-testid="editor-testar"
            :label="t(`${K}.EDITOR.TESTAR_CURTO`)"
            :title="
              t(
                `${K}.EDITOR.${alvoGatilho === 'conta' ? 'TESTAR_CONTA' : 'TESTAR'}`
              )
            "
            @click="testando = true"
          />
          <span
            role="status"
            class="inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-1 text-xs leading-4 text-n-slate-10"
            :class="
              estadoSalvo === 'erro'
                ? '!text-[rgb(var(--ramon-perigo-texto))]'
                : ''
            "
            :title="
              estadoSalvo === 'salvo'
                ? t(`${K}.EDITOR.SALVO_DICA`)
                : estadoSalvo === 'erro'
                  ? t(`${K}.EDITOR.NAO_SALVO_DICA`)
                  : undefined
            "
          >
            <i
              v-if="estadoSalvo !== 'salvando'"
              class="size-3"
              :class="
                estadoSalvo === 'erro'
                  ? 'i-lucide-circle-alert'
                  : 'i-lucide-check'
              "
            />
            {{ rotuloSalvo }}
          </span>
          <Button
            sm
            class="shrink-0 whitespace-nowrap"
            icon="i-lucide-upload"
            data-testid="editor-publicar"
            :label="
              t(`${K}.EDITOR.PUBLICAR`, { versao: (fluxo.versao || 0) + 1 })
            "
            :is-loading="publicando"
            :disabled="nosComErro.size > 0"
            :title="
              nosComErro.size > 0
                ? `${t(`${K}.EDITOR.ERROS_TITULO`)} ${textoErrosNos}`
                : undefined
            "
            @click="clicarPublicar"
          />
        </template>
      </template>
    </div>

    <div
      v-if="desligada"
      data-testid="faixa-desligada"
      role="status"
      class="flex h-10 shrink-0 items-center gap-2 border-b border-n-weak bg-n-sunken pl-4 pr-3 text-[13px] leading-5 text-n-slate-11"
    >
      <i class="i-lucide-power-off size-4 text-n-slate-11" />
      <b class="font-semibold text-n-slate-12">
        {{ t(`${K}.FAIXA_DESLIGADA.TITULO`) }}
      </b>
      <span class="min-w-0 truncate">
        {{
          t(`${K}.FAIXA_DESLIGADA.FRASE`, {
            gatilho: t(`${K}.GATILHOS.${fluxo.gatilho_tipo}`),
          })
        }}
      </span>
      <span class="grow" />
      <Button
        outline
        slate
        xs
        icon="i-lucide-power"
        :label="t(`${K}.FAIXA_DESLIGADA.LIGAR`)"
        @click="salvarSeguro({ ativo: true })"
      />
    </div>

    <div
      v-if="errosGerais.length"
      :class="[AVISO, TOM.ruby]"
      class="shrink-0 rounded-none border-b border-n-weak px-4"
      data-testid="editor-erros"
      role="alert"
    >
      <b class="block">{{ t(`${K}.EDITOR.ERROS_TITULO`) }}</b>
      <p v-for="e in errosGerais" :key="e">{{ e }}</p>
    </div>

    <div v-if="erroCarga" class="p-6 text-sm text-n-ruby-11">
      {{ t('CAPTAIN_RAMON.LOAD_ERROR') }}
      <button
        type="button"
        class="ml-1 text-n-blue-11 hover:underline"
        @click="abrirFluxo"
      >
        {{ t('CAPTAIN_RAMON.RETRY') }}
      </button>
    </div>

    <div v-else class="flex min-h-0 flex-1">
      <div
        data-testid="editor-quadro"
        class="relative min-w-0 flex-1"
        :class="desligada ? 'opacity-50' : ''"
      >
        <Quadro
          v-if="fluxo"
          ref="quadro"
          v-model:nodes="nodes"
          v-model:edges="edges"
          :somente-leitura="somenteLeitura"
          :selecionado="selecionado"
          :erros="textosErro"
          :limite="limitePainel"
          :entrou="entrou"
          @selecionar="id => (selecionado = somenteLeitura ? null : id)"
          @conectar="conectar"
          @adicionar="abrirPaleta"
          @adicionar-solto="abrirPaleta(selecionado)"
          @inserir="abrirPaletaNaSeta"
          @duplicar="duplicarNo"
          @excluir="excluirNo"
        />
        <Paleta
          v-if="paleta"
          :alvo="alvoGatilho"
          :so-com-saida="Boolean(setaInserir)"
          @escolher="adicionar"
          @fechar="fecharPaleta"
        />
      </div>

      <aside
        class="flex shrink-0 flex-col border-l border-n-weak bg-n-surface-2"
        :class="somenteLeitura ? 'w-[420px]' : 'w-[340px]'"
      >
        <PainelPasso
          v-if="noSelecionado"
          :key="noSelecionado.id"
          :no="noSelecionado"
          :erros="errosDoNo"
          :alvo="alvoGatilho"
          :campos-com-erro="camposComErro"
          :publicado="Boolean(fluxo.versao)"
          :limite="limitePainel"
          :desfeitos="desfeitos"
          @fechar="selecionado = null"
          @update:limite="mudarLimite"
          @update:config="mudarConfig"
          @duplicar="duplicar"
          @excluir="excluirPasso"
        />
        <FichaSistema v-else-if="somenteLeitura" :fluxo="fluxo" />
        <template v-else>
          <div
            class="flex items-center gap-2.5 border-b border-n-weak px-4 py-3"
          >
            <span
              class="grid size-8 shrink-0 place-items-center rounded-lg bg-n-sunken"
            >
              <i class="i-lucide-history size-4 text-n-slate-10" />
            </span>
            <div class="min-w-0">
              <h4 class="text-sm font-semibold text-n-slate-12">
                {{ t(`${K}.EDITOR.EXECUCOES`) }}
              </h4>
              <p :class="TEXTO_META" class="text-n-slate-10">
                {{ t(`${K}.EDITOR.SELECIONE`) }}
              </p>
            </div>
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto p-4">
            <p
              v-if="!execucoes.length"
              :class="TEXTO_META"
              class="text-n-slate-10"
            >
              {{ t(`${K}.EDITOR.SEM_EXECUCOES`) }}
            </p>
            <div class="-mx-2 flex flex-col">
              <button
                v-for="ex in execucoes"
                :key="ex.id"
                type="button"
                data-testid="execucao-recente"
                :class="FOCO_ANEL"
                class="flex min-h-12 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-n-hover"
                @click="abrirExecucao(ex.id)"
              >
                <i class="size-4 shrink-0" :class="iconeExec(ex.status)" />
                <span class="flex min-w-0 flex-1 flex-col">
                  <span
                    class="truncate text-[13px] font-medium text-n-slate-12"
                  >
                    {{ ex.alvo_nome }}
                  </span>
                  <span :class="TEXTO_META" class="truncate text-n-slate-10">
                    {{ resumoExec(ex) }}
                  </span>
                </span>
                <time
                  :datetime="ex.created_at"
                  class="whitespace-nowrap font-mono text-xs tabular-nums text-n-slate-10"
                >
                  {{ quando(ex.created_at) }}
                </time>
              </button>
            </div>
          </div>
        </template>
      </aside>
    </div>

    <TestarComLead
      v-if="testando"
      :erros="errosTeste"
      :ocupado="ocupadoTeste"
      :pode-rodar="podeRodar"
      :conta="alvoGatilho === 'conta'"
      @ensaiar="alvo => testar('ensaiar', alvo)"
      @rodar="alvo => testar('rodar', alvo)"
      @fechar="testando = false"
    />
  </section>
</template>
