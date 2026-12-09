<script setup>
import { ref, computed } from 'vue';
import { useMapGetter } from 'dashboard/composables/store';
import Button from 'dashboard/components-next/button/Button.vue';
import Janela from '../Janela.vue';
import {
  BOTAO_PERIGO,
  SELECT,
  TEXTAREA,
  RODAPE_JANELA,
} from '../../helpers/ui';

const props = defineProps({
  lostReasons: { type: Array, default: () => [] },
});
const emit = defineEmits(['confirmMove', 'cancelMove']);
// O "Outro" e o separador do detalhe vêm do servidor: o texto gravado não depende do idioma da tela.
const formato = useMapGetter('leadConfig/getLostReasonFormato');

// "Outro": texto livre obrigatório quando nenhum motivo da lista serve.
const OUTRO = 'outro';
const reasonId = ref(null);
const detail = ref('');

const isOutro = computed(() => reasonId.value === OUTRO);
// O "Outro" do catálogo (seed) já é o "Outro" da janela, com detalhe: não aparece duas vezes.
const motivos = computed(() =>
  props.lostReasons.filter(r => r.name !== formato.value.outro)
);
const reasonName = computed(() =>
  isOutro.value
    ? formato.value.outro
    : motivos.value.find(r => r.id === reasonId.value)?.name
);
// Sem motivo, não confirma (regra 06/10: perdido sempre com motivo).
const canConfirm = computed(
  () => !!reasonName.value && (!isOutro.value || !!detail.value.trim())
);

const confirm = () => {
  if (!canConfirm.value) return;
  // Concatena "Motivo — detalhe" quando há um detalhe livre.
  const text = detail.value.trim()
    ? `${reasonName.value}${formato.value.separador}${detail.value.trim()}`
    : reasonName.value;
  emit('confirmMove', { lostReason: text });
};

// Esc cancela (reverte o drag) e fecha só esta janela — exceto com detalhe
// digitado: Esc por reflexo não descarta o texto (sai pelo "Cancelar").
const aoEsc = () => {
  if (detail.value.trim() !== '') return;
  emit('cancelMove');
};
</script>

<template>
  <Janela :titulo="$t('RAMON.FUNIL.LOST.TITLE')" @cancel="aoEsc">
    <!-- sem motivos cadastrados: aponta pra tela de Motivos; o "Outro" segue valendo -->
    <div v-if="!motivos.length" class="mb-3">
      <p data-testid="lost-no-reasons" class="mb-1 text-sm text-n-slate-11">
        {{ $t('RAMON.FUNIL.LOST.NO_REASONS') }}
      </p>
      <router-link
        :to="{ name: 'ramon_motivos_perda' }"
        class="text-sm font-medium text-n-blue-11 hover:underline"
      >
        {{ $t('RAMON.FUNIL.LOST.CONFIG_LINK') }}
      </router-link>
    </div>
    <div class="flex flex-col gap-3">
      <select
        v-model="reasonId"
        data-testid="lost-reason-select"
        :class="SELECT"
      >
        <option :value="null" disabled>
          {{ $t('RAMON.FUNIL.LOST.PICK') }}
        </option>
        <option v-for="r in motivos" :key="r.id" :value="r.id">
          {{ r.name }}
        </option>
        <option :value="OUTRO">{{ $t('RAMON.FUNIL.LOST.OTHER') }}</option>
      </select>
      <textarea
        v-model="detail"
        data-testid="lost-reason-detail"
        rows="2"
        maxlength="500"
        :placeholder="
          isOutro
            ? $t('RAMON.FUNIL.LOST.OTHER_PLACEHOLDER')
            : $t('RAMON.FUNIL.LOST.DETAIL_PLACEHOLDER')
        "
        class="resize-none"
        :class="TEXTAREA"
      />
    </div>
    <div :class="RODAPE_JANELA">
      <Button
        data-testid="lost-reason-cancel"
        sm
        faded
        slate
        :label="$t('RAMON.FUNIL.LOST.CANCEL')"
        @click="emit('cancelMove')"
      />
      <Button
        data-testid="lost-reason-confirm"
        sm
        ruby
        :class="BOTAO_PERIGO"
        :label="$t('RAMON.FUNIL.LOST.CONFIRM')"
        :disabled="!canConfirm"
        @click="confirm"
      />
    </div>
  </Janela>
</template>
