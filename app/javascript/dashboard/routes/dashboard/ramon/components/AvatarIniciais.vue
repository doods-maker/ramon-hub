<script setup>
import { computed } from 'vue';
import { removeEmoji } from 'shared/helpers/emoji';
import { corDoNome } from '../helpers/corDoNome';
import { AVATAR_IA } from '../helpers/ui';

const props = defineProps({
  nome: { type: String, required: true },
  tamanho: {
    type: Number,
    default: 40,
    validator: v => [16, 20, 24, 28, 32, 36, 40, 56].includes(v),
  },
  // cor cheia com letra branca (cartão do Funil); o padrão é o pastel
  forte: { type: Boolean, default: false },
  tipo: {
    type: String,
    default: 'pessoa',
    validator: v =>
      ['pessoa', 'ia', 'integracao', 'integracao-evento'].includes(v),
  },
});

const CAIXA = {
  16: 'size-4',
  20: 'size-5',
  24: 'size-6',
  28: 'size-7',
  32: 'size-8',
  36: 'size-9',
  40: 'size-10',
  56: 'size-14',
};
const LETRA_PESSOA = {
  16: 'text-[8px]',
  20: 'text-[9px]',
  24: 'text-[10px]',
  28: 'text-[11px]',
  32: 'text-[11.5px]',
  36: 'text-[13px]',
  40: 'text-sm',
  56: 'text-xl',
};
const LETRA_INTEGRACAO = {
  16: 'text-[6.5px]',
  20: 'text-[8.5px]',
  24: 'text-[10px]',
  28: 'text-[12px]',
  32: 'text-[13.5px]',
  36: 'text-[15px]',
  40: 'text-[17px]',
  56: 'text-[23.5px]',
};
const TIPO = {
  pessoa: 'rounded-full',
  ia: AVATAR_IA,
  integracao: 'rounded-[25%] bg-n-sunken text-n-slate-12',
  // Ícone da integração na linha de evento do fio: cartão com contorno (ia.html:41).
  'integracao-evento':
    'rounded-[25%] bg-n-card text-n-slate-12 ring-1 ring-inset ring-n-strong',
};
const LETRA = {
  integracao: LETRA_INTEGRACAO,
  // ponytail: a linha de evento só usa 16 (letra 9 do ia.html:41); outro lado → completar o mapa.
  'integracao-evento': { 16: 'text-[9px]' },
};
const PARTICULA = /^(de|da|do|das|dos|e|dr|dra|sr|sra)\.?$/i;

const palavras = computed(() =>
  (removeEmoji(props.nome) || '')
    .normalize('NFC')
    .trim()
    .split(/\s+/)
    .filter(p => /\p{L}/u.test(p) && !PARTICULA.test(p))
);

const letras = p => Array.from(p).filter(c => /\p{L}/u.test(c));

const iniciais = computed(() => {
  const [primeira] = palavras.value;
  if (!primeira) return '?';
  const ultima = palavras.value[palavras.value.length - 1];
  const r =
    palavras.value.length === 1
      ? letras(primeira).slice(0, 2)
      : [letras(primeira)[0], letras(ultima)[0]];
  return r.join('').toUpperCase();
});

const texto = computed(() =>
  props.tipo.startsWith('integracao') ? iniciais.value[0] : iniciais.value
);

const classes = computed(() => [
  'inline-grid shrink-0 select-none place-items-center font-semibold leading-none tracking-[-0.01em]',
  CAIXA[props.tamanho],
  (LETRA[props.tipo] || LETRA_PESSOA)[props.tamanho],
  TIPO[props.tipo],
  props.tipo === 'pessoa' &&
    (props.forte ? 'ramon-avatar-forte' : 'ramon-avatar-iniciais'),
]);
</script>

<template>
  <span
    role="img"
    :aria-label="nome"
    :class="classes"
    :style="tipo === 'pessoa' ? { '--c': corDoNome(nome) } : undefined"
  >
    <span
      v-if="tipo === 'ia'"
      class="i-lucide-bot size-[62%]"
      aria-hidden="true"
    />
    <template v-else>{{ texto }}</template>
  </span>
</template>
