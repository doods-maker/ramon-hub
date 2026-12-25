<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from 'dashboard/components-next/button/Button.vue';
import AvisoFalha from '../AvisoFalha.vue';
import EsqueletoLinhas from '../EsqueletoLinhas.vue';
import {
  CARTAO,
  CHIP,
  FOCO_ANEL,
  TEXTO_META,
  TEXTO_UI,
  TITULO_CARTAO,
  TOM,
  TOQUE_CELULAR,
} from '../../helpers/ui';

// As reuniões do dia, com a linha vermelha do agora entre a que passou e a próxima.
const props = defineProps({
  // null = ainda não chegou (esqueleto)
  itens: { type: Array, default: null },
  falhou: { type: Boolean, default: false },
  agora: { type: Number, required: true },
});
const emit = defineEmits(['abrir', 'tentar', 'verSemana']);
const { t } = useI18n();

const hora = quando =>
  new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(quando));
const dia = quando =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(
    new Date(quando)
  );

// As reuniões com o agora (null) no meio: depois das que passaram, antes da próxima.
const linhas = computed(() => {
  const passou = item => new Date(item.due_at).getTime() < props.agora;
  return [
    ...props.itens.filter(passou),
    null,
    ...props.itens.filter(item => !passou(item)),
  ];
});
const apoio = item =>
  item.completed_at
    ? t('RAMON.HOJE.AGENDA.FEITA')
    : [item.title, item.user_name].filter(Boolean).join(' · ');
</script>

<template>
  <section
    data-testid="agenda-hoje"
    :class="CARTAO"
    class="flex flex-col gap-3"
  >
    <h2 class="m-0" :class="TITULO_CARTAO">
      {{ t('RAMON.HOJE.AGENDA.TITULO') }}
    </h2>
    <AvisoFalha
      v-if="falhou"
      data-testid="agenda-erro"
      :frase="t('RAMON.HOJE.AGENDA.ERRO')"
      @tentar="emit('tentar')"
    />
    <EsqueletoLinhas v-else-if="!itens" data-testid="agenda-carregando" />
    <p
      v-if="itens && !itens.length"
      data-testid="agenda-vazia"
      class="m-0 text-n-slate-11"
      :class="TEXTO_UI"
    >
      {{ t('RAMON.HOJE.AGENDA.VAZIA') }}
    </p>
    <div v-else-if="itens" class="flex flex-col gap-2">
      <template v-for="item in linhas" :key="item?.id ?? 'agora'">
        <p
          v-if="!item"
          data-testid="agenda-agora"
          class="m-0 flex items-center gap-2 text-[11px] font-semibold tabular-nums leading-4 text-[rgb(var(--ramon-perigo-texto))] after:h-0.5 after:flex-1 after:bg-n-ruby-9 after:content-['']"
        >
          {{ t('RAMON.HOJE.AGENDA.AGORA', { hora: hora(agora) }) }}
        </p>
        <button
          v-else
          type="button"
          data-testid="agenda-item"
          class="grid w-full grid-cols-[44px_minmax(0,1fr)] items-start gap-2.5 !p-0 !text-left"
          :class="FOCO_ANEL"
          @click="emit('abrir', item.lead_id)"
        >
          <span
            class="pt-2 font-medium tabular-nums"
            :class="[
              TEXTO_UI,
              item.completed_at ? 'text-n-slate-11' : 'text-n-slate-12',
            ]"
          >
            {{ hora(item.due_at) }}
          </span>
          <span
            class="min-w-0 rounded-lg px-3 py-2"
            :class="
              item.completed_at
                ? 'bg-n-sunken'
                : 'ramon-bloco ramon-grupo-reuniao'
            "
          >
            <span class="flex min-w-0 items-center gap-1.5">
              <span
                class="truncate"
                :class="[
                  TEXTO_UI,
                  item.completed_at
                    ? 'text-n-slate-11'
                    : 'font-semibold text-n-slate-12',
                ]"
              >
                {{ item.lead_name }}
              </span>
              <span
                v-if="item.vencida"
                data-testid="agenda-vencida"
                class="shrink-0"
                :class="[CHIP, TOM.ruby]"
              >
                {{
                  t('RAMON.HOJE.AGENDA.VENCIDA', {
                    data: dia(item.due_at),
                  })
                }}
              </span>
            </span>
            <span class="block truncate text-n-slate-11" :class="TEXTO_META">
              {{ apoio(item) }}
            </span>
          </span>
        </button>
      </template>
    </div>
    <Button
      data-testid="agenda-semana"
      class="self-start"
      :class="TOQUE_CELULAR"
      link
      xs
      :label="t('RAMON.HOJE.AGENDA.VER_SEMANA')"
      @click="emit('verSemana')"
    />
  </section>
</template>
