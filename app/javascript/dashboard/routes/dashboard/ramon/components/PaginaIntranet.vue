<script setup>
// Moldura única das páginas da Intranet (7.1, Padrões Astryx "Página e título"): margens,
// largura máxima e o cabeçalho com um título só, sempre TEXTO_DESTAQUE (24).
// Slots: #acoes = a ação principal, à direita (uma só); #menu = as secundárias no "⋯" (itens
// role="menuitem" com ITEM_MENU/ITEM_PERIGO); #filtros = período, busca, visão (não são ação),
// à esquerda das ações; #subtitulo vence a prop; #antes = o caminho de volta, acima do título; #icone = antes do título. As abas do item entram sozinhas quando a rota
// as leva para a página (abasNoCabecalho): abaixo do título, ou na linha dele no "quadro".
// largura="quadro" (Funil, Como a IA atende, BI, iframe): cabeçalho de uma linha (52), miolo
// de borda a borda ocupando a altura que sobra; quem está dentro cuida do próprio recuo.
// Página nova da Intranet usa esta peça: o spec paginasDaIntranet.spec.js quebra se não usar.
import { computed, getCurrentInstance, nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { vOnClickOutside } from '@vueuse/components';
import Button from 'dashboard/components-next/button/Button.vue';
import AbasIntranet from './AbasIntranet.vue';
import { abasNoCabecalho } from '../helpers/navIntranet';
import { navegarMenu } from '../helpers/navegarMenu';
import {
  MENU,
  TEXTO_DESTAQUE,
  TEXTO_UI,
  TITULO,
  TOQUE_CELULAR,
} from '../helpers/ui';

const props = defineProps({
  titulo: { type: String, required: true },
  // linha de apoio do título; o slot #subtitulo vence (texto com número, link)
  subtitulo: { type: String, default: '' },
  // rótulo curto acima do título ("Ficha" do Dossiê e da Linha da Vida)
  sobrescrito: { type: String, default: '' },
  // padrao (lista, painel), estreita (formulário, fila), cheia (calendário, grade larga),
  // quadro (quadro do funil, iframe, mestre-detalhe: sem rolar a página)
  largura: {
    type: String,
    default: 'padrao',
    validator: v => ['padrao', 'estreita', 'cheia', 'quadro'].includes(v),
  },
});

const LARGURA = { padrao: 'max-w-6xl', cheia: '' };

const { t } = useI18n();
const instancia = getCurrentInstance();
const quadro = computed(() => props.largura === 'quadro');
// "estreita" (smoke 10/12): o miolo e a faixa de abas ficam na largura padrão, para o título
// não andar nem a fila de abas mudar de tamanho entre as abas do item (Clientes: Linha da Vida
// × Painel do cliente); a linha do título com as ações e o conteúdo estreitam, à esquerda.
const estreita = computed(() => props.largura === 'estreita');
const larguraMiolo = computed(() =>
  estreita.value ? LARGURA.padrao : LARGURA[props.largura]
);
const ESTREITO = 'w-full max-w-4xl';
// No quadro, com as abas na linha do título, os filtros descem para uma faixa própria.
// $route (e não useRoute): spec de página sem router, ou com vue-router mockado, segue de pé.
const abasNaLinha = computed(() => {
  if (!quadro.value) return false;
  const rota = instancia?.appContext.config.globalProperties.$route;
  return abasNoCabecalho(rota?.name, rota?.query);
});

const menuAberto = ref(false);
const botaoMenu = ref(null);
const caixaMenu = ref(null);
// Abre com o foco no 1º item; setas andam (navegarMenu); Esc fecha só o menu e devolve o foco.
const alternarMenu = async () => {
  menuAberto.value = !menuAberto.value;
  if (!menuAberto.value) return;
  await nextTick();
  caixaMenu.value?.querySelector('[role^="menuitem"]')?.focus();
};
const aoTeclar = async evento => {
  if (evento.key !== 'Escape') {
    navegarMenu(evento);
    return;
  }
  if (!menuAberto.value) return;
  evento.stopPropagation();
  menuAberto.value = false;
  await nextTick();
  botaoMenu.value?.$el?.focus();
};
</script>

<template>
  <div
    class="h-full w-full bg-n-background"
    :class="
      quadro
        ? 'flex flex-col overflow-hidden'
        : 'overflow-y-auto p-4 sm:p-8 [scrollbar-gutter:stable]'
    "
  >
    <div
      data-testid="pagina-miolo"
      class="flex w-full flex-col"
      :class="quadro ? 'min-h-0 flex-1' : ['mx-auto', larguraMiolo]"
    >
      <header
        data-testid="pagina-cabecalho"
        class="shrink-0"
        :class="
          quadro
            ? 'flex h-[52px] items-center gap-4 border-b border-n-weak px-4'
            : 'mb-6'
        "
      >
        <div
          :class="
            quadro
              ? 'contents'
              : [
                  'flex flex-wrap items-start justify-between gap-x-4 gap-y-2',
                  estreita && ESTREITO,
                ]
          "
        >
          <div
            class="min-w-0"
            :class="quadro && 'flex shrink items-baseline gap-3'"
          >
            <slot name="antes" />
            <p
              v-if="sobrescrito"
              class="m-0 shrink-0"
              :class="quadro ? [TEXTO_UI, 'text-n-slate-11'] : [TITULO, 'mb-1']"
            >
              {{ sobrescrito }}
            </p>
            <!-- min-h-8: título que ainda carrega (nome do lead) guarda a linha, nada pula -->
            <h1
              class="m-0 min-h-8 text-n-slate-12"
              :class="[
                TEXTO_DESTAQUE,
                quadro && 'shrink-0 whitespace-nowrap',
                $slots.icone && 'flex items-center gap-3',
              ]"
            >
              <slot name="icone" />
              {{ titulo }}
            </h1>
            <p
              v-if="subtitulo || $slots.subtitulo"
              class="m-0 text-n-slate-11"
              :class="[
                TEXTO_UI,
                quadro ? 'min-w-0 truncate' : 'mt-0.5',
                $slots.icone && 'ps-12',
              ]"
            >
              <slot name="subtitulo">{{ subtitulo }}</slot>
            </p>
          </div>
          <AbasIntranet v-if="quadro" lugar="linha" />
          <span v-if="quadro" class="flex-1" />
          <div
            v-if="
              ($slots.filtros && !abasNaLinha) || $slots.acoes || $slots.menu
            "
            class="flex items-center gap-2"
            :class="quadro ? 'min-w-0' : 'flex-wrap'"
          >
            <slot v-if="!abasNaLinha" name="filtros" />
            <slot name="acoes" />
            <div
              v-if="$slots.menu"
              v-on-click-outside="() => (menuAberto = false)"
              class="relative"
              @keydown="aoTeclar"
            >
              <Button
                ref="botaoMenu"
                v-tooltip.top="t('RAMON.PAGINA.MAIS_ACOES')"
                data-testid="pagina-mais-acoes"
                sm
                faded
                slate
                icon="i-lucide-ellipsis"
                :class="TOQUE_CELULAR"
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
                :class="MENU"
                @click="menuAberto = false"
              >
                <slot name="menu" :gatilho="botaoMenu?.$el" />
              </div>
            </div>
          </div>
        </div>
        <AbasIntranet v-if="!quadro" lugar="pagina" class="mt-4" />
      </header>
      <div
        v-if="abasNaLinha && $slots.filtros"
        data-testid="pagina-filtros"
        class="flex h-11 shrink-0 items-center gap-2 border-b border-n-weak px-4"
      >
        <slot name="filtros" />
      </div>
      <div
        class="flex flex-col"
        :class="quadro ? 'min-h-0 flex-1' : ['gap-5', estreita && ESTREITO]"
      >
        <slot />
      </div>
    </div>
  </div>
</template>
