<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAccount } from 'dashboard/composables/useAccount';
import ChegadasAPI from 'dashboard/api/ramonChegadas';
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

// Tela Hoje (09/11/2026): as tarefas do ADVBOX de quem está logado.
// comAgenda (time advogados) = hoje + próximos 7 dias. As peças da esteira
// aparecem para quem tiver tarefa da esteira aberta (por ora, só o Eduardo) e
// somem quando a tarefa é concluída no ADVBOX.
const props = defineProps({ comAgenda: { type: Boolean, default: false } });
const { t } = useI18n();
const router = useRouter();
const { accountScopedRoute } = useAccount();

const dados = ref({ hoje: [], semana: [], esteira: [] });
const advboxFora = ref(false);
// O vazio só depois da resposta (HJ-15): até lá, esqueleto do tamanho da lista.
const carregando = ref(true);

const porDia = computed(() =>
  dados.value.semana.reduce((dias, item) => {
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

// ponytail: busca pelo nome do arquivo no Drive de quem abre (sem chamada à
// API); se a advogada não tiver acesso à pasta, a busca volta vazia.
const linkDrive = peca =>
  `https://drive.google.com/drive/search?q=${encodeURIComponent(peca)}`;

const carregar = async () => {
  carregando.value = true;
  try {
    const { data } = await ChegadasAPI.meuDia();
    dados.value = data.payload;
    advboxFora.value = false;
  } catch {
    advboxFora.value = true;
  } finally {
    carregando.value = false;
  }
};

onMounted(carregar);
</script>

<template>
  <section
    v-if="dados.esteira.length"
    data-testid="meu-dia-esteira-bloco"
    class="flex flex-col gap-2.5"
  >
    <h2 :class="TITULO">{{ t('RAMON.MEU_DIA.ESTEIRA') }}</h2>
    <div :class="CARTAO" class="flex flex-col gap-1">
      <div
        v-for="item in dados.esteira"
        :key="item.advbox_post_id"
        data-testid="meu-dia-esteira"
        class="flex items-start gap-3 px-2 py-2"
      >
        <div class="min-w-0 flex-1">
          <p class="truncate font-medium text-n-slate-12" :class="TEXTO_UI">
            {{ item.cliente_nome }}
          </p>
          <p class="truncate text-[11px] text-n-slate-10">
            {{ item.situacao }}
          </p>
          <a
            v-if="item.peca"
            :href="linkDrive(item.peca)"
            target="_blank"
            rel="noopener noreferrer"
            class="flex min-h-11 items-center text-xs text-n-blue-11 underline sm:min-h-0 sm:pt-1"
          >
            <span class="truncate">{{ item.peca }}</span>
          </a>
        </div>
        <span v-if="item.peca" :class="[CHIP, TOM.teal]">
          {{ t('RAMON.MEU_DIA.PECA_PRONTA') }}
        </span>
        <span v-else :class="[CHIP, TOM.amber]">
          {{ t('RAMON.MEU_DIA.PAROU') }}
        </span>
      </div>
    </div>
  </section>

  <section
    v-if="props.comAgenda"
    data-testid="meu-dia-agenda"
    class="flex flex-col gap-2.5"
  >
    <h2 :class="TITULO">{{ t('RAMON.MEU_DIA.HOJE') }}</h2>
    <div :class="CARTAO" class="flex flex-col gap-1">
      <EsqueletoLinhas v-if="carregando" data-testid="meu-dia-carregando" />
      <div v-else-if="advboxFora" data-testid="meu-dia-fora">
        <AvisoFalha
          :frase="t('RAMON.MEU_DIA.ADVBOX_FORA')"
          @tentar="carregar"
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
    <template v-if="!advboxFora">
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
