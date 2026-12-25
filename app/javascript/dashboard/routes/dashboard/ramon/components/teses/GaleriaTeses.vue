<script setup>
// Todas as teses em cartões, por família. Clicar abre o roteiro da tese.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from 'dashboard/components-next/button/Button.vue';
import EstadoVazio from '../EstadoVazio.vue';
import IconeCheio from '../IconeCheio.vue';
import {
  casaComBusca,
  estaAtiva,
  nomeCurto,
  porFamilia,
  resumoDaTese,
  visualDaTese,
} from '../../helpers/teses';
import { passosDe } from '../../helpers/roteiro';
import {
  FOCO_ANEL,
  PONTO,
  TEXTO_META,
  TEXTO_NOME,
  TEXTO_TITULO,
  TEXTO_UI,
} from '../../helpers/ui';

const props = defineProps({
  teses: { type: Array, required: true },
  // null = o roteiro ainda não chegou (ou falhou): sem contagem, em vez de "0 perguntas"
  passos: { type: Array, default: null },
  busca: { type: String, default: '' },
});
const emit = defineEmits(['abrir', 'limpar']);
const { t } = useI18n();

const grupos = computed(() =>
  porFamilia(props.teses.filter(tese => casaComBusca(tese, props.busca))).map(
    ({ familia, teses }) => ({
      familia,
      cartoes: teses.map(tese => {
        return {
          tese,
          icone: visualDaTese(tese).icone,
          nome: nomeCurto(tese.name),
          resumo: resumoDaTese(tese, t),
          perguntas: props.passos && passosDe(props.passos, tese.id).length,
          ativa: estaAtiva(tese),
        };
      }),
    })
  )
);
</script>

<template>
  <EstadoVazio
    v-if="!grupos.length"
    data-testid="teses-vazio"
    icone="i-lucide-search-x"
    :titulo="t('RAMON.TESES.NADA_ACHADO')"
  >
    <Button
      data-testid="teses-limpar"
      sm
      faded
      slate
      :label="t('RAMON.TESES.LIMPAR_BUSCA')"
      @click="emit('limpar')"
    />
  </EstadoVazio>
  <section
    v-for="{ familia, cartoes } in grupos"
    :key="familia"
    class="flex flex-col gap-3"
  >
    <h2 class="m-0 text-n-slate-12" :class="TEXTO_TITULO">
      {{ t(`RAMON.TESES.FAMILIA.${familia.toUpperCase()}`) }}
    </h2>
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <button
        v-for="{ tese, icone, nome, resumo, perguntas, ativa } in cartoes"
        :key="tese.id"
        type="button"
        data-testid="tese-cartao"
        class="ramon-bloco flex min-w-0 flex-col items-start justify-start gap-3 !rounded-xl !p-4 !text-start"
        :class="[`ramon-tese-${familia}`, FOCO_ANEL]"
        :title="tese.name"
        @click="emit('abrir', tese)"
      >
        <IconeCheio grande :cor="`ramon-tese-${familia}`" :icone="icone" />
        <span class="block w-full min-w-0 flex-1">
          <b
            class="block font-semibold"
            :class="[TEXTO_NOME, ativa ? 'text-n-slate-12' : 'text-n-slate-11']"
          >
            {{ nome }}
          </b>
          <span class="line-clamp-2 text-n-slate-11" :class="TEXTO_UI">
            {{ resumo }}
          </span>
        </span>
        <span
          class="flex w-full items-center justify-between gap-2 text-n-slate-11"
          :class="TEXTO_META"
        >
          <span class="tabular-nums">
            {{
              perguntas === null
                ? ''
                : t('RAMON.TESES.PERGUNTAS', { n: perguntas }, perguntas)
            }}
          </span>
          <span class="flex items-center gap-1.5">
            <span
              class="size-2 rounded-full"
              :class="ativa ? PONTO.teal : PONTO.slate"
            />
            {{
              ativa
                ? t('RAMON.PLAYBOOKS.ACTIVE')
                : t('RAMON.PLAYBOOKS.INACTIVE')
            }}
          </span>
        </span>
      </button>
    </div>
  </section>
</template>
