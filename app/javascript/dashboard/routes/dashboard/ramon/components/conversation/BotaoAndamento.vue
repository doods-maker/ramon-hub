<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useMapGetter } from 'dashboard/composables/store';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import AndamentoAPI from 'dashboard/api/ramonAndamento';
import NextButton from 'dashboard/components-next/button/Button.vue';
import { CAIXA_ACAO, CAIXA_ICONE } from '../../helpers/ui';

defineProps({ comRotulo: { type: Boolean, default: false } });
import Dialog from 'dashboard/components-next/dialog/Dialog.vue';

// "Andamento do processo" na caixa de escrever da caixa do escritório: põe no editor o texto
// pronto do último andamento no ADVBOX; quem revisa e envia é a pessoa. Sem achar o cliente pelo
// telefone, abre a busca por CPF ou nome.
defineOptions({ name: 'BotaoAndamento' });

const BUSCA_MIN = 3;
const BUSCA_ESPERA_MS = 400;

const { t } = useI18n();
const currentChat = useMapGetter('getSelectedChat');
const inboxGetter = useMapGetter('inboxes/getInbox');
const escritorio = computed(
  () => !!inboxGetter.value(currentChat.value?.inbox_id)?.portaria_enabled
);

const loading = ref(false);
const dialogRef = ref(null);
const termo = ref('');
const clientes = ref([]);
const buscou = ref(false);

const buscarAndamento = async customerId => {
  if (loading.value) return;
  loading.value = true;
  try {
    const { data } = await AndamentoAPI.get(currentChat.value?.id, customerId);
    if (data.situacao === 'ok') {
      dialogRef.value?.close();
      emitter.emit(BUS_EVENTS.INSERT_INTO_NORMAL_EDITOR, data.texto);
    } else if (data.situacao === 'escolher') {
      dialogRef.value?.open();
    } else {
      dialogRef.value?.close();
      useAlert(
        data.situacao === 'sem_processo'
          ? t('RAMON.ANDAMENTO.SEM_PROCESSO')
          : t('RAMON.ANDAMENTO.ADVBOX_FORA')
      );
    }
  } catch {
    dialogRef.value?.close();
    useAlert(t('RAMON.ANDAMENTO.ERRO'));
  } finally {
    loading.value = false;
  }
};

const iniciar = () => {
  termo.value = '';
  clientes.value = [];
  buscou.value = false;
  buscarAndamento();
};
const escolher = cliente => buscarAndamento(cliente.id);

// Esc ou clique fora: zera a busca.
const aoFechar = () => {
  termo.value = '';
  clientes.value = [];
  buscou.value = false;
};

// Busca no ADVBOX enquanto digita: espera a pessoa parar e só a partir de 3 caracteres;
// resposta atrasada de busca velha é descartada.
let espera = null;
let ultima = '';
watch(termo, valor => {
  clearTimeout(espera);
  const q = valor.trim();
  if (q.length < BUSCA_MIN) {
    ultima = '';
    clientes.value = [];
    buscou.value = false;
    return;
  }
  espera = setTimeout(async () => {
    ultima = q;
    try {
      const { data } = await AndamentoAPI.clientes(currentChat.value?.id, q);
      if (ultima !== q) return;
      if (data.situacao === 'advbox_fora') {
        dialogRef.value?.close();
        useAlert(t('RAMON.ANDAMENTO.ADVBOX_FORA'));
        return;
      }
      clientes.value = data.clientes;
      buscou.value = true;
    } catch {
      if (ultima === q) useAlert(t('RAMON.ANDAMENTO.ERRO'));
    }
  }, BUSCA_ESPERA_MS);
});
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <div v-if="escritorio" class="contents">
    <span
      data-testid="caixa-divisor"
      aria-hidden="true"
      class="mx-1 h-4 w-px bg-n-weak"
    />
    <NextButton
      v-tooltip.top-end="t('RAMON.ANDAMENTO.BOTAO')"
      data-testid="botao-andamento"
      ghost
      slate
      sm
      :class="comRotulo ? CAIXA_ACAO : CAIXA_ICONE"
      :label="comRotulo ? t('RAMON.CAIXA.ANDAMENTO') : undefined"
      :aria-label="t('RAMON.CAIXA.ANDAMENTO')"
      :is-loading="loading"
      @click="iniciar"
    >
      <template #icon>
        <span class="i-lucide-file-search size-4 text-n-slate-10" />
      </template>
    </NextButton>
    <Dialog
      ref="dialogRef"
      :title="t('RAMON.ANDAMENTO.ESCOLHER_TITULO')"
      :description="t('RAMON.ANDAMENTO.ESCOLHER_DICA')"
      :show-confirm-button="false"
      :show-cancel-button="false"
      @close="aoFechar"
    >
      <div class="flex flex-col gap-2">
        <input
          v-model="termo"
          data-testid="andamento-busca"
          :placeholder="t('RAMON.ANDAMENTO.BUSCAR')"
          class="rounded-xl bg-n-alpha-black2 px-3 py-2.5 text-n-slate-12 outline outline-1 outline-n-weak focus:outline-n-brand"
        />
        <button
          v-for="c in clientes"
          :key="c.id"
          type="button"
          data-testid="andamento-cliente"
          class="rounded-lg px-3 py-2 text-start text-n-slate-12 hover:bg-n-alpha-2"
          @click="escolher(c)"
        >
          {{ c.cidade ? `${c.nome} — ${c.cidade}` : c.nome }}
        </button>
        <p
          v-if="buscou && !clientes.length"
          class="px-3 text-sm text-n-slate-11"
        >
          {{ t('RAMON.ANDAMENTO.NENHUM') }}
        </p>
      </div>
    </Dialog>
  </div>
</template>
