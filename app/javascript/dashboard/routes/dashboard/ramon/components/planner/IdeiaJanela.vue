<script setup>
// "+ Peça": cria uma IDEIA na fila de temas (texto + tese). Vira pauta quando o Eduardo aprovar.
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import RamonTemasAPI from 'dashboard/api/ramonTemas';
import ConfirmModal from '../ConfirmModal.vue';
import { CAMPO, ROTULO } from '../../helpers/ui';
import { mensagemErro } from '../../helpers/erro';

const emit = defineEmits(['changed', 'close']);
const { t } = useI18n();
const texto = ref('');
const tese = ref('');
const salvando = ref(false);
const salvar = async () => {
  if (salvando.value) return;
  salvando.value = true;
  try {
    await RamonTemasAPI.criar({
      texto: texto.value.trim(),
      tese: tese.value.trim(),
    });
    emit('changed');
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.PLANNER.GRAVAR_ERRO')));
  } finally {
    salvando.value = false;
  }
};
</script>

<template>
  <ConfirmModal
    :title="t('RAMON.PLANNER.IDEIA.TITULO')"
    :confirm-label="t('RAMON.PLANNER.IDEIA.SALVAR')"
    confirm-color="blue"
    foco-no-confirmar
    :confirm-disabled="!texto.trim() || salvando"
    @confirm="salvar"
    @cancel="emit('close')"
  >
    <div class="mt-2 flex flex-col gap-3">
      <label :class="ROTULO">
        {{ t('RAMON.PLANNER.IDEIA.TEXTO') }}
        <input v-model="texto" data-testid="ideia-texto" :class="CAMPO" />
      </label>
      <label :class="ROTULO">
        {{ t('RAMON.PLANNER.IDEIA.TESE') }}
        <input v-model="tese" data-testid="ideia-tese" :class="CAMPO" />
      </label>
    </div>
  </ConfirmModal>
</template>
