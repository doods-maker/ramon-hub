<script setup>
// Painel dos agentes: o foreman-vision da esteira em tela cheia (ADR 0013).
// Quem barra de verdade é o portão no Caddy; aqui só se decide o que mostrar.
// As aprovações moram numa aba do painel; esta página é a ponte (ADR 0016).
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import RamonPageHeader from '../components/RamonPageHeader.vue';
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
  <section class="flex flex-col w-full h-full min-h-0 p-2 sm:p-6">
    <!-- celular (7.9): moldura de 8 no celular; os botões dos aceites moram no painel (iframe) -->
    <RamonPageHeader
      compact
      :title="t('RAMON.AGENTES.TITLE')"
      :subtitle="t('RAMON.AGENTES.SUBTITLE')"
    />
    <iframe
      v-if="url"
      ref="painel"
      :src="url"
      :title="t('RAMON.AGENTES.TITLE')"
      referrerpolicy="no-referrer"
      class="flex-1 w-full min-h-0 border rounded-xl border-n-weak"
    />
    <AvisoFalha
      v-else-if="erro"
      class="self-start"
      :frase="t('RAMON.AGENTES.ERRO_CARGA')"
      @tentar="tentar"
    />
    <span
      v-else-if="!carregado"
      data-testid="agentes-carregando"
      aria-busy="true"
      :aria-label="t('RAMON.AGENTES.CARREGANDO')"
      class="flex-1 w-full min-h-0 rounded-xl"
      :class="ESQUELETO"
    />
    <p v-else class="text-sm text-n-slate-11">
      {{ t('RAMON.AGENTES.SEM_ACESSO') }}
    </p>
  </section>
</template>
