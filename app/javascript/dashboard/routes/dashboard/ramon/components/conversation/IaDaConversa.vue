<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { onKeyStroke } from '@vueuse/core';
import { vOnClickOutside } from '@vueuse/components';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useAdmin } from 'dashboard/composables/useAdmin';
import RamonIaConversasAPI from 'dashboard/api/ramonIaConversas';
import AvatarIniciais from '../AvatarIniciais.vue';
import {
  BOTAO_CABECALHO_COMPACTO,
  BOTAO_CABECALHO_COMPACTO_ICONE,
  ABERTO_SECUNDARIO,
  MENU_FLUTUANTE,
  ITEM_POP_ALTO,
  ITEM_POP_ALTO_CENTRO,
  DIVISOR_MENU,
  TEXTO_UI,
  TEXTO_META,
} from '../../helpers/ui';
import { navegarMenu } from '../../helpers/navegarMenu';
import { useQuemAtende, ehSdrDoLead } from '../../composables/useQuemAtende';

const props = defineProps({
  // degraus 900/960: só ícone + bolinha
  soIcone: { type: Boolean, default: false },
  // Escritório: a IA se chama "IA de andamento"
  escritorio: { type: Boolean, default: false },
});
defineOptions({ name: 'IaDaConversa' });
const { t } = useI18n();
const store = useStore();
const router = useRouter();
const currentChat = useMapGetter('getSelectedChat');
const currentUser = useMapGetter('getCurrentUser');
const { isAdmin } = useAdmin();

const open = ref(false);
const saving = ref(false);
const info = ref(null);

const { pausa, pessoa, estado, visual, podeDevolver, devolver } = useQuemAtende(
  computed(() => info.value?.pausa)
);

const ler = async () => {
  const id = currentChat.value?.id;
  if (!id) return;
  try {
    const { data } = await RamonIaConversasAPI.get(id);
    if (id === currentChat.value?.id) info.value = data;
  } catch (e) {
    // fica o rótulo de antes (ou nenhum) até a próxima leitura
  }
};

// Refaz a leitura ao trocar de conversa e quando a pausa muda (aqui ou por outro agente).
// Na mesma conversa o rótulo antigo fica até a resposta (sem piscar); só a troca de conversa apaga.
watch(
  () => [currentChat.value?.id, pausa.value],
  ([id], antes) => {
    if (id !== antes?.[0]) info.value = null;
    ler();
  },
  { immediate: true }
);

// Abrir o menu relê: a Etapa pode ter mudado desde a última leitura.
const alternar = () => {
  open.value = !open.value;
  if (open.value) ler();
};

// Chip neutro: a cor de quem atende fica só na bolinha (useQuemAtende); o perfil fica no menu.
const primeiroNome = computed(() => (pessoa.value || '').split(' ')[0]);
const rotulo = computed(() => {
  const { chip, chipEscritorio } = visual.value;
  if (!chip) return primeiroNome.value;
  return t((props.escritorio && chipEscritorio) || chip);
});
const titulo = computed(() => {
  if (estado.value === 'pessoa')
    return t('RAMON.IA_CONVERSA.CHIP.PESSOA_TITULO', { nome: pessoa.value });
  if (estado.value === 'ia' && props.escritorio)
    return t('RAMON.IA_CONVERSA.CHIP.IA_ANDAMENTO_TITULO');
  return rotulo.value;
});
const nomeDaIa = computed(() =>
  props.escritorio
    ? t('RAMON.IA_CONVERSA.MENU.NOME_ANDAMENTO')
    : t('RAMON.IA_CONVERSA.MENU.NOME_COMERCIAL')
);
// Marcado no menu: o servidor (Perdido) também pausa. Com pessoa atendendo ou
// "Aguardando a equipe" nenhuma linha (o check em "IA atendendo" mentiria).
const atual = computed(() => {
  if (['pessoa', 'equipe'].includes(estado.value)) return null;
  if (pausa.value === 'pausada' || info.value?.pausa === 'pausada')
    return 'pausada';
  return pausa.value === 'rascunho' ? 'rascunho' : 'ia';
});

const perfilLinha = computed(() => {
  const { perfil, origem } = info.value;
  return t('RAMON.IA_CONVERSA.PERFIL', {
    perfil,
    origem: t(`RAMON.IA_CONVERSA.ORIGEM.${origem}`),
  });
});

