<script setup>
// Substituto do window.confirm, no padrão "confirmar ou desfazer" (Astryx).
// Mora sobre a Janela do kit (<dialog> nativo): Esc fecha só ela, clicar fora
// não fecha e o foco volta ao botão de origem ao sair.
import { ref, onMounted } from 'vue';
import Button from 'dashboard/components-next/button/Button.vue';
import Janela from './Janela.vue';
import { RODAPE_JANELA } from '../helpers/ui';

const props = defineProps({
  title: { type: String, required: true },
  message: { type: String, default: '' },
  // O verbo da ação ("Excluir lead", "Descartar gravação"), nunca "OK".
  confirmLabel: { type: String, required: true },
  // ruby = destrutivo (padrão); blue = ação consequente mas não destrutiva.
  confirmColor: { type: String, default: 'ruby' },
  // Terceira saída opcional (ex.: "Abrir no meu rascunho"), entre cancelar e
  // confirmar — secundário azul.
  altLabel: { type: String, default: '' },
  // Rótulo do "Cancelar" quando a ação também se chama cancelar (ex.:
  // "Cancelar reunião" → "Manter reunião").
  cancelLabel: { type: String, default: '' },
  // Campo obrigatório no slot (ex.: motivo) ainda vazio: segura o confirmar.
  confirmDisabled: { type: Boolean, default: false },
});
const emit = defineEmits(['confirm', 'cancel', 'alt']);

// Vermelho: foco no Cancelar (um Enter distraído não exclui). Azul: foco no
// confirmar, Enter confirma.
const cancelButton = ref(null);
const confirmButton = ref(null);
onMounted(() => {
  const alvo = props.confirmColor === 'ruby' ? cancelButton : confirmButton;
  alvo.value?.$el?.focus();
});
</script>

<template>
  <Janela
    :titulo="title"
    :class="altLabel ? '!w-[28rem]' : ''"
    @cancel="emit('cancel')"
  >
    <p v-if="message" class="text-sm text-n-slate-11">{{ message }}</p>
    <slot />
    <div :class="RODAPE_JANELA">
      <Button
        ref="cancelButton"
        data-testid="confirm-modal-cancel"
        sm
        faded
        slate
        :label="cancelLabel || $t('RAMON.MODAL.CANCEL')"
        @click="emit('cancel')"
      />
      <Button
        v-if="altLabel"
        data-testid="confirm-modal-alt"
        sm
        faded
        blue
        :label="altLabel"
        @click="emit('alt')"
      />
      <Button
        ref="confirmButton"
        data-testid="confirm-modal-confirm"
        sm
        :color="confirmColor"
        :label="confirmLabel"
        :disabled="confirmDisabled"
        @click="emit('confirm')"
      />
    </div>
  </Janela>
</template>
