<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import AvisoFalha from '../AvisoFalha.vue';
import EsqueletoLinhas from '../EsqueletoLinhas.vue';
import EstadoVazio from '../EstadoVazio.vue';
import IconeDoGrupo from './IconeDoGrupo.vue';
import NightCopilot from '../command/NightCopilot.vue';
import { seloValidacao } from '../../helpers/cartaoLead';
import {
  CARTAO,
  CHIP,
  FOCO_ANEL,
  LINHA,
  LINK,
  TEXTO_META,
  TEXTO_UI,
  TITULO_CARTAO,
  TOM,
  TOQUE_CELULAR,
} from '../../helpers/ui';

// "Espera a sua decisão": contratos para validar, peças para revisar e sugestões da IA. Uma linha por tipo, que abre ali
// mesmo; linha sem nada não aparece. Quem busca é a tela Hoje.
const props = defineProps({
  contratos: { type: Array, default: () => [] },
  pecas: { type: Array, default: () => [] },
  sugestoes: { type: Number, default: 0 },
  // ?sugestoes= vindo da Visão geral: já abre nas sugestões, filtrado pelo tipo
  foco: { type: String, default: '' },
  // nomes das fontes que não responderam: 'contratos' | 'pecas' | 'sugestoes'
  falhas: { type: Array, default: () => [] },
  carregando: { type: Boolean, default: false },
});
const emit = defineEmits(['abrir', 'tentar']);
const { t } = useI18n();

const aberta = ref(props.foco ? 'sugestoes' : '');
const alternar = nome => {
  aberta.value = aberta.value === nome ? '' : nome;
};

const atrasados = computed(
  () => props.contratos.filter(c => c.apto_dias_restantes < 0).length
);
const linhas = computed(() =>
  [
    {
      nome: 'contratos',
      total: props.contratos.length,
      icone: 'i-lucide-shield-check',
      cor: atrasados.value ? 'responder' : 'decisao',
      apoio: atrasados.value
        ? t(
            'RAMON.HOJE.DECISAO.ATRASADOS',
            { count: atrasados.value },
            atrasados.value
          )
        : t('RAMON.HOJE.DECISAO.NO_PRAZO'),
    },
    {
      nome: 'pecas',
      total: props.pecas.length,
      icone: 'i-lucide-file-text',
      cor: 'peca',
      apoio: t('RAMON.HOJE.DECISAO.PECAS_APOIO'),
    },
    {
      nome: 'sugestoes',
      total: props.sugestoes,
      icone: 'i-lucide-bot',
      cor: 'decisao',
      apoio: t('RAMON.HOJE.DECISAO.SUGESTOES_APOIO'),
    },
  ].filter(l => l.total && !props.falhas.includes(l.nome))
);

const textoDoSelo = selo =>
  t(`RAMON.APTO.SELO.${selo.chave}`, { count: selo.count }, selo.count);
const contratosComSelo = computed(() =>
  props.contratos.map(c => ({ ...c, selo: seloValidacao(c) }))
);

// ponytail: busca pelo nome do arquivo no Drive de quem abre (sem chamada à API); sem acesso à pasta, volta vazia.
const linkDrive = peca =>
  `https://drive.google.com/drive/search?q=${encodeURIComponent(peca)}`;
</script>

<template>
  <section data-testid="decisao" :class="CARTAO" class="flex flex-col gap-3">
    <h2 class="m-0" :class="TITULO_CARTAO">
      {{ t('RAMON.HOJE.DECISAO.TITULO') }}
    </h2>
    <AvisoFalha
      v-for="nome in falhas"
      :key="nome"
      :data-testid="`decisao-falha-${nome}`"
      :frase="t(`RAMON.HOJE.DECISAO.FALHA.${nome.toUpperCase()}`)"
      @tentar="emit('tentar', nome)"
    />
    <EsqueletoLinhas
      v-if="carregando"
      data-testid="decisao-carregando"
      :n="linhas.length ? 1 : 3"
    />
    <EstadoVazio
      v-else-if="!linhas.length && !falhas.length"
      data-testid="decisao-vazia"
      icone="i-lucide-check-check"
      :titulo="t('RAMON.HOJE.DECISAO.VAZIO')"
      :texto="t('RAMON.HOJE.DECISAO.VAZIO_TEXTO')"
    />
    <div
      v-for="linha in linhas"
      :key="linha.nome"
      class="rounded-lg border border-solid border-n-weak"
    >
      <button
        type="button"
        :data-testid="`decisao-${linha.nome}`"
        class="flex w-full items-center gap-3 !px-3 !py-2.5 !text-left hover:bg-n-hover !rounded-lg"
        :class="[FOCO_ANEL]"
        :aria-expanded="aberta === linha.nome"
        @click="alternar(linha.nome)"
      >
        <IconeDoGrupo :grupo="linha.cor" :icone="linha.icone" />
        <span class="min-w-0 flex-1">
          <span class="block font-medium text-n-slate-12" :class="TEXTO_UI">
            {{
              t(
                `RAMON.HOJE.DECISAO.${linha.nome.toUpperCase()}`,
                { count: linha.total },
                linha.total
              )
            }}
          </span>
          <span class="block text-n-slate-11" :class="TEXTO_META">
            {{ linha.apoio }}
          </span>
        </span>
        <span
          class="size-4 shrink-0 text-n-slate-11"
          :class="
            aberta === linha.nome
              ? 'i-lucide-chevron-down'
              : 'i-lucide-chevron-right'
          "
        />
      </button>
      <div
        v-if="aberta === linha.nome"
        :data-testid="`decisao-${linha.nome}-lista`"
        class="px-3 pb-3"
      >
        <template v-if="linha.nome === 'contratos'">
          <button
            v-for="contrato in contratosComSelo"
            :key="contrato.id"
            type="button"
            data-testid="decisao-contrato"
            class="flex w-full items-center gap-2"
            :class="[LINHA, TOQUE_CELULAR]"
            @click="emit('abrir', contrato.id)"
          >
            <span
              class="min-w-0 flex-1 truncate text-start text-n-slate-12"
              :class="TEXTO_UI"
            >
              {{ contrato.name }}
            </span>
            <span
              v-if="contrato.selo"
              class="shrink-0"
              :class="[CHIP, TOM[contrato.selo.tom]]"
            >
              {{ textoDoSelo(contrato.selo) }}
            </span>
          </button>
        </template>
        <template v-else-if="linha.nome === 'pecas'">
          <div
            v-for="peca in pecas"
            :key="peca.advbox_post_id"
            data-testid="decisao-peca"
            class="flex items-start gap-2 px-2 py-2"
          >
            <span class="min-w-0 flex-1">
              <span
                class="block truncate font-medium text-n-slate-12"
                :class="TEXTO_UI"
              >
                {{ peca.cliente_nome }}
              </span>
              <span class="block text-n-slate-11" :class="TEXTO_META">
                {{ peca.situacao }}
              </span>
              <a
                v-if="peca.peca"
                :href="linkDrive(peca.peca)"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex max-w-full items-center"
                :class="[LINK, TEXTO_META, TOQUE_CELULAR]"
              >
                <span class="truncate">{{ peca.peca }}</span>
              </a>
            </span>
            <span
              class="shrink-0"
              :class="[CHIP, peca.peca ? TOM.teal : TOM.amber]"
            >
              {{
                t(
                  peca.peca
                    ? 'RAMON.MEU_DIA.PECA_PRONTA'
                    : 'RAMON.MEU_DIA.PAROU'
                )
              }}
            </span>
          </div>
        </template>
        <NightCopilot v-else :foco="foco" />
      </div>
    </div>
  </section>
</template>