const fechar = () => {
  open.value = false;
};
onKeyStroke('Escape', () => {
  if (open.value) fechar();
});

const devolverIa = async () => {
  if (saving.value) return;
  saving.value = true;
  try {
    await devolver();
    open.value = false;
  } finally {
    saving.value = false;
  }
};

// O backend SUBSTITUI o hash: manda sempre o merge completo; valor null tira a chave.
const gravar = async valor => {
  const { ia_pausa: _antes, ...resto } =
    currentChat.value.custom_attributes || {};
  await store.dispatch('updateCustomAttributes', {
    conversationId: currentChat.value.id,
    customAttributes: valor ? { ...resto, ia_pausa: valor } : resto,
  });
  // updateCustomAttributes engole erro e só comita no sucesso: confirma lendo o store.
  return (currentChat.value?.custom_attributes?.ia_pausa || null) === valor;
};

const escolher = async (valor, { assumir = false } = {}) => {
  if (saving.value) return;
  saving.value = true;
  try {
    if (assumir) {
      await store.dispatch('assignAgent', {
        conversationId: currentChat.value.id,
        agentId: currentUser.value.id,
      });
    }
    const gravou = await gravar(valor);
    // Pausada deixa a conversa pendente parada com o robô: abre pra cair na fila humana.
    // Só rascunho / Voltar devolvem à IA a conversa aberta sem responsável (a IA só atende pendente).
    // ponytail: com responsável fica aberta — a IA não responde conversa atribuída a uma pessoa (IaFreio), salvo o SDR do lead.
    const status = currentChat.value?.status;
    const voltaPraIa =
      valor !== 'pausada' &&
      status === 'open' &&
      (!currentChat.value?.meta?.assignee || ehSdrDoLead(currentChat.value));
    if (
      gravou &&
      ((valor === 'pausada' && status === 'pending') || voltaPraIa)
    ) {
      await store.dispatch('toggleStatus', {
        conversationId: currentChat.value.id,
        status: voltaPraIa ? 'pending' : 'open',
      });
    }
    open.value = false;
  } finally {
    saving.value = false;
  }
};

// Os 3 estados do menu. "IA atendendo" depende de quem segura a conversa hoje:
// pessoa/pausa/equipe devolvem; rascunho sem responsável volta ao perfil. A linha atual só fecha o menu.
const itens = computed(() => {
  const ia = {
    chave: 'ia',
    icone: 'i-lucide-bot',
    testid: 'ia-conversa-ia',
    titulo: t('RAMON.IA_CONVERSA.MENU.IA'),
    sub: t('RAMON.IA_CONVERSA.MENU.IA_SUB'),
  };
  if (estado.value === 'pessoa') ia.acao = devolverIa;
  else if (podeDevolver.value) {
    ia.acao = devolverIa;
    ia.testid = 'ia-conversa-devolver';
  } else if (pausa.value === 'rascunho') {
    ia.acao = () => escolher(null);
    ia.testid = 'ia-conversa-voltar';
  } else ia.acao = fechar;
  const gravarOuFechar = valor => () =>
    atual.value === valor ? fechar() : escolher(valor);
  return [
    ia,
    {
      chave: 'rascunho',
      icone: 'i-lucide-file-pen-line',
      testid: 'ia-conversa-rascunho',
      titulo: t('RAMON.IA_CONVERSA.MENU.RASCUNHO'),
      sub: t('RAMON.IA_CONVERSA.MENU.RASCUNHO_SUB'),
      acao: gravarOuFechar('rascunho'),
    },
    {
      chave: 'pausada',
      icone: 'i-lucide-pause',
      testid: 'ia-conversa-pausar',
      titulo: t('RAMON.IA_CONVERSA.MENU.PAUSAR'),
      sub: t('RAMON.IA_CONVERSA.MENU.PAUSAR_SUB'),
      acao: gravarOuFechar('pausada'),
    },
  ];
});

const verNaTrilha = () => {
  open.value = false;
  router.push({
    name: 'captain_como_ia_atende_index',
    query: { alvo: info.value.alvo },
  });
};
</script>

