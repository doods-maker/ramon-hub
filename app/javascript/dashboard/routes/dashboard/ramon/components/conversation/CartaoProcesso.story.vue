<script setup>
// Story do cartão de processo (aprovação visual por print, claro/escuro).
import { useI18n } from 'vue-i18n';
import CartaoProcesso from './CartaoProcesso.vue';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

const hoje = new Date().toLocaleDateString('sv-SE', {
  timeZone: 'America/Sao_Paulo',
});
const PERICIA = {
  id: 50,
  numero: '5004321-18.2025.4.04.7207',
  protocolo: null,
  assunto: 'Auxílio-acidente',
  fase: 'Justiça',
  compromisso: {
    tipo: 'pericia',
    quando: '2027-01-12 09:00:00',
    formato: 'presencial',
  },
  ultimo_andamento_em: `${hoje} 13:59:00`,
  advbox_url: 'https://advbox.exemplo/processo/50',
};
const REQUERIMENTO = {
  id: 51,
  numero: null,
  protocolo: '2026/118.204',
  assunto: 'Isenção de IR',
  fase: 'Pedido no INSS',
  compromisso: null,
  ultimo_andamento_em: '2026-12-02',
  advbox_url: null,
};
</script>

<template>
  <Story title="Ramon/Cartão de processo" :layout="{ type: 'single' }">
    <Variant title="painel">
      <div class="flex w-[316px] flex-col gap-3 bg-n-surface-2 p-3">
        <CartaoProcesso :processo="PERICIA" variante="painel" />
        <CartaoProcesso :processo="REQUERIMENTO" variante="painel" />
      </div>
    </Variant>
    <Variant title="fio">
      <div class="w-[502px] bg-n-surface-1 p-4">
        <CartaoProcesso :processo="PERICIA" variante="fio" />
      </div>
    </Variant>
  </Story>
</template>
