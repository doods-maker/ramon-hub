<script setup>
// Story das Conexões — aprovação visual por print, claro/escuro. Sem rede: window.axios
// responde com dados FICTÍCIOS. A segunda variante clica em "Testar todas" depois de montar.
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import Conexoes from './Conexoes.vue';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

const CONEXOES = [
  {
    chave: 'caixa_1',
    grupo: 'caixas',
    nome: 'WhatsApp',
    ligada: true,
    inbox_id: 1,
    canal: 'Channel::Whatsapp',
    ultimo: { estado: 'falhou', motivo: 'autorizacao' },
  },
  {
    chave: 'caixa_2',
    grupo: 'caixas',
    nome: 'Instagram',
    ligada: true,
    canal: 'Channel::Instagram',
  },
  {
    chave: 'advbox',
    grupo: 'escritorio',
    ligada: true,
    ultimo: { estado: 'ok', testada_em: new Date().toISOString() },
  },
  { chave: 'zapsign', grupo: 'escritorio', ligada: true },
  { chave: 'drive', grupo: 'escritorio', ligada: true },
  { chave: 'calculos', grupo: 'escritorio', ligada: true },
  { chave: 'instagram', grupo: 'marketing', ligada: false },
  { chave: 'facebook', grupo: 'marketing', ligada: false },
  { chave: 'anthropic', grupo: 'inteligencia', ligada: true },
  { chave: 'transcricao', grupo: 'inteligencia', ligada: true },
  { chave: 'agente', grupo: 'inteligencia', ligada: true },
];
const FALHAS = { caixa_1: 'autorizacao', calculos: 'fora_do_ar' };

window.axios = {
  get: async () => ({ data: { conexoes: CONEXOES } }),
  post: async (_, { chave }) => ({
    data: FALHAS[chave]
      ? { estado: 'falhou', motivo: FALHAS[chave] }
      : { estado: 'ok' },
  }),
};

onMounted(() =>
  setTimeout(
    () =>
      document
        .querySelector(
          '[data-variante="testada"] [data-testid$="testar-todas"]'
        )
        ?.click(),
    500
  )
);
</script>

<template>
  <Story title="Ramon/Conexões" :layout="{ type: 'single', iframe: false }">
    <Variant title="Antes de testar"><Conexoes /></Variant>
    <Variant title="Depois de testar">
      <div data-variante="testada"><Conexoes /></div>
    </Variant>
  </Story>
</template>
