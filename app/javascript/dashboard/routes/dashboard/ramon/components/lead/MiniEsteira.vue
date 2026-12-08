<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { segmentosDaEsteira } from '../../helpers/stage';

const props = defineProps({
  stages: { type: Array, default: () => [] },
  currentId: { type: Number, default: null },
});
defineOptions({ name: 'MiniEsteira' });

const { t } = useI18n();
const seg = computed(() => segmentosDaEsteira(props.stages, props.currentId));
// Perda ou etapa desconhecida (0 feitos): barra vazia, nada a ler.
const rotulo = computed(() =>
  seg.value.feitos
    ? t('RAMON.FUNIL.ETAPA_DE', { n: seg.value.feitos, total: seg.value.total })
    : null
);
</script>

<template>
  <div
    class="ramon-prog"
    data-testid="mini-esteira"
    :role="rotulo ? 'img' : null"
    :aria-label="rotulo"
    :aria-hidden="rotulo ? null : 'true'"
  >
    <i
      v-for="n in seg.total"
      :key="n"
      data-testid="mini-esteira-barra"
      :class="{ 'bg-n-sunken': n > seg.feitos }"
      :style="n <= seg.feitos ? { backgroundColor: seg.cor } : undefined"
    />
  </div>
</template>
