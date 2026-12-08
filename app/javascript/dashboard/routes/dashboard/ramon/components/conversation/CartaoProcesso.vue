<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AvatarIniciais from '../AvatarIniciais.vue';
import {
  dataHoraCompromisso,
  quando,
  tituloProcesso,
} from '../../helpers/clienteAdvbox';
import {
  CARTAO,
  RAIO_MEDIO,
  SOMBRA_XS,
  TEXTO_META,
  TEXTO_UI,
  TITULO_CARTAO,
} from '../../helpers/ui';

const props = defineProps({
  processo: { type: Object, required: true },
  variante: {
    type: String,
    default: 'painel',
    validator: v => ['painel', 'fio'].includes(v),
  },
});

defineOptions({ name: 'CartaoProcesso' });

const { t } = useI18n();
const CHAVE = 'RAMON.CARTAO_PROCESSO';

const FORMATO = { presencial: 'PRESENCIAL', 'por vídeo': 'POR_VIDEO' };
const BOLINHA = 'size-1.5 flex-none rounded-full';
const TITULO_VAZIO = `${TEXTO_UI} font-normal text-n-slate-11`;

const fio = computed(() => props.variante === 'fio');
const titulo = computed(() => tituloProcesso(props.processo));
const numero = computed(() => {
  const { tipo, valor } = titulo.value;
  if (tipo === 'requerimento')
    return t(`${CHAVE}.REQUERIMENTO`, { protocolo: valor });
  return fio.value ? t(`${CHAVE}.PROCESSO`, { numero: valor }) : valor;
});
const ariaLabel = computed(() => {
  if (fio.value) return t(`${CHAVE}.CONSULTADO`);
  return t(
    `${CHAVE}.${titulo.value.tipo === 'numero' ? 'ARIA_PROCESSO' : 'ARIA_REQUERIMENTO'}`
  );
});
const tese = computed(() =>
  [
    props.processo.assunto,
    props.processo.fase && t(`${CHAVE}.FASE`, { fase: props.processo.fase }),
  ]
    .filter(Boolean)
    .join(' · ')
);

const compromisso = computed(() => props.processo.compromisso);
const TIPO = { pericia: 'PERICIA', audiencia: 'AUDIENCIA' };
const tituloCompromisso = computed(() =>
  t(`${CHAVE}.COMPROMISSO.${TIPO[compromisso.value?.tipo] || 'OUTRO'}`)
);
const quandoCompromisso = computed(() => {
  const c = compromisso.value;
  const { data, hora } = dataHoraCompromisso(c.quando) ?? {};
  const formato = FORMATO[c.formato];
  return [
    hora ? t(`${CHAVE}.QUANDO`, { data, hora }) : data,
    formato && t(`${CHAVE}.FORMATO.${formato}`),
  ]
    .filter(Boolean)
    .join(' · ');
});

const atualizado = computed(() => {
  const valor = props.processo.ultimo_andamento_em;
  if (!valor) return '';
  const momento = quando(valor, new Date());
  if (!momento) return '';
  if (!momento.hoje) return t(`${CHAVE}.ATUALIZADO_EM`, { dia: momento.dia });
  return momento.hora
    ? t(`${CHAVE}.ATUALIZADO_HOJE`, { hora: momento.hora })
    : t(`${CHAVE}.ATUALIZADO_HOJE_SEM_HORA`);
});
const url = computed(() => props.processo.advbox_url);
</script>

<template>
  <article
    data-testid="cartao-processo"
    :aria-label="ariaLabel"
    :class="[CARTAO, SOMBRA_XS, fio && 'w-full max-w-[440px] mx-auto']"
  >
    <div class="flex min-w-0 items-center gap-3">
      <AvatarIniciais nome="ADVBOX" :tamanho="20" tipo="integracao" />
      <span
        data-testid="cartao-processo-numero"
        class="min-w-0 truncate font-mono text-sm font-medium text-n-slate-12"
      >
        {{ numero }}
      </span>
    </div>
    <p
      v-if="!fio && tese"
      data-testid="cartao-processo-tese"
      class="ml-8 mt-0.5 text-n-slate-10"
      :class="[TEXTO_META]"
    >
      {{ tese }}
    </p>

    <div class="mt-3 bg-n-sunken p-3" :class="[RAIO_MEDIO]">
      <p
        data-testid="cartao-processo-compromisso"
        class="flex items-center gap-2"
        :class="[compromisso ? TITULO_CARTAO : TITULO_VAZIO]"
      >
        <span
          :class="[BOLINHA, compromisso ? 'bg-n-brand' : 'bg-n-slate-10']"
        />
        {{ compromisso ? tituloCompromisso : t(`${CHAVE}.SEM_COMPROMISSO`) }}
      </p>
      <p
        v-if="compromisso"
        data-testid="cartao-processo-quando"
        class="pl-3.5 text-n-slate-11"
        :class="[TEXTO_META]"
      >
        {{ quandoCompromisso }}
      </p>
    </div>

    <div
      v-if="!fio && (atualizado || url)"
      data-testid="cartao-processo-rodape"
      class="mt-3 flex items-center justify-between text-n-slate-11"
      :class="[TEXTO_META]"
    >
      <span>{{ atualizado }}</span>
      <a
        v-if="url"
        data-testid="cartao-processo-link"
        :href="url"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1 font-medium text-n-blue-11 hover:underline"
      >
        {{ t(`${CHAVE}.VER_ADVBOX`) }}
        <span class="i-lucide-external-link size-3" aria-hidden="true" />
      </a>
    </div>
  </article>
</template>
