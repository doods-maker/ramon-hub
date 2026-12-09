<script setup>
// Pílula de status da conversa (Pendente / Adiada / Resolvida). Só a pele: o
// status em si vem do pai. No Escritório, Pendente leva o motivo. Aberta não tem
// pílula: o botão ao lado e a lista já dizem (Astryx Badge: marcar só o que pede atenção, CV-13).
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { aparenciaDoStatus, textoDoStatus } from '../../helpers/cabecalho';
import { PILULA_STATUS } from '../../helpers/ui';

const props = defineProps({
  status: { type: String, default: 'open' },
  snoozedUntil: { type: [String, Number], default: null },
  escritorio: { type: Boolean, default: false },
  // degrau 680: só o ícone
  soIcone: { type: Boolean, default: false },
  // degrau 780: só "Pendente" (o motivo vai para o subtítulo)
  semMotivo: { type: Boolean, default: false },
});

const { t } = useI18n();
const aparencia = computed(() =>
  aparenciaDoStatus(props.status, props.escritorio)
);
const texto = computed(() => {
  const { chave, params } = textoDoStatus(props.status, props.snoozedUntil);
  return t(chave, params);
});
const rotulo = computed(() =>
  t('RAMON.CABECALHO.STATUS.ARIA', { status: texto.value })
);
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <span
    v-if="status !== 'open'"
    data-testid="pilula-status"
    :class="[PILULA_STATUS, soIcone && 'size-6 justify-center p-0']"
    :aria-label="soIcone ? rotulo : undefined"
    :title="soIcone ? rotulo : undefined"
  >
    <span
      data-testid="pilula-status-icone"
      class="size-3.5 shrink-0"
      :class="[aparencia.icone, aparencia.corIcone]"
    />
    <span v-if="!soIcone">
      {{ texto
      }}<span v-if="aparencia.motivo && !semMotivo">{{
        ` · ${t('RAMON.CABECALHO.STATUS.MOTIVO_ESCRITORIO')}`
      }}</span>
    </span>
  </span>
</template>
