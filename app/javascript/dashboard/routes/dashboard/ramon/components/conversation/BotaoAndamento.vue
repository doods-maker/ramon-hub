<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { emitter } from 'shared/helpers/mitt';
import { BUS_EVENTS } from 'shared/constants/busEvents';
import AndamentoAPI from 'dashboard/api/ramonAndamento';
import NextButton from 'dashboard/components-next/button/Button.vue';
import Dialog from 'dashboard/components-next/dialog/Dialog.vue';
import { CAIXA_ACAO, CAIXA_ICONE } from '../../helpers/ui';
import { useAcaoDaCaixa } from '../../composables/useAcaoDaCaixa';
import { useBuscaClienteAdvbox } from '../../composables/useBuscaClienteAdvbox';

defineProps({ comRotulo: { type: Boolean, default: false } });

// "Andamento do processo" na caixa de escrever da caixa do escritório: põe no editor o texto
// pronto do último andamento no ADVBOX; quem revisa e envia é a pessoa. Sem achar o cliente pelo
// telefone, abre a busca por CPF ou nome.
defineOptions({ name: 'BotaoAndamento' });

const { t } = useI18n();
const { currentChat, escritorio } = useAcaoDaCaixa();

const loading = ref(false);
const dialogRef = ref(null);
const { termo, clientes, buscou, limpar } = useBuscaClienteAdvbox(
  () => currentChat.value?.id,
  {
    aoFalhar: motivo => {
      if (motivo === 'advbox_fora') {
        dialogRef.value?.close();
        useAlert(t('RAMON.ANDAMENTO.ADVBOX_FORA'));
      } else {
        useAlert(t('RAMON.ANDAMENTO.ERRO'));
      }
    },
  }
);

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
  limpar();
  buscarAndamento();
};
const escolher = cliente => buscarAndamento(cliente.id);

// Esc ou clique fora: zera a busca.
const aoFechar = limpar;
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <div v-if="escritorio" class="contents">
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
