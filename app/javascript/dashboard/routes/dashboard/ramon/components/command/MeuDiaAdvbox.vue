<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import ChegadasAPI from 'dashboard/api/ramonChegadas';
import AvisoFalha from '../AvisoFalha.vue';
import EstadoVazio from '../EstadoVazio.vue';
import { CARTAO, CHIP, ESQUELETO, TITULO, TOM } from '../../helpers/ui';

// Tela Hoje (09/11/2026): as tarefas do ADVBOX de quem está logado.
// comAgenda (time advogados) = hoje + próximos 7 dias. As peças da esteira
// aparecem para quem tiver tarefa da esteira aberta (por ora, só o Eduardo) e
// somem quando a tarefa é concluída no ADVBOX.
const props = defineProps({ comAgenda: { type: Boolean, default: false } });
const { t } = useI18n();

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
          <p class="truncate text-[13px] font-medium text-n-slate-12">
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
      <div
        v-if="carregando"
        data-testid="meu-dia-carregando"
        aria-busy="true"
        class="flex flex-col"
      >
        <span v-for="n in 3" :key="n" class="flex flex-col gap-1.5 px-2 py-2">
          <span :class="ESQUELETO" class="h-4 w-48" />
          <span :class="ESQUELETO" class="h-3 w-32" />
        </span>
      </div>
      <div v-else-if="advboxFora" data-testid="meu-dia-fora">
        <AvisoFalha
          :frase="t('RAMON.MEU_DIA.ADVBOX_FORA')"
          @tentar="carregar"
        />
      </div>
      <EstadoVazio
        v-else-if="!dados.hoje.length"
        icone="i-lucide-calendar-check"
        :titulo="t('RAMON.MEU_DIA.SEM_HOJE')"
      />
      <div
        v-for="item in dados.hoje"
        :key="item.advbox_post_id"
        data-testid="meu-dia-hoje"
        class="flex items-center gap-3 px-2 py-2"
        :class="{ 'line-through': item.concluida }"
      >
        <div class="min-w-0 flex-1">
          <p
            class="truncate text-[13px] font-medium"
            :class="item.concluida ? 'text-n-slate-10' : 'text-n-slate-12'"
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
        <div
          v-if="carregando"
          data-testid="meu-dia-carregando"
          aria-busy="true"
          class="flex flex-col gap-2"
        >
          <span :class="ESQUELETO" class="h-3 w-20" />
          <span v-for="n in 2" :key="n" :class="ESQUELETO" class="h-4 w-56" />
        </div>
        <p v-else-if="!dados.semana.length" class="text-xs text-n-slate-10">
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
            class="truncate text-[13px] text-n-slate-12"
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
