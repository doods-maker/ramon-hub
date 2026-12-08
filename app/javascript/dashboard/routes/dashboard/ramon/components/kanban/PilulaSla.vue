<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { duracaoCurta } from '../../helpers/cartaoLead';
import { TOM } from '../../helpers/ui';

// Pílula de SLA do cartão e da Lista. estado = { tipo: 'restam' | 'estourado', ms } ou null.
const props = defineProps({
  estado: { type: Object, default: null },
});

const { t } = useI18n();

const pilula = computed(() => {
  const { estado } = props;
  if (!estado) return null;
  const { n, unidade } = duracaoCurta(estado.ms);
  // eslint-disable-next-line @intlify/vue-i18n/no-dynamic-keys -- só DURACAO_MIN ou DURACAO_H, as duas literais
  const texto = t(
    unidade === 'min'
      ? 'RAMON.KANBAN.CARD.DURACAO_MIN'
      : 'RAMON.KANBAN.CARD.DURACAO_H',
    { n }
  );
  return estado.tipo === 'restam'
    ? {
        tom: TOM.amber,
        texto,
        title: t('RAMON.KANBAN.SLA.REMAINING', { time: texto }),
      }
    : {
        tom: TOM.ruby,
        texto: t('RAMON.KANBAN.SLA.HA', { tempo: texto }),
        title: t('RAMON.KANBAN.SLA.OVERDUE_SINCE', { time: texto }),
      };
});
</script>

<!-- Sem SLA a pílula não existe: o cartão e a Lista não reservam o lugar dela. -->
<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <span
    v-if="pilula"
    data-testid="sla-pill"
    :title="pilula.title"
    class="inline-flex items-center gap-[3px] h-[18px] px-[5px] rounded-md shrink-0 text-[11px] font-medium font-mono tabular-nums leading-none"
    :class="pilula.tom"
  >
    <span class="i-lucide-timer size-3" />
    {{ pilula.texto }}
  </span>
</template>
