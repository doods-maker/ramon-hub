<script setup>
// "Subir plano (.json)" (só admin). Por cima de horário futuro com trabalho o backend responde 409
// e a tela pergunta antes de reenviar com `confirmar`.
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import RamonCalendarioAPI from 'dashboard/api/ramonCalendario';
import ConfirmModal from '../ConfirmModal.vue';
import { ARQUIVO } from '../../helpers/ui';
import { mensagemErro } from '../../helpers/erro';

const emit = defineEmits(['changed']);
const { t } = useI18n();
const pendente = ref(null);

const enviar = async (texto, confirmar = false) => {
  try {
    const { data } = await RamonCalendarioAPI.importar(texto, confirmar);
    useAlert(t('RAMON.PLANNER.PLANO.OK', data));
    emit('changed');
  } catch (e) {
    if (e?.response?.status === 409) {
      pendente.value = { texto, editados: e.response.data.editados };
      return;
    }
    useAlert(mensagemErro(e, t('RAMON.PLANNER.PLANO.ERRO')));
  }
};
const subir = async evento => {
  const arquivo = evento.target.files?.[0];
  evento.target.value = '';
  if (arquivo) await enviar(await arquivo.text());
};
const sobrescrever = () => {
  const { texto } = pendente.value;
  pendente.value = null;
  enviar(texto, true);
};
</script>

<template>
  <input
    data-testid="subir-plano"
    type="file"
    accept=".json,application/json"
    :class="ARQUIVO"
    class="max-w-xs"
    :aria-label="t('RAMON.PLANNER.PLANO.SUBIR')"
    @change="subir"
  />
  <ConfirmModal
    v-if="pendente"
    :title="t('RAMON.PLANNER.PLANO.SOBRESCREVER_TITULO')"
    :message="
      t('RAMON.PLANNER.PLANO.SOBRESCREVER_MSG', { n: pendente.editados })
    "
    :confirm-label="t('RAMON.PLANNER.PLANO.SOBRESCREVER')"
    @confirm="sobrescrever"
    @cancel="pendente = null"
  />
</template>
