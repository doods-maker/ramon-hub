<script setup>
// O roteiro da tese em fases e, ao lado, a conversa como o cliente recebe. Editar, mover e remover vão direto à API e
// avisam a tela (mudou).
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RoteiroPassosAPI from 'dashboard/api/roteiroPassos';
import ConfirmModal from '../ConfirmModal.vue';
import Janela from '../Janela.vue';
import IconeCheio from '../IconeCheio.vue';
import PreviaDaConversa from './PreviaDaConversa.vue';
import RoteiroPassoForm from './RoteiroPassoForm.vue';
import { mensagemErro } from '../../helpers/erro';
import {
  ASSUNTO,
  destinosDe,
  fasesDo,
  iconeDoPasso,
  marcasDo,
  passosDe,
} from '../../helpers/roteiro';
import {
  AVISO,
  BOTAO_ICONE,
  CHIP,
  FOCO_ANEL,
  TEXTO_META,
  TEXTO_NOME,
  TEXTO_TITULO,
  TEXTO_TOM,
  TEXTO_UI,
  TOM,
} from '../../helpers/ui';

const props = defineProps({
  thesisId: { type: Number, required: true },
  // todos os passos da conta (index da API)
  passos: { type: Array, required: true },
  calculadoras: { type: Object, required: true },
  // { chave: % que para no passo }; vazio = ainda não há conversas que bastem para a conta
  paradas: { type: Object, default: () => ({}) },
});
const emit = defineEmits(['mudou']);
const { t } = useI18n();

const fases = computed(() => fasesDo(props.passos, props.thesisId));
const temProprias = computed(
  () => passosDe(props.passos, props.thesisId).length > 0
);
const pior = computed(() => Math.max(0, ...Object.values(props.paradas)));

const escolhidoId = ref(null);
const escolhido = computed(() => {
  const todos = fases.value.flatMap(f => f.passos);
  return (
    todos.find(p => p.id === escolhidoId.value) ||
    todos.find(p => marcasDo(p).length) ||
    todos[0]
  );
});
// A pergunta e a prévia dela à vista; na tela estreita a prévia fica embaixo da lista e o foco da rolagem é ela.
const lugar = ref(null);
const escolher = async passo => {
  escolhidoId.value = passo.id;
  await nextTick();
  ['[aria-pressed="true"]', '[data-testid="previa"]'].forEach(alvo =>
    lugar.value?.querySelector(alvo)?.scrollIntoView?.({ block: 'nearest' })
  );
};

const falhou = e => useAlert(mensagemErro(e, t('RAMON.FUNIL.SAVE_ERROR')));

// "Próxima pergunta": a prévia é outra, e o foco vai junto.
const seguir = async passo => {
  await escolher(passo);
  lugar.value
    ?.querySelector('[data-testid="previa-conversa"]')
    ?.focus({ preventScroll: true });
};

// null = fechado; { passo: null } = pergunta nova (comum = vale para todas as teses)
const edicao = ref(null);
const salvando = ref(false);
const escopo = computed(() => {
  if (!edicao.value) return undefined;
  const { passo, comum } = edicao.value;
  if (passo) return passo.thesis_id;
  return comum ? null : props.thesisId;
});
const salvar = async payload => {
  if (salvando.value) return;
  salvando.value = true;
  const { passo } = edicao.value;
  try {
    if (passo) await RoteiroPassosAPI.update(passo.id, payload);
    else {
      const { data } = await RoteiroPassosAPI.create({
        ...payload,
        thesis_id: escopo.value,
      });
      escolhidoId.value = data?.id ?? null;
    }
    edicao.value = null;
    useAlert(t('RAMON.ROTEIRO_IA.EDITOR.SALVO'));
    emit('mudou');
  } catch (e) {
    falhou(e);
  } finally {
    salvando.value = false;
  }
};

