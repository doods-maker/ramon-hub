<script setup>
// Substituto do window.prompt: pergunta um nome na Janela do kit (Esc fecha
// só ela, clicar fora não fecha).
import { ref, nextTick, onMounted } from 'vue';
import Button from 'dashboard/components-next/button/Button.vue';
import Janela from './Janela.vue';
import { CAMPO, RODAPE_JANELA } from '../helpers/ui';

defineProps({
  title: { type: String, required: true },
  placeholder: { type: String, default: '' },
  confirmLabel: { type: String, required: true },
});
const emit = defineEmits(['confirm', 'cancel']);

const name = ref('');
const input = ref(null);

const confirm = () => {
  const value = name.value.trim();
  if (!value) return;
  emit('confirm', value);
};

onMounted(() => {
  nextTick(() => input.value?.focus());
});
</script>

<template>
  <Janela :titulo="title" @cancel="emit('cancel')">
    <input
      ref="input"
      v-model="name"
      data-testid="name-prompt-input"
      :class="CAMPO"
      :placeholder="placeholder"
      @keyup.enter="confirm"
    />
    <div :class="RODAPE_JANELA">
      <Button
        data-testid="name-prompt-cancel"
        sm
        faded
        slate
        :label="$t('RAMON.MODAL.CANCEL')"
        @click="emit('cancel')"
      />
      <Button
        data-testid="name-prompt-confirm"
        sm
        :label="confirmLabel"
        :disabled="!name.trim()"
        @click="confirm"
      />
    </div>
  </Janela>
</template>
