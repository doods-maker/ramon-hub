<script setup>
// Moldura única das páginas da Intranet (7.1, Padrões Astryx "Página e título"): margens,
// largura máxima e o cabeçalho com um título só, sempre TEXTO_DESTAQUE (24). Ação principal à
// direita (#acoes), secundárias no "⋯" (#menu, itens com ITEM_POP/ITEM_PERIGO) e as abas do
// item logo abaixo, na linha do título. Trocar de aba no mesmo item não move nem muda o título.
// Página nova da Intranet usa esta peça: o spec paginasDaIntranet.spec.js quebra se não usar.
import { nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { OnClickOutside } from '@vueuse/components';
import Button from 'dashboard/components-next/button/Button.vue';
import AbasIntranet from './AbasIntranet.vue';
import { levarAbasParaAPagina } from '../composables/useAbasNaPagina';
import {
  MENU_FLUTUANTE,
  TEXTO_DESTAQUE,
  TEXTO_UI,
  TITULO,
} from '../helpers/ui';

defineProps({
  titulo: { type: String, required: true },
  // linha de apoio embaixo do título; o slot #subtitulo vence (texto com número, link)
  subtitulo: { type: String, default: '' },
  // rótulo curto acima do título (data do Centro, "Ficha" do Dossiê)
  sobrescrito: { type: String, default: '' },
  // três larguras só: padrao (lista, painel), estreita (formulário, fila), cheia (quadro, iframe)
  largura: {
    type: String,
    default: 'padrao',
    validator: v => ['padrao', 'estreita', 'cheia'].includes(v),
  },
  // o miolo ocupa a altura que sobra, sem rolar a página (iframe, quadro do funil)
  preenche: { type: Boolean, default: false },
});

const LARGURA = { padrao: 'max-w-6xl', estreita: 'max-w-4xl', cheia: '' };

const { t } = useI18n();
levarAbasParaAPagina();

const menuAberto = ref(false);
const botaoMenu = ref(null);
const caixaMenu = ref(null);
// Abre com o foco no 1º item (teclado); Esc fecha só o menu e devolve o foco ao "⋯".
const alternarMenu = async () => {
  menuAberto.value = !menuAberto.value;
  if (!menuAberto.value) return;
  await nextTick();
  caixaMenu.value?.querySelector('[role="menuitem"]')?.focus();
};
const fecharComEsc = async evento => {
  if (!menuAberto.value) return;
  evento.stopPropagation();
  menuAberto.value = false;
  await nextTick();
  botaoMenu.value?.$el?.focus();
};
</script>

<template>
  <div
    class="h-full w-full bg-n-background p-4 sm:p-8"
    :class="preenche ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'"
  >
    <div
      data-testid="pagina-miolo"
      class="mx-auto flex w-full flex-col"
      :class="[LARGURA[largura], preenche && 'min-h-0 flex-1']"
    >
      <header class="mb-6 shrink-0">
        <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div class="min-w-0">
            <p v-if="sobrescrito" class="m-0 mb-1" :class="TITULO">
              {{ sobrescrito }}
            </p>
            <!-- min-h-8: título que ainda carrega (nome do lead) guarda a linha, nada pula -->
            <h1 class="m-0 min-h-8 text-n-slate-12" :class="TEXTO_DESTAQUE">
              {{ titulo }}
            </h1>
            <p
              v-if="subtitulo || $slots.subtitulo"
              class="m-0 mt-0.5 text-n-slate-11"
              :class="TEXTO_UI"
            >
              <slot name="subtitulo">{{ subtitulo }}</slot>
            </p>
          </div>
          <div
            v-if="$slots.acoes || $slots.menu"
            class="flex flex-wrap items-center gap-2"
          >
            <slot name="acoes" />
            <OnClickOutside
              v-if="$slots.menu"
              class="relative"
              @trigger="menuAberto = false"
              @keydown.esc="fecharComEsc"
            >
              <Button
                ref="botaoMenu"
                v-tooltip.top="t('RAMON.PAGINA.MAIS_ACOES')"
                data-testid="pagina-mais-acoes"
                sm
                faded
                slate
                icon="i-lucide-ellipsis"
                :aria-label="t('RAMON.PAGINA.MAIS_ACOES')"
                aria-haspopup="menu"
                :aria-expanded="menuAberto ? 'true' : 'false'"
                @click="alternarMenu"
              />
              <div
                v-if="menuAberto"
                ref="caixaMenu"
                role="menu"
                class="absolute end-0 top-full mt-1 flex min-w-48 flex-col"
                :class="MENU_FLUTUANTE"
                @click="menuAberto = false"
              >
                <slot name="menu" />
              </div>
            </OnClickOutside>
          </div>
        </div>
        <AbasIntranet na-pagina class="mt-4" />
      </header>
      <div class="flex flex-col gap-5" :class="preenche && 'min-h-0 flex-1'">
        <slot />
      </div>
    </div>
  </div>
</template>
