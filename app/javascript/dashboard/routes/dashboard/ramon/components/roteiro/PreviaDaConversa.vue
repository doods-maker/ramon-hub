<script setup>
// "Assim o cliente recebe": a pergunta do passo e, para cada resposta, o que o roteiro faz. É só leitura do cadastro,
// a IA não roda aqui (para isso existe a tela Testar). Quem usa põe :key com o id do passo.
import { computed, nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from 'dashboard/components-next/button/Button.vue';
import { perguntaDo, respostasDo, resultadoDa } from '../../helpers/roteiro';
import {
  BOLHA_ENVIADA,
  BOLHA_RECEBIDA,
  CHIP,
  FOCO_ANEL,
  RAIO_BOLHA,
  TEXTO_CORPO,
  TEXTO_META,
  TEXTO_NOME,
  TOM,
} from '../../helpers/ui';

const props = defineProps({
  passo: { type: Object, required: true },
  passos: { type: Array, required: true },
  thesisId: { type: Number, required: true },
});
const emit = defineEmits(['ir']);
const { t, te } = useI18n();

const pergunta = computed(() => perguntaDo(props.passo));
const respostas = computed(() => respostasDo(props.passo));
const escolhida = ref(null);
const resultado = computed(
  () =>
    escolhida.value &&
    resultadoDa(
      escolhida.value.saida,
      props.passo,
      props.passos,
      props.thesisId
    )
);

// O botão clicado some da conversa: o foco fica nela, e o leitor de tela lê o que entrou.
const conversa = ref(null);
const responder = async resposta => {
  escolhida.value = resposta;
  await nextTick();
  conversa.value?.focus({ preventScroll: true });
};

const TOM_DO_EFEITO = {
  SEGUE: 'teal',
  VAI_PARA: 'blue',
  EQUIPE: 'amber',
  REPETE: 'amber',
  INSISTE: 'amber',
  ENCERRA: 'ruby',
  QUALIFICA: 'teal',
  TRIAGEM: 'slate',
};
// Antes de insistir ou perguntar de novo, a IA ainda não usa o texto da saída.
const mensagem = computed(() =>
  ['INSISTE', 'REPETE'].includes(resultado.value?.efeito)
    ? ''
    : escolhida.value?.saida.mensagem
);

const FAIXA = { '<': 'MENOS', '<=': 'ATE', '>': 'MAIS', '>=': 'DESDE' };
const rotulo = valor => {
  if (valor === '*') {
    return t(
      respostas.value.length > 1
        ? 'RAMON.TESES.RESPOSTA.OUTRA'
        : 'RAMON.TESES.RESPOSTA.QUALQUER'
    );
  }
  const faixa = valor.match(/^(<=|>=|<|>)\s*(.+)$/);
  if (faixa) {
    return t(`RAMON.TESES.RESPOSTA.${FAIXA[faixa[1]]}`, { n: faixa[2] });
  }
  const chave = `RAMON.TESES.RESPOSTA.${valor.toUpperCase()}`;
  return /^[a-z0-9_]+$/.test(valor) && te(chave) ? t(chave) : valor;
};
</script>

<template>
  <aside
    data-testid="previa"
    class="min-w-0 overflow-hidden rounded-xl border border-n-weak bg-n-solid-1"
    :aria-label="t('RAMON.TESES.PREVIA')"
  >
    <header
      class="ramon-previa-topo flex items-center gap-3 px-4 py-3 font-semibold"
      :class="TEXTO_NOME"
    >
      <span
        aria-hidden="true"
        class="grid size-7 place-items-center rounded-lg bg-white/20"
      >
        <span class="i-lucide-message-circle size-4" />
      </span>
      {{ t('RAMON.TESES.PREVIA') }}
    </header>
    <div
      ref="conversa"
      tabindex="-1"
      data-testid="previa-conversa"
      class="ramon-previa-fundo flex min-h-64 flex-col items-start gap-3 p-4"
      :class="FOCO_ANEL"
      aria-live="polite"
    >
      <p
        v-if="pergunta.tipo === 'frase'"
        data-testid="previa-frase"
        class="m-0 max-w-[92%] px-4 py-2"
        :class="[RAIO_BOLHA, BOLHA_RECEBIDA, TEXTO_CORPO]"
      >
        {{ pergunta.texto }}
      </p>
      <div
        v-else
        data-testid="previa-resumo"
        class="max-w-[92%] border-dashed px-4 py-2"
        :class="[RAIO_BOLHA, BOLHA_RECEBIDA, TEXTO_CORPO]"
      >
        <p class="mb-1 text-n-slate-11" :class="TEXTO_META">
          {{ t(`RAMON.TESES.PERGUNTA.${pergunta.tipo.toUpperCase()}`) }}
        </p>
        <p class="m-0">{{ pergunta.texto }}</p>
      </div>

      <template v-if="escolhida">
        <p
          class="m-0 max-w-[92%] self-end px-4 py-2"
          :class="[RAIO_BOLHA, BOLHA_ENVIADA, TEXTO_CORPO]"
        >
          {{ rotulo(escolhida.valor) }}
        </p>
        <div
          v-if="mensagem"
          data-testid="previa-mensagem"
          class="max-w-[92%] border-dashed px-4 py-2"
          :class="[RAIO_BOLHA, BOLHA_RECEBIDA, TEXTO_CORPO]"
        >
          <p class="mb-1 text-n-slate-11" :class="TEXTO_META">
            {{ t('RAMON.TESES.A_IA_RESPONDE') }}
          </p>
          <p class="m-0">{{ mensagem }}</p>
        </div>
        <span class="rounded-full bg-n-solid-1">
          <span
            data-testid="previa-efeito"
            :class="[CHIP, TOM[TOM_DO_EFEITO[resultado.efeito]]]"
          >
            {{
              t(`RAMON.TESES.EFEITO.${resultado.efeito}`, {
                passo: resultado.seguinte?.titulo,
              })
            }}
          </span>
        </span>
        <p
          v-if="resultado.efeito === 'ENCERRA'"
          class="m-0 rounded-md bg-n-solid-1 px-2 py-0.5 text-n-slate-11"
          :class="TEXTO_META"
        >
          {{ t('RAMON.TESES.ENCERRA_APOIO') }}
        </p>
        <div class="flex flex-wrap gap-2">
          <Button
            v-if="resultado.seguinte"
            data-testid="previa-proxima"
            sm
            :label="t('RAMON.TESES.PROXIMA')"
            @click="emit('ir', resultado.seguinte)"
          />
          <Button
            v-if="respostas.length > 1"
            data-testid="previa-outra"
            sm
            outline
            slate
            class="!bg-n-solid-1"
            :label="t('RAMON.TESES.OUTRA_RESPOSTA')"
            @click="responder(null)"
          />
        </div>
      </template>
      <template v-else>
        <p
          class="m-0 rounded-md bg-n-solid-1 px-2 py-0.5 text-n-slate-11"
          :class="TEXTO_META"
        >
          {{ t('RAMON.TESES.ESCOLHA_RESPOSTA') }}
        </p>
        <button
          v-for="resposta in respostas"
          :key="resposta.valor"
          type="button"
          data-testid="previa-resposta"
          class="min-h-8 max-w-full rounded-lg border border-solid border-n-weak bg-n-solid-1 !px-3 !py-1 !text-start text-n-slate-12 hover:border-n-strong max-md:min-h-11"
          :class="TEXTO_NOME"
          @click="responder(resposta)"
        >
          {{ rotulo(resposta.valor) }}
        </button>
      </template>
    </div>
    <footer class="flex items-center gap-1 border-t border-n-weak px-4 py-3">
      <slot />
    </footer>
  </aside>
</template>
