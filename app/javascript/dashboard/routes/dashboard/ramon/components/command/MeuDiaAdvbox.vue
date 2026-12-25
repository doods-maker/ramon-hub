<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAccount } from 'dashboard/composables/useAccount';
import AvisoFalha from '../AvisoFalha.vue';
import EsqueletoLinhas from '../EsqueletoLinhas.vue';
import EstadoVazio from '../EstadoVazio.vue';
import {
  BOTAO_CABECALHO,
  CARTAO,
  CHIP,
  TITULO,
  TOM,
  TEXTO_META,
  TEXTO_UI,
  textoFeito,
} from '../../helpers/ui';

// Tela Hoje do jurídico (09/11/2026): as tarefas do ADVBOX de quem está logado, hoje e nos próximos 7 dias.
// Quem busca é a tela (useMeuDiaAdvbox): a mesma resposta traz as peças de "Espera a sua decisão".
const props = defineProps({
  dados: { type: Object, required: true },
  carregando: { type: Boolean, default: false },
  fora: { type: Boolean, default: false },
});
const emit = defineEmits(['tentar']);
const { t } = useI18n();
const router = useRouter();
const { accountScopedRoute } = useAccount();

const porDia = computed(() =>
  props.dados.semana.reduce((dias, item) => {
    (dias[item.data] ||= []).push(item);
    return dias;
  }, {})
);

// Meio-dia: a data do ADVBOX não tem fuso; evita cair no dia anterior.
const diaCurto = data =>
  new Date(`${data}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  });
</script>

<template>
  <section data-testid="meu-dia-agenda" class="flex flex-col gap-2.5">
    <h2 :class="TITULO">{{ t('RAMON.MEU_DIA.HOJE') }}</h2>
    <div :class="CARTAO" class="flex flex-col gap-1">
      <EsqueletoLinhas v-if="carregando" data-testid="meu-dia-carregando" />
      <div v-else-if="fora" data-testid="meu-dia-fora">
        <AvisoFalha
          :frase="t('RAMON.MEU_DIA.ADVBOX_FORA')"
          @tentar="emit('tentar')"
        />
      </div>
      <EstadoVazio
        v-else-if="!dados.hoje.length"
        data-testid="meu-dia-vazio"
        icone="i-lucide-calendar-check"
        :titulo="t('RAMON.MEU_DIA.SEM_HOJE')"
        :texto="t('RAMON.MEU_DIA.SEM_HOJE_TEXTO')"
        largo
      >
        <button
          type="button"
          :class="BOTAO_CABECALHO"
          class="mt-3"
          @click="router.push(accountScopedRoute('ramon_agenda'))"
        >
          <span class="i-lucide-calendar size-4" />
          {{ t('RAMON.MEU_DIA.ABRIR_AGENDA') }}
        </button>
      </EstadoVazio>
      <div
        v-for="item in dados.hoje"
        :key="item.advbox_post_id"
        data-testid="meu-dia-hoje"
        class="flex items-center gap-3 px-2 py-2"
        :class="{ 'line-through': item.concluida }"
      >
        <div class="min-w-0 flex-1">
          <p
            class="truncate font-medium"
            :class="[TEXTO_UI, textoFeito(item.concluida)]"
          >
            {{ item.tarefa }}
          </p>
          <p class="truncate text-[11px] text-n-slate-10">
            {{ [item.cliente_nome, item.local].filter(Boolean).join(' · ') }}
          </p>
        </div>
        <span
          v-if="item.prazo"
          data-testid="meu-dia-prazo"
          :class="[CHIP, TOM.amber]"
        >
          {{ t('RAMON.MEU_DIA.PRAZO', { dia: diaCurto(item.prazo) }) }}
        </span>
      </div>
    </div>

    <!-- ADVBOX fora: o aviso de cima basta; a semana não diz "sem tarefas" junto (HJ-15) -->
    <template v-if="!fora">
      <h2 :class="TITULO" class="mt-2.5">{{ t('RAMON.MEU_DIA.SEMANA') }}</h2>
      <div :class="CARTAO" class="flex flex-col gap-3">
        <EsqueletoLinhas
          v-if="carregando"
          data-testid="meu-dia-carregando"
          :n="2"
          :apoio="false"
        />
        <p
          v-else-if="!dados.semana.length"
          class="text-n-slate-10"
          :class="TEXTO_META"
        >
          {{ t('RAMON.MEU_DIA.SEM_SEMANA') }}
        </p>
        <div
          v-for="(itens, data) in porDia"
          :key="data"
          data-testid="meu-dia-dia"
          class="flex flex-col gap-1"
        >
          <p class="font-mono text-[11px] text-n-slate-10">
            {{ diaCurto(data) }}
          </p>
          <p
            v-for="item in itens"
            :key="item.advbox_post_id"
            data-testid="meu-dia-semana"
            class="truncate text-n-slate-12"
            :class="TEXTO_UI"
          >
            {{ item.tarefa }}
            <span v-if="item.cliente_nome" class="text-n-slate-10">
              {{ `· ${item.cliente_nome}` }}
            </span>
          </p>
        </div>
      </div>
    </template>
  </section>
</template>
