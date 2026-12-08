<script setup>
import { computed, ref, useAttrs, useSlots } from 'vue';
import { onClickOutside, onKeyStroke } from '@vueuse/core';
import {
  FOCO_ANEL,
  ICONE_DADO,
  LINHA_DADO,
  LINHA_DADO_ALTA,
  MENU_FLUTUANTE,
  ROTULO_DADO,
  VALOR_DADO,
} from '../../helpers/ui';

const props = defineProps({
  icone: { type: String, default: '' },
  rotulo: { type: String, required: true },
  vazio: { type: Boolean, default: false },
  seta: { type: Boolean, default: false },
  alta: { type: Boolean, default: false },
});

const slots = useSlots();
const attrs = useAttrs();
const raiz = ref(null);
const aberto = ref(false);

const comMenu = computed(() => Boolean(slots.menu));
const clicavel = computed(() => Boolean(attrs.onClick));
// Chevron só quando há o que abrir/editar; foco na linha só com menu ou clique.
const comSeta = computed(() => comMenu.value || props.seta);
const focavel = computed(() => comMenu.value || clicavel.value);
const interativa = computed(() => comSeta.value || clicavel.value);

// ponytail: troca de classe por replace; upgrade = tailwind-merge se virar 3º caso.
const classeLinha = computed(() => [
  props.alta
    ? LINHA_DADO.replace(' h-8', '').replace(' items-center', '')
    : LINHA_DADO,
  props.alta && LINHA_DADO_ALTA,
  'group relative',
  interativa.value && 'cursor-pointer hover:bg-n-hover',
  focavel.value && FOCO_ANEL,
]);
const classeValor = computed(() => {
  let c = VALOR_DADO;
  if (props.vazio) c = c.replace('text-n-slate-12', 'text-n-slate-10');
  if (props.alta)
    c = c.replace('whitespace-nowrap', 'flex-wrap gap-y-1 whitespace-normal');
  return c;
});

const fechar = () => {
  aberto.value = false;
  raiz.value?.focus();
};
const aoClicar = () => {
  if (comMenu.value) aberto.value = !aberto.value;
};
const aoTeclar = () => {
  if (comMenu.value) aberto.value = !aberto.value;
  else raiz.value?.click();
};

onKeyStroke(
  'Escape',
  e => {
    if (!aberto.value) return;
    e.stopPropagation(); // a gaveta do Funil também fecha no Esc
    fechar();
  },
  { target: document }
);
onClickOutside(raiz, () => {
  aberto.value = false;
});
</script>

<template>
  <div
    ref="raiz"
    :class="classeLinha"
    :tabindex="focavel ? 0 : undefined"
    :role="focavel ? 'button' : undefined"
    :aria-haspopup="comMenu ? 'menu' : undefined"
    :aria-expanded="comMenu ? String(aberto) : undefined"
    @click="aoClicar"
    @keydown.enter.self.prevent="aoTeclar"
    @keydown.space.self.prevent="aoTeclar"
  >
    <span v-if="icone" :class="[icone, ICONE_DADO]" aria-hidden="true" />
    <span v-else />
    <span :class="ROTULO_DADO">{{ rotulo }}</span>
    <div data-testid="linha-dado-valor" :class="classeValor">
      <slot />
    </div>
    <span
      v-if="comSeta"
      data-testid="linha-dado-seta"
      class="i-lucide-chevron-down size-3 text-n-slate-10 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
      aria-hidden="true"
    />
    <span v-else />
    <Transition
      enter-active-class="transition-opacity duration-100"
      leave-active-class="transition-opacity duration-100"
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
    >
      <div
        v-if="comMenu && aberto"
        role="menu"
        :class="MENU_FLUTUANTE"
        class="absolute right-1 top-full mt-1 w-[248px]"
        @click.stop
      >
        <slot name="menu" :fechar="fechar" />
      </div>
    </Transition>
  </div>
</template>
