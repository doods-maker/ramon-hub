<script setup>
// Seletor segmentado do kit (Padrões Astryx, "Uma peça por função": 2 a 5 modos excludentes da
// mesma coisa: período, visão, grupo, status). Contrato: o grupo se anuncia (role="group" + nome)
// e cada botão diz se está ligado (aria-pressed). Aba é para trocar de conteúdo; isto, não.
// opcoes = [{ valor, rotulo, testid? }]; o slot recebe { opcao } (ex.: contagem ao lado).
// celular: largura toda e alvo de toque de 44 abaixo de 640.
import {
  FOCO_ANEL_DENTRO,
  SEGMENTADO,
  SEGMENTADO_ATIVO,
  SEGMENTADO_BOTAO,
  SOMBRA_XS,
} from '../helpers/ui';

// Emite sempre, mesmo no que já está ligado (o defineModel engoliria): quem usa pode
// fazer "clicar de novo desliga" (Painel do cliente).
defineProps({
  modelValue: { type: [String, Number], default: null },
  opcoes: { type: Array, required: true },
  rotulo: { type: String, required: true },
  celular: { type: Boolean, default: false },
});
defineEmits(['update:modelValue']);
</script>

<template>
  <div
    role="group"
    :aria-label="rotulo"
    :class="[SEGMENTADO, celular && 'max-sm:h-auto max-sm:w-full']"
  >
    <button
      v-for="opcao in opcoes"
      :key="String(opcao.valor)"
      type="button"
      :data-testid="opcao.testid"
      :aria-pressed="modelValue === opcao.valor"
      class="shrink-0 gap-1.5 whitespace-nowrap px-3"
      :class="[
        SEGMENTADO_BOTAO,
        FOCO_ANEL_DENTRO,
        modelValue === opcao.valor && [SEGMENTADO_ATIVO, SOMBRA_XS],
        celular && 'max-sm:min-h-11 max-sm:flex-1 max-sm:justify-center',
      ]"
      @click="$emit('update:modelValue', opcao.valor)"
    >
      <slot :opcao="opcao">{{ opcao.rotulo }}</slot>
    </button>
  </div>
</template>
