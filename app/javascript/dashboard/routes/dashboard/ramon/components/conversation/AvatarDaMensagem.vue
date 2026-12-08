<script setup>
import { computed, ref, watch } from 'vue';
import Avatar from 'next/avatar/Avatar.vue';
import AvatarIniciais from '../AvatarIniciais.vue';
import SeloWhats from '../SeloWhats.vue';

const props = defineProps({
  tipo: {
    type: String,
    required: true,
    validator: v => ['ia', 'pessoa', 'contato'].includes(v),
  },
  nome: { type: String, default: '' },
  foto: { type: String, default: '' },
  iconName: { type: String, default: '' },
  tamanho: { type: Number, default: 28, validator: v => [16, 28].includes(v) },
  selo: { type: Boolean, default: false },
});

// Foto que não carrega cai nas iniciais pastel do kit (o erro do <img> do Avatar sobe na captura).
const fotoQuebrada = ref(false);
watch(
  () => props.foto,
  () => {
    fotoQuebrada.value = false;
  }
);
// role/aria-label só no ramo da foto; o AvatarIniciais já se anuncia.
const comFoto = computed(
  () =>
    props.tipo !== 'ia' &&
    !!((props.foto && !fotoQuebrada.value) || props.iconName)
);
</script>

<template>
  <span
    class="relative inline-flex shrink-0"
    :role="comFoto ? 'img' : undefined"
    :aria-label="comFoto ? nome : undefined"
    @error.capture="fotoQuebrada = true"
  >
    <Avatar
      v-if="comFoto"
      :name="nome"
      :src="foto"
      :icon-name="iconName"
      :size="tamanho"
      rounded-full
    />
    <AvatarIniciais
      v-else-if="tipo === 'ia'"
      tipo="ia"
      :nome="$t('RAMON.FIO.IA')"
      :tamanho="tamanho"
    />
    <AvatarIniciais v-else tipo="pessoa" :nome="nome" :tamanho="tamanho" />
    <SeloWhats
      v-if="selo"
      :tamanho="12"
      class="absolute -right-0.5 -bottom-0.5"
    />
  </span>
</template>
