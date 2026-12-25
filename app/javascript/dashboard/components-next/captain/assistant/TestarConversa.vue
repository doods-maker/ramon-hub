<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import NextButton from 'dashboard/components-next/button/Button.vue';
import TestarMensagens from './TestarMensagens.vue';
import AssistenteDaBancaAPI from 'dashboard/api/captain/assistenteDaBanca';
import {
  conversaDe,
  garantirConversa,
  limparConversa,
  pedidoDoRoteiro,
  roteiroDe,
} from './testarConversas';

const { assistantId } = defineProps({
  assistantId: {
    type: Number,
    required: true,
  },
});

const { t } = useI18n();
// I-PG3: a conversa é do assistente, guardada fora do componente (não some ao trocar de tela).
watch(
  () => assistantId,
  id => garantirConversa(id),
  { immediate: true }
);
const messages = computed(() => conversaDe(assistantId));
const newMessage = ref('');
const isLoading = ref(false);

const formatMessagesForApi = () => {
  // o aviso de erro é da tela: não faz parte da conversa que a IA lê
  const conversa = messages.value.filter(message => !message.erro);
  return conversa.map(message => {
    const payload = {
      role: message.sender,
      content: message.content,
    };

    if (message.sender === 'assistant' && message.agentName) {
      payload.agent_name = message.agentName;
    }

    return payload;
  });
};

const resetConversation = () => {
  limparConversa(assistantId);
  newMessage.value = '';
};

const avisoDeErro = detalhe => ({
  content:
    typeof detalhe === 'string' && detalhe
      ? detalhe
      : t('INTEL.TESTAR.SEM_RESPOSTA'),
  sender: 'assistant',
  erro: true,
  timestamp: new Date().toISOString(),
});

const sendMessage = async () => {
  if (!newMessage.value.trim() || isLoading.value) return;

  const userMessage = {
    content: newMessage.value,
    sender: 'user',
    timestamp: new Date().toISOString(),
  };
  const conversa = conversaDe(assistantId);
  // roteiro em teste (seleção do Testar): vai o estado, volta o novo — nada é gravado (F2/F5)
  const roteiro = roteiroDe(assistantId);
  const selecaoEnviada = roteiro?.selecao;
  conversa.push(userMessage);
  const historico = formatMessagesForApi();
  const currentMessage = newMessage.value;
  newMessage.value = '';

  try {
    isLoading.value = true;
    const { data } = await AssistenteDaBancaAPI.playground({
      assistantId,
      messageContent: currentMessage,
      messageHistory: historico,
      roteiro: pedidoDoRoteiro(roteiro),
    });
    // resposta atrasada de outra seleção (ou de antes do Limpar) não grava o estado; a tese pode ter vindo do "assunto"
    if (
      data.roteiro &&
      roteiro &&
      roteiro.selecao === selecaoEnviada &&
      conversaDe(assistantId) === conversa
    ) {
      Object.assign(roteiro, {
        thesisId: data.roteiro.thesis_id,
        estado: data.roteiro.estado,
        painel: data.roteiro.painel,
      });
    }

    if (data.error) {
      conversa.push(avisoDeErro(data.error));
      return;
    }
    conversa.push({
      content: data.response,
      sender: 'assistant',
      agentName: data.agent_name,
      ferramentas: data.ferramentas || [],
      // Perfil da IA (só com roteiro): o que ele faria com esta resposta e as Tools que ele nem oferece
      decisao: data.decisao,
      bloqueadas: data.bloqueadas || [],
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    conversa.push(avisoDeErro(error?.response?.data?.error));
  } finally {
    isLoading.value = false;
  }
};

const handleEnterKey = event => {
  if (event.isComposing) return;
  event.preventDefault();
  sendMessage();
};

// A página do Testar põe a fala de uma skill (escrever) ou o nº do caso (anexar) — nada é enviado sozinho (N7).
const escrever = texto => {
  newMessage.value = texto;
};
const anexar = texto => {
  newMessage.value = [newMessage.value.trim(), texto].filter(Boolean).join(' ');
};
defineExpose({ escrever, anexar });
</script>

<template>
  <div
    class="flex flex-col h-full rounded-xl border py-6 border-n-weak text-n-slate-11"
  >
    <div class="mb-8 px-6">
      <div class="flex justify-between items-center mb-1">
        <h3 class="text-lg font-medium">
          {{ t('CAPTAIN.PLAYGROUND.HEADER') }}
        </h3>
        <NextButton
          v-tooltip.top="$t('RAMON.BOTAO_ICONE.RECOMECAR')"
          :aria-label="$t('RAMON.BOTAO_ICONE.RECOMECAR')"
          ghost
          sm
          slate
          icon="i-lucide-rotate-ccw"
          @click="resetConversation"
        />
      </div>
      <p class="text-sm text-n-slate-11">
        {{ t('CAPTAIN.PLAYGROUND.DESCRIPTION') }}
      </p>
    </div>

    <TestarMensagens :messages="messages" :is-loading="isLoading" />

    <div
      class="flex items-center mx-6 bg-n-background outline outline-1 outline-n-weak rounded-xl p-3"
    >
      <input
        v-model="newMessage"
        class="flex-1 bg-transparent border-none focus:outline-none text-sm mb-0 text-n-slate-12 placeholder:text-n-slate-10"
        :placeholder="t('CAPTAIN.PLAYGROUND.MESSAGE_PLACEHOLDER')"
        @keydown.enter.exact="handleEnterKey"
      />
      <NextButton
        v-tooltip.top="$t('RAMON.BOTAO_ICONE.ENVIAR_MENSAGEM')"
        :aria-label="$t('RAMON.BOTAO_ICONE.ENVIAR_MENSAGEM')"
        ghost
        sm
        :disabled="!newMessage.trim()"
        icon="i-lucide-send"
        @click="sendMessage"
      />
    </div>
  </div>
</template>