<!-- eslint-disable-next-line vue/no-root-v-if -->
<template>
  <div
    v-if="info"
    v-on-click-outside="fechar"
    class="relative ml-0.5"
    @keydown="navegarMenu"
  >
    <button
      type="button"
      data-testid="ia-conversa-btn"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-label="t('RAMON.IA_CONVERSA.CHIP.ARIA', { titulo })"
      :title="titulo"
      :data-estado="estado"
      :class="[
        soIcone ? BOTAO_CABECALHO_COMPACTO_ICONE : BOTAO_CABECALHO_COMPACTO,
        open && ABERTO_SECUNDARIO,
      ]"
      @click="alternar"
    >
      <span :class="visual.icone" class="size-4 shrink-0 text-n-slate-12" />
      <span
        data-ponto
        class="size-1.5 shrink-0 rounded-full"
        :class="visual.ponto"
      />
      <template v-if="!soIcone">
        <span class="min-w-0 truncate">{{ rotulo }}</span>
        <span class="i-lucide-chevron-down size-3 shrink-0 text-n-slate-10" />
      </template>
    </button>
    <div
      v-if="open"
      role="menu"
      class="absolute right-0 top-full mt-1.5 w-[296px]"
      :class="MENU_FLUTUANTE"
    >
      <div class="flex items-center gap-2.5 px-2 pb-2.5 pt-2">
        <AvatarIniciais nome="IA" :tamanho="28" tipo="ia" />
        <div class="min-w-0">
          <span
            class="block truncate font-semibold text-n-slate-12"
            :class="TEXTO_UI"
          >
            {{ nomeDaIa }}
          </span>
          <span class="block truncate text-n-slate-10" :class="TEXTO_META">
            {{ perfilLinha }}
          </span>
        </div>
      </div>
      <div :class="DIVISOR_MENU" />
      <button
        v-for="item in itens"
        :key="item.chave"
        type="button"
        role="menuitemradio"
        :aria-checked="atual === item.chave"
        :data-testid="item.testid"
        :class="[ITEM_POP_ALTO, atual === item.chave && 'bg-n-alpha-2']"
        @click="item.acao"
      >
        <span :class="item.icone" class="mt-0.5 size-4 shrink-0" />
        <span class="min-w-0 flex-1">
          <span class="block font-medium" :class="TEXTO_UI">
            {{ item.titulo }}
          </span>
          <span
            class="block"
            :class="[
              TEXTO_META,
              atual === item.chave ? 'text-n-slate-11' : 'text-n-slate-10',
            ]"
          >
            {{ item.sub }}
          </span>
        </span>
        <span
          v-if="atual === item.chave"
          class="i-lucide-check mt-0.5 size-3.5 shrink-0 text-n-slate-12"
        />
      </button>
      <div :class="DIVISOR_MENU" />
      <button
        v-if="estado !== 'pessoa'"
        type="button"
        role="menuitem"
        data-testid="ia-conversa-assumir"
        :class="ITEM_POP_ALTO_CENTRO"
        @click="escolher('pausada', { assumir: true })"
      >
        <span class="i-lucide-user-check size-4 shrink-0" />
        <span class="min-w-0 flex-1">
          <span class="block font-medium" :class="TEXTO_UI">
            {{ t('RAMON.IA_CONVERSA.MENU.ASSUMIR') }}
          </span>
          <span class="block text-n-slate-10" :class="TEXTO_META">
            {{ t('RAMON.IA_CONVERSA.MENU.ASSUMIR_SUB') }}
          </span>
        </span>
      </button>
      <button
        v-else
        type="button"
        role="menuitem"
        data-testid="ia-conversa-devolver"
        :class="ITEM_POP_ALTO_CENTRO"
        @click="devolverIa"
      >
        <span class="i-lucide-bot size-4 shrink-0" />
        <span class="font-medium" :class="TEXTO_UI">
          {{ t('RAMON.IA_CONVERSA.MENU.DEVOLVER') }}
        </span>
      </button>
      <template v-if="isAdmin">
        <div :class="DIVISOR_MENU" />
        <button
          type="button"
          role="menuitem"
          data-testid="ia-conversa-trilha"
          :class="ITEM_POP_ALTO_CENTRO"
          @click="verNaTrilha"
        >
          <span class="i-lucide-sliders-horizontal size-4 shrink-0" />
          <span class="font-medium" :class="TEXTO_UI">
            {{ t('RAMON.IA_CONVERSA.MENU.PERFIL') }}
          </span>
          <span
            class="i-lucide-external-link ml-auto size-3.5 shrink-0 text-n-slate-10"
          />
        </button>
      </template>
    </div>
  </div>
</template>
