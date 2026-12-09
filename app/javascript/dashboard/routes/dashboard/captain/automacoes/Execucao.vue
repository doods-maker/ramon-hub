<script setup>
// Execução / ensaio (B2, mockup tela 3): o desenho EM QUE a execução rodou,
// só leitura, caminho aceso (teal), passo onde espera em âmbar, erro em ruby;
// à direita o alvo e a trilha com horários.
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAccount } from 'dashboard/composables/useAccount';
import { useStore } from 'dashboard/composables/store';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonFluxosAPI from 'dashboard/api/ramonFluxos';
import AvatarIniciais from 'dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue';
import AvisoFalha from 'dashboard/routes/dashboard/ramon/components/AvisoFalha.vue';
import { useAcompanhamento } from 'dashboard/routes/dashboard/ramon/composables/useAcompanhamento';
import {
  AVISO,
  CHIP_20,
  CHIP_NEUTRO,
  FOCO_ANEL,
  TEXTO_META,
  TEXTO_TITULO,
  TOM,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import {
  PASSOS,
  caminhoAceso,
  horaSegundos,
  intervaloExecucao,
  paraVueFlow,
  quando,
  tituloDoPasso,
} from './fluxo';
import Quadro from './Quadro.vue';

defineOptions({ name: 'CaptainAutomacaoExecucao' });

const K = 'CAPTAIN_RAMON.FLUXOS';
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const store = useStore();
const { accountScopedRoute } = useAccount();

const fluxo = ref(null);
const exec = ref(null);
const erro = ref(false);
const nodes = ref([]);
const edges = ref([]);

const fluxoId = computed(() => Number(route.params.fluxoId));
const caminho = computed(() =>
  caminhoAceso(exec.value?.trilha, exec.value?.grafo)
);
const errosTrilha = computed(
  () =>
    new Map(
      (exec.value?.trilha || [])
        .filter(l => l.erro)
        .map(l => [l.no, (l.resumo || String(l.erro)).replace(/^erro: /, '')])
    )
);
const horas = computed(
  () =>
    new Map(
      (exec.value?.trilha || []).map(l => [
        l.no,
        { em: l.em, falhou: !!l.erro },
      ])
    )
);
const falhou = computed(() => exec.value?.status === 'falhou');
// o motor não desfaz passos; em ensaio nada rodou de verdade
const avisaNaoDesfaz = computed(() => falhou.value && !exec.value.ensaio);
const atual = computed(() =>
  exec.value?.status === 'esperando' ? exec.value.no_atual : null
);

// IA-22: o "Rodar" manual vai para a fila (nasce 'esperando', vencida). Enquanto anda ou vence em
// até 1 min, recarrega a cada 3 s (o jeito dos Casos de teste); para ao concluir, falhar ou esperar longe.
// Vencida há mais de 1 min e ninguém pegou: para e avisa (demorou), com "Tentar de novo".
const POLL_MS = 3000;
const PERTO_MS = 60 * 1000;
const ritmo = e => {
  if (e.status === 'rodando') return 'anda';
  if (e.status !== 'esperando' || !e.retomar_em) return 'parou';
  const falta = new Date(e.retomar_em) - Date.now();
  if (falta > PERTO_MS) return 'parou';
  return falta < -PERTO_MS ? 'demorou' : 'anda';
};
const demorou = ref(false);
const relogio = useAcompanhamento({ intervalo: POLL_MS });

const carregar = async () => {
  relogio.parar();
  demorou.value = false;
  try {
    const [f, e] = await Promise.all([
      RamonFluxosAPI.show(fluxoId.value),
      RamonFluxosAPI.execucao(fluxoId.value, route.params.execId),
    ]);
    fluxo.value = f.data;
    exec.value = e.data;
    const vf = paraVueFlow(e.data.grafo);
    const acesas = caminhoAceso(e.data.trilha, e.data.grafo).setas;
    nodes.value = vf.nodes;
    edges.value = vf.edges.map(ed =>
      acesas.has(ed.id)
        ? { ...ed, data: { ...ed.data, seguido: true } }
        : { ...ed, data: { ...ed.data, apagado: true } }
    );
  } catch (err) {
    // recarga que falha mantém a execução na tela e tenta na próxima volta
    if (!exec.value) erro.value = true;
  }
  const passo = exec.value ? ritmo(exec.value) : 'parou';
  demorou.value = passo === 'demorou';
  if (passo === 'anda') relogio.seguir(carregar);
};
onMounted(carregar);

const COR_STATUS = {
  concluida: TOM.teal,
  esperando: TOM.amber,
  falhou: TOM.ruby,
  cancelada: TOM.slate,
  rodando: TOM.slate,
};
const noDe = id => (exec.value?.grafo?.nos || []).find(n => n.id === id);
const tituloLinha = linha => {
  if (linha.no === 'cancelado') return t(`${K}.EXECUCAO.CANCELADO`);
  const no = noDe(linha.no);
  if (!PASSOS[linha.tipo] && !no?.config?.rotulo) return linha.tipo;
  return tituloDoPasso(linha.tipo, no?.config, t);
};
// gatilho: o resumo é a chave do gatilho — traduz, e some se repete o título
const resumoLinha = linha => {
  if (linha.tipo !== 'gatilho') return linha.resumo;
  const rotulo = t(`${K}.GATILHOS.${linha.resumo}`, linha.resumo);
  return rotulo === tituloLinha(linha) ? '' : rotulo;
};
const corLinha = linha => {
  if (linha.erro) return 'bg-[rgb(var(--ramon-perigo-texto))]';
  if (linha.no === 'cancelado') return 'bg-n-slate-8';
  if (linha.tipo === 'esperar') return 'bg-[rgb(var(--ramon-atencao-texto))]';
  return 'bg-[rgb(var(--ramon-sucesso-texto))]';
};
const versaoRotulo = computed(() =>
  exec.value.versao
    ? t(`${K}.EXECUCAO.VERSAO`, { versao: exec.value.versao })
    : t(`${K}.EXECUCAO.RASCUNHO`)
);
const tempo = computed(() =>
  intervaloExecucao(exec.value.created_at, exec.value.updated_at)
);
const periodo = computed(() => t(`${K}.EXECUCAO.PERIODO`, tempo.value.comData));
const intervalo = computed(() =>
  t(`${K}.EXECUCAO.INTERVALO`, {
    versao: versaoRotulo.value,
    ...tempo.value.soHora,
  })
);
const temErroNaTrilha = computed(() => errosTrilha.value.size > 0);

const voltarLista = () =>
  router.push(accountScopedRoute('captain_automacoes_index', {}));
const voltarEditar = () =>
  router.push(
    accountScopedRoute('captain_automacoes_editor', { fluxoId: fluxoId.value })
  );
const abrirAlvo = () => {
  if (exec.value.lead_id) {
    router.push(accountScopedRoute('ramon_funil'));
    store.dispatch('leads/select', exec.value.lead_id);
  } else {
    router.push(
      accountScopedRoute('inbox_conversation', {
        conversation_id: exec.value.conversation_display_id,
      })
    );
  }
};
const verConversa = () =>
  router.push(
    accountScopedRoute('inbox_conversation', {
      conversation_id: exec.value.conversation_display_id,
    })
  );
</script>

<template>
  <section class="flex h-full w-full flex-col bg-n-canvas">
    <div
      class="flex h-[52px] shrink-0 items-center gap-2 border-b border-n-weak px-4"
    >
      <button
        type="button"
        data-testid="voltar-lista"
        :class="FOCO_ANEL"
        class="-ml-1 inline-flex h-7 items-center gap-0.5 rounded-md pl-0.5 pr-1.5 text-[13px] font-medium text-n-slate-11 hover:bg-n-hover hover:text-n-slate-12"
        @click="voltarLista"
      >
        <i class="i-lucide-chevron-left size-4 text-n-slate-10" />
        {{ t(`${K}.EDITOR.VOLTAR`) }}
      </button>
      <span class="mx-1 h-5 w-px shrink-0 bg-n-weak" />
      <template v-if="exec">
        <h1 :class="TEXTO_TITULO" class="shrink-0 text-n-slate-12">
          {{ t(`${K}.EXECUCAO.TITULO`, { id: exec.id }) }}
        </h1>
        <span :class="[CHIP_20, COR_STATUS[exec.status]]" class="font-mono">
          <i v-if="falhou" class="i-lucide-circle-x size-3" />
          {{ t(`${K}.STATUS.${exec.status}`) }}
        </span>
        <span
          :class="CHIP_NEUTRO"
          class="font-mono"
          :title="t(`${K}.EXECUCAO.VERSAO_DICA`)"
          >{{ versaoRotulo }}</span
        >
        <span class="font-mono text-xs tabular-nums text-n-slate-10">{{
          periodo
        }}</span>
        <span :class="CHIP_NEUTRO" :title="t(`${K}.EXECUCAO.SO_LEITURA_DICA`)">
          <i class="i-lucide-eye size-3" />
          {{ t(`${K}.EXECUCAO.SO_LEITURA`) }}
        </span>
        <span v-if="exec.ensaio" :class="[CHIP_20, TOM.iris]">{{
          t(`${K}.EXECUCAO.ENSAIO`)
        }}</span>
      </template>
      <span class="grow" />
      <span v-if="fluxo" class="truncate text-xs text-n-slate-10">{{
        fluxo.nome
      }}</span>
      <Button
        data-testid="voltar-editar"
        outline
        slate
        sm
        icon="i-lucide-pencil"
        :label="t(`${K}.EXECUCAO.VOLTAR_EDITAR`)"
        @click="voltarEditar"
      />
    </div>

    <AvisoFalha
      v-if="demorou"
      class="mx-4 mt-3"
      :frase="t(`${K}.EXECUCAO.DEMOROU`)"
      @tentar="carregar"
    />
    <p v-if="erro" class="p-6 text-sm text-n-ruby-11">
      {{ t(`${K}.EXECUCAO.NAO_ACHEI`) }}
    </p>

    <div v-else-if="exec" class="flex min-h-0 flex-1">
      <div class="relative min-w-0 flex-1">
        <Quadro
          v-model:nodes="nodes"
          v-model:edges="edges"
          somente-leitura
          :acesos="caminho.nos"
          :atual="atual"
          :erros="errosTrilha"
          :horas="horas"
        />
      </div>

      <aside
        class="flex w-[340px] shrink-0 flex-col border-l border-n-weak bg-n-surface-2"
      >
        <div
          class="flex items-center gap-2.5 border-b border-n-weak px-4 py-3.5"
        >
          <span
            class="grid size-8 place-items-center rounded-lg"
            :class="TOM.teal"
          >
            <i class="i-lucide-route size-4" />
          </span>
          <div>
            <b class="block text-sm font-semibold text-n-slate-12">{{
              t(`${K}.EXECUCAO.CAMINHO`)
            }}</b>
            <span class="font-mono text-xs tabular-nums text-n-slate-10">{{
              intervalo
            }}</span>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto px-4 py-3.5">
          <div
            class="mb-4 flex items-center gap-2.5 rounded-xl border border-n-weak px-3 py-2.5"
          >
            <AvatarIniciais :nome="exec.alvo_nome" :tamanho="28" />
            <div class="min-w-0">
              <b class="block truncate text-[13px] font-medium text-n-slate-12">
                {{ exec.alvo_nome }}
              </b>
              <span
                v-if="exec.lead_id || exec.conversation_display_id"
                :class="TEXTO_META"
                class="text-n-slate-10"
              >
                {{
                  exec.lead_id
                    ? t(`${K}.EXECUCAO.LEAD_N`, { id: exec.lead_id })
                    : t(`${K}.EXECUCAO.CONVERSA_N`, {
                        id: exec.conversation_display_id,
                      })
                }}
              </span>
            </div>
            <Button
              v-if="exec.lead_id || exec.conversation_display_id"
              class="ml-auto"
              outline
              slate
              xs
              :label="t(`${K}.EXECUCAO.ABRIR`)"
              @click="abrirAlvo"
            />
          </div>

          <ol class="relative list-none">
            <li
              v-for="(linha, i) in exec.trilha"
              :key="i"
              data-testid="trilha-item"
              class="relative pb-4 pl-6 last:pb-0"
            >
              <span
                class="absolute left-1 top-[5px] size-2.5 rounded-full"
                :class="corLinha(linha)"
              />
              <span
                v-if="i < exec.trilha.length - 1 || falhou"
                class="absolute bottom-px left-[8.5px] top-[19px] w-px bg-n-strong"
              />
              <span
                class="float-right ml-2 font-mono text-xs leading-5 tabular-nums text-n-slate-10"
                >{{ horaSegundos(linha.em) }}</span
              >
              <b class="text-[13px] font-medium text-n-slate-12">{{
                tituloLinha(linha)
              }}</b>
              <p
                v-if="resumoLinha(linha)"
                class="mt-0.5"
                :class="[
                  TEXTO_META,
                  linha.erro
                    ? 'text-[rgb(var(--ramon-perigo-texto))]'
                    : 'text-n-slate-11',
                ]"
              >
                {{ resumoLinha(linha) }}
              </p>
            </li>
            <li v-if="falhou" data-testid="trilha-fim" class="relative pl-6">
              <span
                class="absolute left-1 top-[5px] size-2.5 rounded-full bg-n-solid-1 shadow-[inset_0_0_0_1.5px_rgb(var(--border-strong))]"
              />
              <b class="text-[13px] font-medium text-n-slate-10">{{
                t(`${K}.EXECUCAO.FIM`)
              }}</b>
              <p :class="TEXTO_META" class="mt-0.5 text-n-slate-10">
                {{ t(`${K}.EXECUCAO.NAO_CHEGOU`) }}
              </p>
            </li>
          </ol>

          <p
            v-if="exec.status === 'esperando' && exec.retomar_em"
            :class="[AVISO, TOM.amber]"
            class="mt-4"
          >
            {{
              t(`${K}.EXECUCAO.ESPERANDO_ATE`, {
                quando: quando(exec.retomar_em),
              })
            }}
          </p>
          <p
            v-if="avisaNaoDesfaz"
            :class="TEXTO_META"
            class="mt-4 rounded-lg bg-n-sunken px-2.5 py-2 text-n-slate-11"
          >
            {{ t(`${K}.EXECUCAO.NAO_DESFAZ`) }}
          </p>
          <p
            v-if="exec.erro && !temErroNaTrilha"
            :class="[AVISO, TOM.ruby]"
            class="mt-4"
          >
            {{ t(`${K}.EXECUCAO.ERRO`, { erro: exec.erro }) }}
          </p>
        </div>

        <div
          v-if="exec.conversation_display_id"
          class="border-t border-n-weak px-3 py-2"
        >
          <Button
            ghost
            slate
            xs
            icon="i-lucide-message-square"
            :label="t(`${K}.EXECUCAO.VER_CONVERSA`)"
            @click="verConversa"
          />
        </div>
      </aside>
    </div>
  </section>
</template>
