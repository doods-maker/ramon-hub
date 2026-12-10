<script setup>
// "Subir plano (.json)" (só admin). Por cima de horário futuro com trabalho o backend responde 409
// e a tela pergunta antes de reenviar com `confirmar`.
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import RamonCalendarioAPI from 'dashboard/api/ramonCalendario';
import Button from 'dashboard/components-next/button/Button.vue';
import ConfirmModal from '../ConfirmModal.vue';
import { mensagemErro } from '../../helpers/erro';

// semBotao: o "Subir plano" mora no "⋯" da página (7.1) e chama abrir(); o seletor e a
// janela ficam aqui, fora do menu (que some ao clicar).
defineProps({ semBotao: { type: Boolean, default: false } });
const emit = defineEmits(['changed']);
const { t } = useI18n();
const pendente = ref(null);
const input = ref(null);
defineExpose({ abrir: () => input.value?.click() });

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
  <Button
    v-if="!semBotao"
    data-testid="subir-plano-botao"
    slate
    faded
    sm
    class="max-sm:!h-11"
    :label="t('RAMON.PLANNER.PLANO.SUBIR')"
    @click="input.click()"
  />
  <input
    ref="input"
    data-testid="subir-plano"
    type="file"
    accept=".json,application/json"
    class="hidden"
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
