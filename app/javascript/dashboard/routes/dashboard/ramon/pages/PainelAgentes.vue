<script setup>
// Painel dos agentes: o foreman-vision da esteira em tela cheia (ADR 0013).
// Quem barra de verdade é o portão no Caddy; aqui só se decide o que mostrar.
// As aprovações moram numa aba do painel; esta página é a ponte (ADR 0016).
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import { ESQUELETO } from '../helpers/ui';
import { usePainelAgentes } from '../composables/usePainelAgentes';
import { usePonteAprovacoes } from '../composables/usePonteAprovacoes';

defineOptions({ name: 'RamonPainelAgentes' });

const { t } = useI18n();
const { url, carregado, erro, tentar } = usePainelAgentes();
const painel = ref(null);
usePonteAprovacoes(painel, url);
</script>

<template>
  <PaginaIntranet
    :titulo="t('RAMON.AGENTES.TITLE')"
    :subtitulo="t('RAMON.AGENTES.SUBTITLE')"
    largura="quadro"
  >
    <!-- quadro (7.1): o painel vai de borda a borda, também no celular (7.9); os botões dos
         aceites moram no painel (iframe) -->
    <iframe
      v-if="url"
      ref="painel"
      :src="url"
      :title="t('RAMON.AGENTES.TITLE')"
      referrerpolicy="no-referrer"
      class="flex-1 w-full min-h-0"
    />
    <AvisoFalha
      v-else-if="erro"
      class="m-4 self-start"
      :frase="t('RAMON.AGENTES.ERRO_CARGA')"
      @tentar="tentar"
    />
    <span
      v-else-if="!carregado"
      data-testid="agentes-carregando"
      aria-busy="true"
      :aria-label="t('RAMON.AGENTES.CARREGANDO')"
      class="flex-1 w-full min-h-0"
      :class="ESQUELETO"
    />
    <p v-else class="m-4 text-sm text-n-slate-11">
      {{ t('RAMON.AGENTES.SEM_ACESSO') }}
    </p>
  </PaginaIntranet>
</template>
