<script setup>
// "+ Adicionar passo" (mockup .paleta): grupos com só o que a B1 executa.
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { onClickOutside } from '@vueuse/core';
import { MENU, TEXTO_META } from 'dashboard/routes/dashboard/ramon/helpers/ui';
import {
  PALETA,
  PASSOS_CONTA,
  classeBlocoIcone,
  corDoPasso,
  iconeDoPasso,
  saidasDe,
  semLead,
} from './fluxo';

const props = defineProps({
  alvo: { type: String, default: 'lead' },
  soComSaida: { type: Boolean, default: false }, // "+" na seta: só passo que continua o fluxo
});
const emit = defineEmits(['escolher', 'fechar']);
const { t } = useI18n();
const raiz = ref(null);
onClickOutside(raiz, () => emit('fechar'));

// B5: no Horário da conta e nos gatilhos de fora do funil só os passos que rodam sem lead (grupo vazio some)
const grupos = computed(() => {
  const base = semLead(props.alvo)
    ? PALETA.map(g => ({
        ...g,
        itens: g.itens.filter(i => PASSOS_CONTA.includes(i.tipo)),
      }))
    : PALETA;
  return base
    .map(g => ({
      ...g,
      itens: props.soComSaida
        ? g.itens.filter(i => saidasDe(i.tipo, i.config).length)
        : g.itens,
    }))
    .filter(g => g.itens.length);
});
</script>

<template>
  <div
    ref="raiz"
    :class="MENU"
    class="absolute bottom-[60px] left-4 max-h-[calc(100%-120px)] w-[270px] overflow-y-auto"
    data-testid="fluxo-paleta"
  >
    <template v-for="grupo in grupos" :key="grupo.grupo">
      <h4
        class="mx-1.5 mb-1 mt-2.5 font-medium text-n-slate-10 first:mt-1"
        :class="TEXTO_META"
      >
        {{ t(`CAPTAIN_RAMON.FLUXOS.GRUPOS.${grupo.grupo}`) }}
      </h4>
      <button
        v-for="item in grupo.itens"
        :key="item.chave"
        type="button"
        :data-testid="`paleta-${item.chave}`"
        class="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left text-[13px] text-n-slate-12 hover:bg-n-alpha-2"
        @click="emit('escolher', item)"
      >
        <span
          class="grid size-6 place-items-center rounded-md"
          :class="classeBlocoIcone(corDoPasso(item.tipo, item.config))"
        >
          <i :class="iconeDoPasso(item.tipo, item.config)" class="size-3.5" />
        </span>
        {{ t(`CAPTAIN_RAMON.FLUXOS.PALETA.${item.chave}`) }}
      </button>
    </template>
  </div>
</template>
