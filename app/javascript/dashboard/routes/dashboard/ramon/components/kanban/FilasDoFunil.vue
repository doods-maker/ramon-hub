<script setup>
// Filas do Funil (25/12/2026): Prescrevendo, Falta documento e Para eu validar, com contador.
// Substituem as telas Radar, Pós-venda e Validação. Com Prescrevendo aberta aparecem os dois
// valores por mês e, para o administrador, a campanha de resgate: ela só etiqueta os contatos
// (resgate-prescricao) e abre as campanhas; quem monta e envia é a pessoa.
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import { useAdmin } from 'dashboard/composables/useAdmin';
import RamonPrescriptionRadarAPI from 'dashboard/api/ramonPrescriptionRadar';
import Button from 'dashboard/components-next/button/Button.vue';
import ConfirmModal from '../ConfirmModal.vue';
import { brlCompact } from '../../helpers/currency';
import { TEXTO_TOM, TEXTO_UI } from '../../helpers/ui';
import {
  ABA_QUADRO,
  ABA_QUADRO_ATIVA,
  ABA_QUADRO_INATIVA,
  FILAS_DO_FUNIL,
} from '../../helpers/quadroFunil';

const props = defineProps({
  // GET ramon_filas
  resumo: { type: Object, required: true },
  // nome da fila aberta; '' = nenhuma
  ativa: { type: String, default: '' },
});
const emit = defineEmits(['escolher', 'resgatado']);

const { t } = useI18n();
const router = useRouter();
const { isAdmin } = useAdmin();

const filas = computed(() =>
  FILAS_DO_FUNIL.map(nome => ({ nome, ...props.resumo[nome] })).filter(
    fila => fila.visivel !== false
  )
);
const prescrevendo = computed(() => props.resumo.prescrevendo);
const valores = computed(() => [
  {
    chave: 'SUMMARY_BLEEDING',
    valor: prescrevendo.value.mensal_prescrevendo,
    tom: 'ruby',
  },
  {
    chave: 'SUMMARY_RISK',
    valor: prescrevendo.value.mensal_em_risco,
    tom: 'amber',
  },
]);
const contagemResgate = computed(() => ({
  n: prescrevendo.value.contatos_resgate,
  m: prescrevendo.value.total,
}));

const confirmando = ref(false);
const etiquetando = ref(false);
const resgatar = async () => {
  if (etiquetando.value) return;
  etiquetando.value = true;
  try {
    const { data } = await RamonPrescriptionRadarAPI.resgate();
    confirmando.value = false;
    useAlert(t('RAMON.RADAR.CAMPAIGN_DONE', { n: data.count }));
    emit('resgatado');
    router.push({ name: 'campaigns_whatsapp_index' });
  } catch (e) {
    useAlert(t('RAMON.RADAR.CAMPAIGN_ERROR'));
  } finally {
    etiquetando.value = false;
  }
};
</script>

<template>
  <!-- contents: os botões ficam na faixa de quadros e o detalhe quebra para a linha de baixo -->
  <div class="contents">
    <div
      role="group"
      data-testid="filas-do-funil"
      class="flex shrink-0 items-center gap-1 border-s border-n-weak ps-2"
      :aria-label="t('RAMON.FUNIL.FILAS.ROTULO')"
    >
      <button
        v-for="fila in filas"
        :key="fila.nome"
        type="button"
        :data-testid="`fila-${fila.nome}`"
        class="inline-flex items-center gap-1.5 disabled:cursor-not-allowed disabled:!bg-transparent disabled:!text-n-slate-10"
        :class="[
          ABA_QUADRO,
          fila.nome === ativa ? ABA_QUADRO_ATIVA : ABA_QUADRO_INATIVA,
        ]"
        :aria-pressed="fila.nome === ativa"
        :disabled="!fila.total && fila.nome !== ativa"
        @click="emit('escolher', fila.nome === ativa ? '' : fila.nome)"
      >
        {{ t(`RAMON.FUNIL.FILAS.${fila.nome.toUpperCase()}`) }}
        <span class="font-mono tabular-nums">{{ fila.total }}</span>
      </button>
    </div>
    <div
      v-if="ativa === 'prescrevendo'"
      data-testid="fila-valores"
      class="order-last flex basis-full flex-wrap items-center gap-x-4 gap-y-1 pb-2 text-n-slate-11"
      :class="TEXTO_UI"
    >
      <span v-for="item in valores" :key="item.chave">
        <span
          class="font-mono font-semibold tabular-nums"
          :class="TEXTO_TOM[item.tom]"
        >
          {{ brlCompact(item.valor) }}{{ t('RAMON.RADAR.PER_MONTH') }}
        </span>
        {{ t(`RAMON.RADAR.${item.chave}`) }}
      </span>
      <Button
        v-if="isAdmin"
        data-testid="fila-resgate"
        sm
        faded
        slate
        icon="i-lucide-megaphone"
        class="ms-auto"
        :disabled="!contagemResgate.n"
        :label="t('RAMON.RADAR.CAMPAIGN_CTA', { count: contagemResgate.n })"
        :title="t('RAMON.RADAR.CAMPAIGN_TOOLTIP', contagemResgate)"
        @click="confirmando = true"
      />
    </div>
    <ConfirmModal
      v-if="confirmando"
      :title="t('RAMON.RADAR.CAMPAIGN_MODAL_TITLE')"
      :message="t('RAMON.RADAR.CAMPAIGN_MODAL_MESSAGE', contagemResgate)"
      :confirm-label="t('RAMON.RADAR.CAMPAIGN_MODAL_CONFIRM')"
      :confirm-disabled="etiquetando"
      confirm-color="blue"
      @confirm="resgatar"
      @cancel="confirmando = false"
    />
  </div>
</template>
