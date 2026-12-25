<script setup>
import { useI18n } from 'vue-i18n';
import { FOCO_ANEL } from '../../helpers/ui';
import { GRUPOS } from '../../helpers/esteira';
import IconeDoGrupo from './IconeDoGrupo.vue';

// Os quatro tipos de trabalho do dia: cor, quantidade e filtro (clicar de novo limpa).
defineProps({
  // { responder: 2, retomar: 2, reuniao: 1, decisao: 26 }; ausente = ainda carregando
  totais: { type: Object, required: true },
});
const grupo = defineModel({ type: String, default: null });
const { t } = useI18n();
</script>

<template>
  <div
    role="group"
    :aria-label="t('RAMON.HOJE.GRUPO.ROTULO')"
    class="grid grid-cols-2 gap-3 xl:grid-cols-4"
  >
    <button
      v-for="{ nome } in GRUPOS"
      :key="nome"
      type="button"
      :data-testid="`grupo-${nome}`"
      class="ramon-bloco flex min-w-0 items-center gap-3 !rounded-xl !p-4 !text-left"
      :class="[`ramon-grupo-${nome}`, FOCO_ANEL]"
      :aria-pressed="grupo === nome"
      @click="grupo = grupo === nome ? null : nome"
    >
      <IconeDoGrupo :grupo="nome" :tamanho="36" />
      <span class="min-w-0">
        <b
          class="block text-2xl font-semibold leading-7 tabular-nums text-n-slate-12"
        >
          {{ totais[nome] ?? '–' }}
        </b>
        <span class="block text-[13px] leading-5 text-n-slate-12">
          {{ t(`RAMON.HOJE.GRUPO.${nome.toUpperCase()}`) }}
        </span>
      </span>
    </button>
  </div>
</template>
