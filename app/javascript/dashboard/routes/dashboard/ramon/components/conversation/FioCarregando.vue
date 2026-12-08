<script setup>
import { useI18n } from 'vue-i18n';
import { RAIO_BOLHA } from '../../helpers/ui';

// mockup conversas.html #carregando: pílula do dia + 5 linhas alternadas, ancoradas embaixo
// do fio (mt-auto no <li> raiz; comentário de template na raiz viraria fragmento).
const LINHAS = [
  { lado: 'esq', largura: 'w-[52%]', altura: 'h-[66px]' },
  { lado: 'dir', largura: 'w-[44%]', altura: 'h-11' },
  { lado: 'esq', largura: 'w-[38%]', altura: 'h-11' },
  { lado: 'dir', largura: 'w-[56%]', altura: 'h-[66px]' },
  { lado: 'esq', largura: 'w-[46%]', altura: 'h-[66px]' },
];
const { t } = useI18n();
</script>

<template>
  <li
    class="list-none mt-auto"
    aria-busy="true"
    :aria-label="t('RAMON.FIO.CARREGANDO')"
    data-testid="fio-carregando"
  >
    <div class="flex justify-center mb-4">
      <span
        data-testid="esq-dia"
        class="block w-14 h-6 rounded-full bg-n-sunken animate-ramon-pulso motion-reduce:animate-none"
      />
    </div>
    <div
      v-for="(linha, i) in LINHAS"
      :key="i"
      data-testid="esq-linha"
      class="flex items-end gap-2 mb-4"
      :class="{ 'flex-row-reverse': linha.lado === 'dir' }"
    >
      <span
        data-testid="esq-avatar"
        class="size-7 shrink-0 rounded-full mb-5 bg-n-sunken animate-ramon-pulso motion-reduce:animate-none"
      />
      <span
        data-testid="esq-bolha"
        class="block bg-n-sunken animate-ramon-pulso motion-reduce:animate-none"
        :class="[RAIO_BOLHA, linha.largura, linha.altura]"
      />
    </div>
  </li>
</template>
