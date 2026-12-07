<script setup>
// Data comemorativa/evento do dia: criar, editar ou apagar (só admin). Casca igual à dos outros diálogos.
import { onMounted, ref } from 'vue';
import { onKeyStroke } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import Button from 'dashboard/components-next/button/Button.vue';
import {
  CAMPO,
  FUNDO_JANELA,
  JANELA,
  RODAPE_JANELA,
  ROTULO,
  TEXTAREA,
  TITULO_JANELA,
} from '../../helpers/ui';

const props = defineProps({
  evento: { type: Object, default: null },
  data: { type: String, required: true },
});
const emit = defineEmits(['salvar', 'apagar', 'close']);
const { t } = useI18n();

const titulo = ref(props.evento?.titulo || '');
const nota = ref(props.evento?.nota || '');
const campo = ref(null);
onMounted(() => campo.value?.focus());
onKeyStroke('Escape', () => emit('close'));
const salvar = () => {
  if (!titulo.value.trim()) return;
  emit('salvar', {
    data: props.data,
    titulo: titulo.value.trim(),
    nota: nota.value,
  });
};
</script>

<template>
  <div :class="FUNDO_JANELA" @click.self="emit('close')">
    <div :class="JANELA" class="flex flex-col gap-3">
      <h3 :class="TITULO_JANELA" class="!mb-0">
        {{
          t(
            evento
              ? 'RAMON.PLANNER.EVENTO.EDITAR'
              : 'RAMON.PLANNER.EVENTO.CRIAR',
            { data: data.split('-').reverse().join('/') }
          )
        }}
      </h3>
      <label :class="ROTULO">
        {{ t('RAMON.PLANNER.EVENTO.TITULO') }}
        <input
          ref="campo"
          v-model="titulo"
          data-testid="evento-titulo"
          :class="CAMPO"
          @keydown.enter="salvar"
        />
      </label>
      <label :class="ROTULO">
        {{ t('RAMON.PLANNER.EVENTO.NOTA') }}
        <textarea
          v-model="nota"
          data-testid="evento-nota"
          rows="3"
          :class="TEXTAREA"
        />
      </label>
      <div :class="RODAPE_JANELA" class="!mt-1">
        <Button
          v-if="evento"
          data-testid="evento-apagar"
          sm
          faded
          ruby
          class="me-auto"
          :label="t('RAMON.PLANNER.EVENTO.APAGAR')"
          @click="emit('apagar', evento.id)"
        />
        <Button
          sm
          faded
          slate
          :label="t('RAMON.MODAL.CANCEL')"
          @click="emit('close')"
        />
        <Button
          data-testid="evento-salvar"
          sm
          :disabled="!titulo.trim()"
          :label="t('RAMON.PLANNER.EVENTO.SALVAR')"
          @click="salvar"
        />
      </div>
    </div>
  </div>
</template>
