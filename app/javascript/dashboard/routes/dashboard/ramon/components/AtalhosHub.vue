<script setup>
import { useI18n } from 'vue-i18n';
import Hotkey from 'dashboard/components/base/Hotkey.vue';

// GL-16: seção "Hub" da lista de atalhos (Ctrl+/). Lista estática: quem muda
// uma tecla na tela (KanbanBoard, Hoje, BuscaDaLista,
// commandbar) muda aqui também. Mesma grade e tecla da lista nativa.
const { t } = useI18n();

// As teclas vêm das mesmas chaves que as telas imprimem (KANBAN.TECLA, HOJE.TECLA).
const T = 'RAMON.ATALHOS_HUB.';
const H = 'RAMON.HOJE.TECLA.';
const K = 'RAMON.KANBAN.TECLA.';
const ATALHOS = [
  { nome: 'BUSCA', teclas: [`${T}TECLA.CTRL`, `${T}TECLA.K`] },
  { nome: 'LISTA_BUSCAR', teclas: ['RAMON.LISTA.ATALHO_BUSCA'] },
  { nome: 'FUNIL_NAVEGAR', teclas: [`${K}PROXIMO`, `${K}ANTERIOR`] },
  { nome: 'FUNIL_FICHA', teclas: [`${K}FICHA`] },
  { nome: 'FUNIL_CONVERSA', teclas: [`${K}CONVERSA`] },
  { nome: 'HOJE_CONVERSA', teclas: [`${H}ABRIR`] },
  { nome: 'HOJE_FEITO', teclas: [`${H}FEITO`] },
  { nome: 'HOJE_LEMBRAR', teclas: [`${H}LEMBRAR`] },
  { nome: 'HOJE_PROXIMA', teclas: [`${H}PROXIMA`] },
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
            {{ t(tecla) }}
          </Hotkey>
        </div>
      </div>
    </div>
  </section>
</template>
