<script setup>
import { useI18n } from 'vue-i18n';
import Hotkey from 'dashboard/components/base/Hotkey.vue';

// GL-16: seção "Hub" da lista de atalhos (Ctrl+/). Lista estática: quem muda
// uma tecla na tela (KanbanBoard, Esteira, CommandCenter, BuscaDaLista,
// commandbar) muda aqui também. Mesma grade e tecla da lista nativa.
const { t } = useI18n();

const ATALHOS = [
  { nome: 'BUSCA', teclas: ['Ctrl', 'K'] },
  { nome: 'LISTA_BUSCAR', teclas: ['/'] },
  { nome: 'FUNIL_NAVEGAR', teclas: ['J', 'K'] },
  { nome: 'FUNIL_FICHA', teclas: ['E'] },
  { nome: 'FUNIL_CONVERSA', teclas: ['C'] },
  { nome: 'ESTEIRA_CONVERSA', teclas: ['C'] },
  { nome: 'ESTEIRA_FEITO', teclas: ['F'] },
  { nome: 'ESTEIRA_ADIAR', teclas: ['A'] },
  { nome: 'ESTEIRA_PULAR', teclas: [t('RAMON.ESTEIRA.KEY.SKIP')] },
  { nome: 'ESTEIRA_SAIR', teclas: [t('RAMON.ESTEIRA.KEY.EXIT')] },
  { nome: 'CENTRO_FEITO', teclas: ['F'] },
  { nome: 'CENTRO_PULAR', teclas: [t('RAMON.ESTEIRA.KEY.SKIP')] },
];

const TECLA =
  'min-h-[28px] min-w-[36px] py-2 px-2.5 normal-case font-semibold text-xs text-n-slate-12 bg-n-slate-4 dark:bg-n-slate-2 shadow border-b-2 ltr:border-r-2 rtl:border-l-2 border-n-strong';
</script>

<template>
  <section class="px-8 pb-8">
    <h4 class="mb-3 text-sm font-semibold text-n-slate-12">
      {{ t('RAMON.ATALHOS_HUB.TITULO') }}
    </h4>
    <div class="grid grid-cols-2 gap-x-5 gap-y-3">
      <div
        v-for="atalho in ATALHOS"
        :key="atalho.nome"
        data-testid="atalho-hub"
        class="flex justify-between items-center min-w-[25rem]"
      >
        <h5 class="text-sm text-n-slate-12">
          {{ t(`RAMON.ATALHOS_HUB.${atalho.nome}`) }}
        </h5>
        <div class="flex items-center gap-2 mb-1 ml-2">
          <Hotkey
            v-for="tecla in atalho.teclas"
            :key="tecla"
            :custom-class="TECLA"
          >
            {{ tecla }}
          </Hotkey>
        </div>
      </div>
    </div>
  </section>
</template>
