<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useMutationObserver } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import RamonRelatoriosAPI from 'dashboard/api/ramonRelatorios';
import AvisoFalha from '../components/AvisoFalha.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import { AVISO, ESQUELETO, TOM } from '../helpers/ui';

// Reaproveitada pela aba Tráfego da área Marketing (rota passa painel e textos).
const props = defineProps({
  painel: { type: String, default: '' },
  textos: { type: String, default: 'RAMON.RELATORIOS' },
});

defineOptions({ name: 'RamonRelatorios' });

const { t } = useI18n();
const loading = ref(true);
const error = ref(false);
const configured = ref(false);
const embedUrl = ref('');

// O link assinado do Metabase vence (expires_at, 8h no backend): renova 5 min
// antes, sem piscar a tela. Iframe com erro: busca um link novo uma vez só.
const RENOVAR_ANTES_MS = 5 * 60 * 1000;
const MINIMO_MS = 60 * 1000;
let renovacao = null;
let tentouDeNovo = false;
// Só a resposta do último pedido vale (Tráfego ↔ Relatórios trocam o painel).
let pedido = 0;

const fetchEmbed = async ({ silencioso = false } = {}) => {
  pedido += 1;
  const meu = pedido;
  if (!silencioso) loading.value = true;
  error.value = false;
  try {
    const { data } = await RamonRelatoriosAPI.embed(props.painel);
    if (meu !== pedido) return;
    configured.value = data.configured;
    embedUrl.value = data.url || '';
    clearTimeout(renovacao);
    if (data.expires_at) {
      const espera = new Date(data.expires_at) - Date.now() - RENOVAR_ANTES_MS;
      renovacao = setTimeout(
        () => fetchEmbed({ silencioso: true }),
        Math.max(espera, MINIMO_MS)
      );
    }
  } catch {
    if (meu === pedido) error.value = true;
  } finally {
    if (meu === pedido) loading.value = false;
  }
};

// ponytail: o navegador quase nunca dispara `error` em iframe (HTTP 4xx/5xx
// carregam normal); cobre só falha de rede. Link vencido já é coberto acima.
const onIframeErro = () => {
  if (tentouDeNovo) return;
  tentouDeNovo = true;
  fetchEmbed({ silencioso: true });
};

// RS-32: o Metabase segue o tema do hub. O backend manda o link sem theme; no
// escuro (body.dark, themeHelper) o hash ganha theme=night. Trocar o tema com a
// tela aberta troca o embed na hora.
const escuro = ref(document.body.classList.contains('dark'));
useMutationObserver(
  document.body,
  () => {
    escuro.value = document.body.classList.contains('dark');
  },
  { attributes: true, attributeFilter: ['class'] }
);
const iframeSrc = computed(() => {
  if (!escuro.value || !embedUrl.value) return embedUrl.value;
  return `${embedUrl.value}${embedUrl.value.includes('#') ? '&' : '#'}theme=night`;
});

onMounted(fetchEmbed);
// RS-19: Tráfego e Relatórios usam esta tela; indo direto de uma para a outra
// (Ctrl+K, URL, voltar) o Vue a reaproveita e o onMounted não roda de novo.
watch(
  () => props.painel,
  () => fetchEmbed()
);
onUnmounted(() => clearTimeout(renovacao));
</script>

<template>
  <PaginaIntranet
    :titulo="t(`${textos}.TITLE`)"
    :subtitulo="t(`${textos}.SUBTITLE`)"
    largura="quadro"
  >
    <!-- quadro (7.1): o iframe vai de borda a borda; avisos com o recuo de 16 da linha do título -->
    <!-- carregando: o painel em esqueleto, do tamanho do iframe (7.2) -->
    <div
      v-if="loading"
      data-testid="relatorios-carregando"
      aria-busy="true"
      class="flex flex-1 p-4"
    >
      <span :class="ESQUELETO" class="flex-1 !rounded-xl" />
    </div>
    <AvisoFalha
      v-else-if="error"
      class="m-4 self-start"
      :frase="t(`${textos}.LOAD_ERROR`)"
      @tentar="fetchEmbed()"
    />
    <p
      v-else-if="!configured"
      :class="[AVISO, TOM.slate]"
      class="m-4 self-start"
    >
      {{ t(`${textos}.NOT_CONFIGURED`) }}
    </p>
    <div v-else class="flex flex-1 overflow-hidden bg-n-solid-1">
      <!-- só o #theme muda: o navegador não recarrega o iframe; a key troca e ele monta de novo -->
      <iframe
        :key="escuro ? 'noite' : 'dia'"
        :src="iframeSrc"
        class="border-0 w-full flex-1"
        :title="t(`${textos}.TITLE`)"
        @error="onIframeErro"
      />
    </div>
  </PaginaIntranet>
</template>