// Vizinhos do escolhido no escopo dele (comuns só trocam com comuns).
const vizinhos = computed(() =>
  escolhido.value ? passosDe(props.passos, escolhido.value.thesis_id) : []
);
const indice = computed(() =>
  vizinhos.value.findIndex(p => p.id === escolhido.value?.id)
);
const movendo = ref(false);
const mover = async direcao => {
  if (movendo.value) return;
  const ids = vizinhos.value.map(p => p.id);
  const de = indice.value;
  const para = de + direcao;
  if (para < 0 || para >= ids.length) return;
  escolhidoId.value = ids[de];
  movendo.value = true;
  [ids[de], ids[para]] = [ids[para], ids[de]];
  try {
    await RoteiroPassosAPI.reorder(ids);
    emit('mudou');
  } catch (e) {
    falhou(e);
    movendo.value = false;
  }
};

// Só destrava com a ordem nova na tela: dois cliques rápidos partiriam da mesma ordem.
watch(
  () => props.passos,
  () => {
    movendo.value = false;
  }
);

const aRemover = ref(null);
const remover = async () => {
  const passo = aRemover.value;
  // fecha antes do await: sem janela para duplo clique
  aRemover.value = null;
  edicao.value = null;
  try {
    await RoteiroPassosAPI.delete(passo.id);
    emit('mudou');
  } catch (e) {
    falhou(e);
  }
};
</script>

