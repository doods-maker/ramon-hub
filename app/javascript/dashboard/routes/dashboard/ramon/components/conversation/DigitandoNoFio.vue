<script setup>
import { computed } from 'vue';
import { tipoDoAutor } from '../../helpers/fio';
import AvatarDaMensagem from './AvatarDaMensagem.vue';

const props = defineProps({
  pessoa: { type: Object, required: true },
  rotulo: { type: String, required: true },
  selo: { type: Boolean, default: false },
});

const lado = computed(() =>
  tipoDoAutor({
    messageType: props.pessoa.type === 'contact' ? 0 : 1,
    sender: props.pessoa,
  })
);
const doContato = computed(() => lado.value === 'contato');
</script>

<template>
  <li
    class="flex items-end gap-2 mb-4 list-none"
    :class="doContato ? 'justify-start' : 'justify-end'"
  >
    <AvatarDaMensagem
      :class="{ 'order-last': !doContato }"
      :tipo="lado"
      :nome="pessoa.name"
      :foto="pessoa.avatar_url || pessoa.thumbnail"
      :tamanho="28"
      :selo="selo && doContato"
    />
    <div
      data-testid="digitando"
      role="status"
      :aria-label="rotulo"
      class="inline-flex items-center justify-center gap-1 w-14 h-9 rounded-full"
      :class="
        doContato
          ? 'bg-[rgb(var(--ramon-recebida))] border border-[rgb(var(--ramon-recebida-borda))]'
          : 'bg-[rgb(var(--ramon-enviada))]'
      "
    >
      <i
        v-for="n in 3"
        :key="n"
        data-testid="digitando-ponto"
        class="size-1.5 rounded-full bg-[rgb(var(--ramon-digitando))] ramon-digitando-ponto"
      />
    </div>
  </li>
</template>
