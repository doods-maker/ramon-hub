<script setup>
// Story do kit LiderHub (P01): tipografia, etiquetas, avatares, linha de dado,
// raios/sombras e camadas, com o dado fictício do catálogo do mockup.
// Os pacotes seguintes estendem esta Variant ao criar peças do catálogo.
import { onMounted, ref } from 'vue';
import AvatarIniciais from './AvatarIniciais.vue';
import AvisoDesfazer, { oferecerDesfazer } from './AvisoDesfazer.vue';
import {
  ANEL,
  CARTAO,
  CHIP,
  ICONE_DADO,
  LINHA_DADO,
  RAIO_BOLHA,
  RAIO_MEDIO,
  ROTULO_DADO,
  SOBRESCRITO,
  SOMBRA_COMPOSER,
  SOMBRA_FLOAT,
  SOMBRA_POP,
  SOMBRA_XS,
  TEXTO_CORPO,
  TEXTO_DESTAQUE,
  TEXTO_META,
  TEXTO_NOME,
  TEXTO_TITULO,
  TEXTO_UI,
  TOM,
  VALOR_DADO,
} from '../helpers/ui';

// junta classes: array com literais + constantes no :class o prettier-vue reescreve errado
const classes = (...partes) => partes.filter(Boolean).join(' ');
const TITULO_BLOCO = 'text-sm font-semibold mt-8 mb-3';
const VITRINE =
  'flex flex-wrap items-center gap-3 rounded-xl border border-n-weak bg-n-surface-2 p-4';
// CHIP_ETAPA nasce no P04; até lá a classe fica escrita aqui (D5: chip neutro com bolinha).
const CHIP_NEUTRO =
  'inline-flex h-5 items-center gap-[5px] rounded-md bg-n-sunken px-1.5 text-xs font-medium text-n-slate-11';
const ETIQUETA =
  'ramon-stage-pill inline-flex h-5 items-center gap-[5px] rounded-md px-1.5 text-xs font-medium';
const BOLINHA = 'ramon-stage-dot size-1.5 shrink-0 rounded-full';

const ETAPAS = [
  ['Novo', '#737373'],
  ['Qualificação', '#0EA5E9'],
  ['Proposta', '#F59E0B'],
  ['Assinatura', '#8B5CF6'],
  ['Última chance', '#F97316'],
  ['Fechado', '#14B8A6'],
  ['Documentos', '#D946EF'],
  ['Jurídico', '#0F766E'],
  ['Perdido', '#E5484D'],
];
const ETIQUETAS = [
  ['BPC/LOAS', '#0EA5E9'],
  ['cliente ativo', '#14B8A6'],
  ['urgente', '#F59E0B'],
  ['prescrição', '#E5484D'],
  ['perícia', '#8B5CF6'],
];
const TONS = [
  ['slate', 'Neutro'],
  ['blue', 'Ação'],
  ['teal', 'Ganho'],
  ['amber', 'Atenção'],
  ['ruby', 'Atrasado'],
];
const AVATARES = [
  [16, 'Larissa Prado'],
  [20, 'Bruno Teixeira'],
  [24, 'Marcos Hoffmann'],
  [28, 'Tereza Bittencourt'],
  [36, 'Valdir Schmitz'],
  [40, 'Rosana Becker'],
  [56, 'Osmar Pereira'],
];
const LINHAS = [
  ['i-lucide-ticket', 'Protocolo', '#212', { mono: true }],
  ['i-lucide-users', 'Time', 'Comercial', {}],
  ['i-lucide-signal', 'Prioridade', 'Sem prioridade', { vazio: true }],
  ['i-lucide-scale', 'Tese', 'Auxílio-acidente', {}],
  ['i-lucide-calendar-x', 'DCB', '14/03/2025', { mono: true }],
];
const CAMADAS = [
  ['n-canvas', 'bg-n-canvas'],
  ['n-sunken', 'bg-n-sunken'],
  ['n-selected', 'bg-n-selected'],
  ['n-ia', 'bg-n-ia'],
  ['n-whats', 'bg-n-whats'],
];
const SOMBRAS = [
  ['SOMBRA_XS', SOMBRA_XS],
  ['SOMBRA_POP', SOMBRA_POP],
  ['SOMBRA_FLOAT', SOMBRA_FLOAT],
  ['SOMBRA_COMPOSER', SOMBRA_COMPOSER],
];

// Linha Pesos: a Geist variável faz 400 < 460 < 500 (iguais = fonte não carregou).
const PESOS = [
  ['font-normal', '400'],
  ['font-460', '460'],
  ['font-medium', '500'],
];
const refsPeso = ref([]);
const larguras = ref([]);
onMounted(async () => {
  await document.fonts.ready;
  larguras.value = refsPeso.value.map(el =>
    el.getBoundingClientRect().width.toFixed(1).replace('.', ',')
  );
});
</script>