<template>
  <div
    ref="lugar"
    class="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,1fr)]"
    data-testid="roteiro-da-tese"
  >
    <div class="flex min-w-0 flex-col gap-5">
      <section
        v-for="{ nome, passos: daFase } in fases"
        :key="nome"
        class="ramon-fase flex flex-col gap-2 ps-4"
        :class="`ramon-fase-${nome}`"
        :data-testid="`fase-${nome}`"
      >
        <div class="mb-1">
          <h2 class="ramon-fase-titulo m-0" :class="TEXTO_TITULO">
            {{ t(`RAMON.TESES.FASE.${nome.toUpperCase()}`) }}
          </h2>
          <p class="m-0 text-n-slate-11" :class="TEXTO_UI">
            {{ t(`RAMON.TESES.FASE_APOIO.${nome.toUpperCase()}`) }}
          </p>
        </div>
        <button
          v-for="passo in daFase"
          :key="passo.id"
          type="button"
          data-testid="pergunta"
          class="ramon-pergunta flex min-h-11 w-full flex-wrap items-center gap-x-3 gap-y-2 !rounded-xl border border-solid border-n-weak bg-n-solid-1 !px-3 !py-2 !text-start hover:border-n-strong"
          :class="FOCO_ANEL"
          :aria-pressed="escolhido?.id === passo.id"
          @click="escolher(passo)"
        >
          <IconeCheio
            :cor="`ramon-fase-${nome}`"
            :icone="iconeDoPasso(passo)"
          />
          <span
            class="min-w-32 flex-1 font-medium text-n-slate-12"
            :class="TEXTO_NOME"
          >
            {{ passo.titulo }}
          </span>
          <span v-if="passo.chave === ASSUNTO" :class="[CHIP, TOM.slate]">
            {{ t('RAMON.TESES.MARCA.SO_SEM_TESE') }}
          </span>
          <span
            v-for="{ nome: marca, tom } in marcasDo(passo)"
            :key="marca"
            :class="[CHIP, TOM[tom]]"
          >
            {{ t(`RAMON.TESES.MARCA.${marca}`) }}
          </span>
          <span
            v-if="paradas[passo.chave]"
            data-testid="param-aqui"
            class="tabular-nums"
            :class="[
              TEXTO_META,
              paradas[passo.chave] === pior
                ? ['font-semibold', TEXTO_TOM.amber]
                : 'text-n-slate-11',
            ]"
          >
            {{ t('RAMON.TESES.PARAM_AQUI', { n: paradas[passo.chave] }) }}
          </span>
        </button>
      </section>
      <p
        v-if="!temProprias"
        data-testid="roteiro-vazio"
        class="m-0"
        :class="[AVISO, TOM.amber]"
      >
        {{ t('RAMON.ROTEIRO_IA.EDITOR.VAZIO') }}
      </p>
      <Button
        data-testid="roteiro-novo"
        sm
        faded
        slate
        icon="i-lucide-plus"
        class="self-start"
        :label="t('RAMON.TESES.NOVA_PERGUNTA')"
        @click="edicao = { passo: null }"
      />
      <div
        v-if="temProprias"
        class="ramon-bloco ramon-fase-fim flex items-center gap-3 rounded-xl p-4"
      >
        <IconeCheio grande cor="ramon-fase-fim" icone="i-lucide-circle-check" />
        <div>
          <p class="m-0 font-semibold text-n-slate-12" :class="TEXTO_NOME">
            {{ t('RAMON.TESES.QUALIFICADO') }}
          </p>
          <p class="m-0 text-n-slate-11" :class="TEXTO_UI">
            {{ t('RAMON.TESES.QUALIFICADO_APOIO') }}
          </p>
        </div>
      </div>
    </div>

    <PreviaDaConversa
      v-if="escolhido"
      :key="escolhido.id"
      class="lg:sticky lg:top-0"
      :passo="escolhido"
      :passos="passos"
      :thesis-id="thesisId"
      @ir="seguir"
    >
      <Button
        data-testid="pergunta-editar"
        sm
        faded
        slate
        :label="t('RAMON.TESES.EDITAR_PERGUNTA')"
        @click="edicao = { passo: escolhido }"
      />
      <span class="flex-1" />
      <button
        v-tooltip.top="t('RAMON.ROTEIRO_IA.EDITOR.MOVER_CIMA')"
        type="button"
        data-testid="pergunta-subir"
        :class="BOTAO_ICONE"
        :aria-label="t('RAMON.ROTEIRO_IA.EDITOR.MOVER_CIMA')"
        :disabled="indice <= 0"
        @click="mover(-1)"
      >
        <span class="i-lucide-chevron-up size-4" />
      </button>
      <button
        v-tooltip.top="t('RAMON.ROTEIRO_IA.EDITOR.MOVER_BAIXO')"
        type="button"
        data-testid="pergunta-descer"
        :class="BOTAO_ICONE"
        :aria-label="t('RAMON.ROTEIRO_IA.EDITOR.MOVER_BAIXO')"
        :disabled="indice === vizinhos.length - 1"
        @click="mover(1)"
      >
        <span class="i-lucide-chevron-down size-4" />
      </button>
    </PreviaDaConversa>

    <Janela
      v-if="edicao"
      class="!w-[47.5rem]"
      :titulo="
        edicao.passo
          ? t('RAMON.TESES.EDITAR_PERGUNTA')
          : t('RAMON.TESES.NOVA_PERGUNTA')
      "
      @cancel="edicao = null"
    >
      <p
        v-if="edicao.passo && escopo === null"
        data-testid="pergunta-comum-aviso"
        class="mb-3"
        :class="[AVISO, TOM.amber]"
      >
        {{ t('RAMON.TESES.VALE_PARA_TODAS') }}
      </p>
      <label
        v-if="!edicao.passo"
        class="mb-3 flex items-center gap-2 text-n-slate-12"
        :class="TEXTO_UI"
      >
        <input
          v-model="edicao.comum"
          type="checkbox"
          data-testid="pergunta-comum"
        />
        {{ t('RAMON.TESES.PERGUNTA_COMUM') }}
      </label>
      <RoteiroPassoForm
        :passo="edicao.passo"
        :destinos="destinosDe(passos, escopo)"
        :calculadoras="calculadoras"
        :salvando="salvando"
        @salvar="salvar"
        @cancelar="edicao = null"
      />
      <Button
        v-if="edicao.passo"
        data-testid="pergunta-remover"
        sm
        ghost
        ruby
        icon="i-lucide-trash-2"
        class="-ms-3 mt-2"
        :label="t('RAMON.ROTEIRO_IA.EDITOR.REMOVER')"
        @click="aRemover = edicao.passo"
      />
    </Janela>
    <ConfirmModal
      v-if="aRemover"
      :title="t('RAMON.ROTEIRO_IA.EDITOR.REMOVER_CONFIRMA')"
      :message="
        aRemover.thesis_id === null ? t('RAMON.TESES.VALE_PARA_TODAS') : ''
      "
      :confirm-label="t('RAMON.ROTEIRO_IA.EDITOR.REMOVER')"
      @confirm="remover"
      @cancel="aRemover = null"
    />
  </div>
</template>
