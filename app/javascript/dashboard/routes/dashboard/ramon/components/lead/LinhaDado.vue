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
  VALOR_DADO_ALTO,
} from '../../helpers/ui';

const props = defineProps({
  icone: { type: String, default: '' },
  rotulo: { type: String, required: true },
  vazio: { type: Boolean, default: false },
  seta: { type: Boolean, default: false },
  alta: { type: Boolean, default: false },
});

// Envoltório relative: o popover (role=menu) é irmão da linha (role=button);
// os attrs do pai (class, testid, onClick) vão para a linha.
defineOptions({ inheritAttrs: false });

const slots = useSlots();
const attrs = useAttrs();
const raiz = ref(null);
const envoltorio = ref(null);
const aberto = ref(false);

const comMenu = computed(() => Boolean(slots.menu));
const clicavel = computed(() => Boolean(attrs.onClick));
// Chevron só quando há o que abrir/editar; foco na linha só com menu ou clique.
const comSeta = computed(() => comMenu.value || props.seta);
const focavel = computed(() => comMenu.value || clicavel.value);
const interativa = computed(() => comSeta.value || clicavel.value);

const classeLinha = computed(() => [
  props.alta ? LINHA_DADO_ALTA : LINHA_DADO,
  'group',
  interativa.value && 'cursor-pointer hover:bg-n-hover',
  focavel.value && FOCO_ANEL,
  // controle dentro do valor (select/input): o valor tem overflow-hidden e cortaria o anel dele
  'has-[:focus-visible]:ring-[1.5px] has-[:focus-visible]:ring-n-brand dark:has-[:focus-visible]:ring-n-blue-11',
]);
const classeValor = computed(() => [
  props.alta ? VALOR_DADO_ALTO : VALOR_DADO,
  props.vazio ? 'text-n-slate-10' : 'text-n-slate-12',
]);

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
onClickOutside(envoltorio, () => {
  aberto.value = false;
});
</script>

<template>
  <div ref="envoltorio" class="relative">
    <div
      ref="raiz"
      data-testid="linha-dado"
      v-bind="attrs"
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
    </div>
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
      >
        <slot name="menu" :fechar="fechar" />
      </div>
    </Transition>
  </div>
</template>
