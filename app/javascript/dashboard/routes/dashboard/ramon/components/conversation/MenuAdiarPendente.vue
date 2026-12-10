<script setup>
// Bloco "Adiar até… (submenu) + Marcar como pendente", o mesmo no ⌄ do Resolver
// e no ⋯. Adiar e o pendente do escritório só emitem `mudar(status, snoozedUntil)`;
// quem grava é o toggleStatus do pai (um caminho só, com guarda de clique duplo).
// No comercial, Pendente = a IA atende: o item diz "Devolver à IA" e usa o mesmo
// devolver do menu da IA (tira quem atende e a pausa), decisão 9a de 09/12 (CV-06).
// Em conversa Resolvida ele não aparece: reabrir com a IA respondendo sozinha é arriscado.
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import wootConstants from 'dashboard/constants/globals';
import SubmenuAdiar from './SubmenuAdiar.vue';
import { useQuemAtende } from '../../composables/useQuemAtende';
import { porMundo } from '../../helpers/escritorio';
import { ITEM_MENU, ABERTO_SEGMENTO } from '../../helpers/ui';

const props = defineProps({
  // prefixo dos data-testid: 'resolver' (⌄) ou 'mais' (⋯)
  prefixo: { type: String, required: true },
  escritorio: { type: Boolean, default: false },
  status: { type: String, default: 'open' },
});
const emit = defineEmits(['mudar', 'feito']);

const { t } = useI18n();
const { STATUS_TYPE } = wootConstants;
const submenuAberto = ref(false);

const ITEM = {
  escritorio: {
    icone: 'i-lucide-clock',
    rotulo: 'RAMON.CABECALHO.RESOLVER.PENDENTE',
  },
  comercial: { icone: 'i-lucide-bot', rotulo: 'RAMON.IA_CONVERSA.DEVOLVER' },
};
const item = computed(() => porMundo(props.escritorio, ITEM));
const mostraItem = computed(
  () => props.escritorio || props.status !== STATUS_TYPE.RESOLVED
);

// Sucesso e falha como o toggleStatus do ResolveAction: aviso e o menu fecha.
const { devolver } = useQuemAtende();
const devolvendo = ref(false);
const devolverIa = async () => {
  if (devolvendo.value) return;
  devolvendo.value = true;
  try {
    await devolver();
    useAlert(t('CONVERSATION.CHANGE_STATUS'));
  } catch (e) {
    useAlert(t('CONVERSATION.CHANGE_STATUS_FAILED'));
  } finally {
    devolvendo.value = false;
    emit('feito');
  }
};
const pendente = () =>
  props.escritorio ? emit('mudar', STATUS_TYPE.PENDING) : devolverIa();
</script>

<template>
  <div class="relative">
    <button
      type="button"
      role="menuitem"
      aria-haspopup="menu"
      :data-testid="`${prefixo}-adiar`"
      :aria-expanded="submenuAberto"
      :class="[ITEM_MENU, submenuAberto && ABERTO_SEGMENTO]"
      @click="submenuAberto = !submenuAberto"
    >
      <span class="i-lucide-alarm-clock size-4 shrink-0 text-n-slate-10" />
      <span>{{ t('RAMON.CABECALHO.RESOLVER.ADIAR') }}</span>
      <span class="i-lucide-chevron-right ml-auto size-3.5 text-n-slate-10" />
    </button>
    <SubmenuAdiar
      v-if="submenuAberto"
      @adiar="quando => emit('mudar', STATUS_TYPE.SNOOZED, quando)"
      @feito="emit('feito')"
    />
  </div>
  <button
    v-if="mostraItem"
    type="button"
    role="menuitem"
    :data-testid="`${prefixo}-pendente`"
    :class="ITEM_MENU"
    :disabled="devolvendo"
    @click="pendente"
  >
    <span class="size-4 shrink-0 text-n-slate-10" :class="item.icone" />
    <span>{{ t(item.rotulo) }}</span>
  </button>
</template>
