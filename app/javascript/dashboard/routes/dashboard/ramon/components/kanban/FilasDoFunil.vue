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
import { TEXTO_TOM, TEXTO_UI, TOM } from '../../helpers/ui';
import { ABA_QUADRO, FILAS_DO_FUNIL } from '../../helpers/quadroFunil';

const props = defineProps({
  // GET ramon_filas; vazio enquanto não chega: os botões abrem a fila mesmo sem número
  resumo: { type: Object, default: () => ({}) },
  falhou: { type: Boolean, default: false },
  // nome da fila aberta; '' = nenhuma
  ativa: { type: String, default: '' },
});
const emit = defineEmits(['escolher', 'resgatado', 'tentar']);

const { t } = useI18n();
const router = useRouter();
const { isAdmin } = useAdmin();

// "Para eu validar" é só de quem valida: espera a resposta (se ela falhou, aparece, e o servidor filtra).
const filas = computed(() =>
  FILAS_DO_FUNIL.map(f => ({ ...f, ...props.resumo[f.nome] })).filter(
    fila => fila.nome !== 'para_validar' || (fila.visivel ?? props.falhou)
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
        class="inline-flex items-center gap-1.5 aria-pressed:ring-2 aria-pressed:ring-current disabled:cursor-not-allowed disabled:!bg-transparent disabled:!text-n-slate-10"
        :class="[ABA_QUADRO, TOM[fila.tom]]"
        :aria-pressed="fila.nome === ativa"
        :disabled="fila.total === 0 && fila.nome !== ativa"
        @click="emit('escolher', fila.nome === ativa ? '' : fila.nome)"
      >
        <span class="size-3.5" :class="fila.icone" aria-hidden="true" />
        <span :class="fila.total !== 0 && 'text-n-slate-12'">
          {{ t(`RAMON.FUNIL.FILAS.${fila.nome.toUpperCase()}`) }}
        </span>
        <span
          v-if="fila.total !== undefined"
          class="font-semibold tabular-nums"
        >
          {{ fila.total }}
        </span>
      </button>
      <Button
        v-if="falhou"
        data-testid="filas-tentar"
        xs
        ghost
        slate
        icon="i-lucide-refresh-cw"
        :label="t('RAMON.LISTA.ERRO.TENTAR')"
        :title="t('RAMON.FUNIL.FILAS.ERRO')"
        @click="emit('tentar')"
      />
    </div>
    <div
      v-if="ativa === 'prescrevendo' && prescrevendo"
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