<!-- eslint-disable @intlify/vue-i18n/no-raw-text -->
<template>
  <Story title="Ramon/Kit LiderHub" :layout="{ type: 'single' }">
    <Variant title="componentes">
      <div
        class="w-[720px] bg-n-background px-6 pb-10 pt-2 font-sans text-n-slate-12"
      >
        <h3 :class="TITULO_BLOCO">Tipografia</h3>
        <div :class="classes(VITRINE, 'flex-col !items-start')">
          <span :class="classes(SOBRESCRITO, 'text-n-slate-10')">
            Atendimento
          </span>
          <span :class="TEXTO_META">
            <span class="font-mono tabular-nums">14:02</span>
            · Auxílio-acidente · Joinville
          </span>
          <span :class="TEXTO_UI">Mandei a foto da CAT agora há pouco</span>
          <span :class="classes(TEXTO_NOME, 'font-semibold')">
            Rosana Becker
          </span>
          <span :class="TEXTO_CORPO">
            Boa tarde! Tem novidade do meu processo?
          </span>
          <span :class="TEXTO_TITULO">Funil</span>
          <span :class="TEXTO_DESTAQUE">Aprender com feedback</span>
          <div class="flex items-baseline gap-4 pt-2">
            <span class="text-xs text-n-slate-11">Pesos</span>
            <span
              v-for="([classe, peso], i) in PESOS"
              :key="peso"
              class="flex items-baseline gap-2"
            >
              <span
                :ref="el => (refsPeso[i] = el)"
                :class="classes(classe, 'text-sm')"
              >
                Atendimento
              </span>
              <span
                v-if="larguras[i]"
                class="font-mono text-xs text-n-slate-11"
              >
                {{ peso }} · {{ larguras[i] }} px
              </span>
            </span>
          </div>
        </div>

        <h3 :class="TITULO_BLOCO">Etiquetas e status</h3>
        <div :class="VITRINE">
          <span
            v-for="[nome, cor] in ETAPAS"
            :key="nome"
            :class="CHIP_NEUTRO"
            :style="`--stage: ${cor}`"
          >
            <span :class="BOLINHA" />
            {{ nome }}
          </span>
        </div>
        <div :class="classes(VITRINE, 'mt-2')">
          <span
            v-for="[nome, cor] in ETIQUETAS"
            :key="nome"
            :class="ETIQUETA"
            :style="`--stage: ${cor}`"
          >
            <span :class="BOLINHA" />
            {{ nome }}
          </span>
          <span :class="classes(CHIP, TOM.verde, 'font-mono tabular-nums')">
            2
          </span>
          <span :class="classes(CHIP, TOM.verde, 'font-mono tabular-nums')">
            9+
          </span>
        </div>
        <div :class="classes(VITRINE, 'mt-2')">
          <span
            v-for="[tom, texto] in TONS"
            :key="tom"
            :class="classes(CHIP, TOM[tom])"
          >
            {{ texto }}
          </span>
        </div>

        <h3 :class="TITULO_BLOCO">Avatares</h3>
        <div :class="VITRINE">
          <AvatarIniciais
            v-for="[tamanho, nome] in AVATARES"
            :key="nome"
            :nome="nome"
            :tamanho="tamanho"
          />
          <AvatarIniciais nome="IA" tipo="ia" :tamanho="20" />
          <AvatarIniciais nome="IA" tipo="ia" :tamanho="28" />
          <AvatarIniciais nome="ADVBOX" tipo="integracao" :tamanho="20" />
          <AvatarIniciais nome="ZapSign" tipo="integracao" :tamanho="28" />
        </div>

        <h3 :class="TITULO_BLOCO">Linha de dado</h3>
        <div :class="classes(VITRINE, '!block w-[340px] !px-0 !py-3')">
          <div :class="classes(SOBRESCRITO, 'px-4 pb-1 text-n-slate-10')">
            Atendimento
          </div>
          <div
            v-for="[icone, rotulo, valor, op] in LINHAS"
            :key="rotulo"
            :class="classes(LINHA_DADO, op.vazio && 'ramon-flash')"
          >
            <span :class="classes(icone, ICONE_DADO)" />
            <span :class="ROTULO_DADO">{{ rotulo }}</span>
            <span :class="classes(VALOR_DADO, 'text-n-slate-12')">
              <span
                :class="
                  classes(
                    op.mono && 'font-mono tabular-nums',
                    op.vazio && 'text-n-slate-10'
                  )
                "
              >
                {{ valor }}
              </span>
            </span>
          </div>
        </div>

        <h3 :class="TITULO_BLOCO">Raios, sombras, anel, arraste</h3>
        <div :class="VITRINE">
          <div
            :class="
              classes('size-14 border border-n-weak bg-n-solid-1', RAIO_MEDIO)
            "
          />
          <div
            :class="
              classes('size-14 border border-n-weak bg-n-solid-1', RAIO_BOLHA)
            "
          />
          <div
            v-for="[nome, sombra] in SOMBRAS"
            :key="nome"
            :class="
              classes(CARTAO, sombra, 'font-mono text-[11px] text-n-slate-11')
            "
          >
            {{ nome }}
          </div>
          <button
            :class="
              classes(ANEL, 'rounded-lg bg-n-solid-1 px-3 py-1.5 text-sm')
            "
          >
            ANEL
          </button>
          <div
            :class="classes(CARTAO, 'ramon-drag-lift text-xs text-n-slate-11')"
          >
            ramon-drag-lift
          </div>
        </div>

        <h3 :class="TITULO_BLOCO">Camadas</h3>
        <div :class="VITRINE">
          <div
            v-for="[nome, fundo] in CAMADAS"
            :key="nome"
            class="flex flex-col items-center gap-1.5"
          >
            <div
              :class="
                classes(fundo, RAIO_MEDIO, 'size-10 border border-n-weak')
              "
            />
            <span class="font-mono text-[11px] text-n-slate-11">{{
              nome
            }}</span>
          </div>
        </div>
        <h3 :class="TITULO_BLOCO">Aviso com Desfazer</h3>
        <div :class="VITRINE">
          <button
            type="button"
            class="rounded-lg border border-n-weak px-3 py-1.5 text-sm"
            @click="
              oferecerDesfazer(
                'Regra apagada',
                () => new Promise(r => setTimeout(r, 600))
              )
            "
          >
            Apagar regra
          </button>
          <AvisoDesfazer />
        </div>
      </div>
    </Variant>
  </Story>
</template>
