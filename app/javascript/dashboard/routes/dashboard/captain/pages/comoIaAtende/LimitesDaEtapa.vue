<script setup>
// "Limites em {etapa}": a Permissão de cada ação da Etapa (clique alterna) e os Gatilhos de equipe.
// Emite o valor novo; quem grava no cfg é a página. Aviso de dependência da ação (âmbar) vai embaixo da linha dela.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAccount } from 'dashboard/composables/useAccount';
import {
  AVISO,
  CHIP,
  TOM,
  TEXTO_META,
  TEXTO_UI,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import {
  TOM_DO_ESTADO,
  alternarGatilho,
  baseDe,
  efetivo,
  gatilhosPadrao,
  permissaoEfetiva,
  proximaPermissao,
} from 'dashboard/routes/dashboard/ramon/helpers/perfilIa';

const props = defineProps({
  etapa: { type: Object, required: true },
  cfg: { type: Object, required: true },
  // corpo do GET (prontos, etapas, acoes, gatilhos)
  dados: { type: Object, required: true },
  travado: { type: Boolean, default: false },
  // [{ acao, tipo, link, rota }] do alvo (a página já resolveu a rota)
  avisos: { type: Array, default: () => [] },
});
const emit = defineEmits(['permissao', 'gatilhos']);
const { t } = useI18n();
const { accountScopedRoute } = useAccount();
const K = 'RAMON.COMO_IA.LIMITES';

const ICONE = {
  fora_do_horario: 'i-lucide-moon',
  pedir_documentos: 'i-lucide-file-text',
  desqualificar: 'i-lucide-user-x',
  mover_etapa: 'i-lucide-arrow-right-left',
  marcar_reuniao: 'i-lucide-calendar-check',
  citar_honorario: 'i-lucide-banknote',
  logistica: 'i-lucide-calendar-clock',
  contrato_zapsign: 'i-lucide-file-signature',
};
// Linhas só de leitura (spec): a confirmação da reunião é do fluxo Reuniões; desconto é sempre nunca.
const NEGOCIACAO = 'fase-negociacao';
const LEGENDA = [
  ['sozinha', 'bg-n-teal-9'],
  ['rascunho', 'bg-n-amber-9'],
  ['nunca', 'bg-n-ruby-9'],
  ['ajustado', 'bg-n-blue-9'],
];
const LINHA =
  'flex min-h-[52px] flex-wrap items-center gap-3 border-b border-n-weak px-1 py-2.5';

const pronto = computed(() => props.dados.prontos[baseDe(props.cfg)]);
const atual = computed(() =>
  // gatilhos também das conduzidas (Documentos); a Permissão segue a Trilha (conduzida = sempre antes do Marcador)
  efetivo(props.cfg, props.dados.prontos, [
    ...props.dados.etapas,
    ...(props.dados.conduzidas ?? []),
  ])
);
const linhas = computed(() =>
  props.dados.acoes
    .filter(acao => acao.etapas.includes(props.etapa.chave))
    .map(acao => ({
      ...acao,
      ...permissaoEfetiva(
        acao.chave,
        props.etapa.chave,
        props.cfg,
        props.dados.prontos,
        props.dados.etapas
      ),
      ajustada:
        atual.value.permissoes[acao.chave] !==
        pronto.value.permissoes[acao.chave],
    }))
);
// a confirmação da reunião anda com a Logística
const mostraConfirmacao = computed(() =>
  linhas.value.some(l => l.chave === 'logistica')
);
const avisosDe = acao => props.avisos.filter(a => a.acao === acao);
const ligados = computed(() => atual.value.gatilhos[props.etapa.chave]);
const padrao = computed(() => gatilhosPadrao(props.etapa, pronto.value));
const gatilhosAjustados = computed(
  () =>
    ligados.value.length !== padrao.value.length ||
    ligados.value.some(g => !padrao.value.includes(g))
);
// Gatilho só de Documentos (so_documentos) aparece só nas etapas conduzidas.
const conduzida = computed(() =>
  (props.dados.conduzidas ?? []).some(e => e.chave === props.etapa.chave)
);
const visiveis = computed(() =>
  props.dados.gatilhos.filter(g => conduzida.value || !g.so_documentos)
);

// Pendente (sem texto aprovado) nunca entra no prompt: aparece desligado mesmo se a lista o traz.
const ligado = gatilho =>
  !gatilho.pendente && ligados.value.includes(gatilho.chave);
const estado = valor => t(`RAMON.COMO_IA.ESTADO.${valor}`);
const trocar = linha =>
  emit(
    'permissao',
    linha.chave,
    proximaPermissao(atual.value.permissoes[linha.chave], linha.sem_nunca)
  );
const alternar = gatilho =>
  emit(
    'gatilhos',
    props.etapa.chave,
    alternarGatilho(ligados.value, gatilho.chave, props.dados.gatilhos)
  );
</script>

<template>
  <div>
    <div class="mb-2.5 flex flex-wrap items-baseline gap-2.5">
      <h3 class="text-sm font-semibold text-n-slate-12">
        {{ t(`${K}.TITULO`, { etapa: etapa.nome }) }}
      </h3>
      <span class="text-n-slate-10" :class="TEXTO_UI">{{
        t(`${K}.DICA`)
      }}</span>
    </div>
    <ul class="reset-base list-none border-t border-n-weak">
      <li
        v-for="linha in linhas"
        :key="linha.chave"
        :data-testid="`limite-${linha.chave}`"
        :class="LINHA"
      >
        <span
          :class="ICONE[linha.chave]"
          class="size-4 shrink-0 text-n-slate-10"
          aria-hidden="true"
        />
        <span
          class="flex min-w-0 flex-1 items-center gap-2 text-n-slate-12"
          :class="TEXTO_UI"
        >
          <span
            v-if="linha.ajustada"
            data-testid="ajustada"
            class="size-1.5 shrink-0 rounded-full bg-n-blue-9"
            :title="t(`${K}.AJUSTADO`)"
          />
          {{ t(`RAMON.COMO_IA.ACOES.${linha.chave}`) }}
        </span>
        <span
          v-if="linha.limitadoPeloMarcador"
          class="text-n-slate-10"
          :class="TEXTO_META"
        >
          {{ t(`${K}.LIMITADO`, { valor: estado(linha.propria) }) }}
        </span>
        <span
          v-if="linha.liberadoPeloMarcador"
          class="text-n-slate-10"
          :class="TEXTO_META"
        >
          {{ t(`${K}.LIBERADO`, { valor: estado(linha.propria) }) }}
        </span>
        <button
          type="button"
          data-testid="permissao"
          :disabled="travado"
          :aria-label="
            t(`${K}.TROCAR`, {
              acao: t(`RAMON.COMO_IA.ACOES.${linha.chave}`),
              valor: estado(linha.propria),
            })
          "
          class="min-w-[6.5rem] justify-between !gap-2 !py-1.5 !text-xs disabled:cursor-not-allowed"
          :class="[CHIP, TOM_DO_ESTADO[linha.valor]]"
          @click="trocar(linha)"
        >
          <span class="flex items-center gap-1.5">
            <span class="size-1.5 rounded-full bg-current" />
            {{ estado(linha.valor) }}
          </span>
          <span class="i-lucide-chevrons-up-down size-3 opacity-70" />
        </button>
        <p
          v-for="aviso in avisosDe(linha.chave)"
          :key="aviso.tipo"
          data-testid="aviso-acao"
          class="flex w-full flex-wrap items-center gap-2"
          :class="[AVISO, TOM.amber]"
        >
          <span
            class="i-lucide-triangle-alert size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span class="min-w-0 flex-1">
            {{ t(`RAMON.COMO_IA.AVISOS.${aviso.tipo}`) }}
          </span>
          <router-link :to="aviso.rota" class="font-medium hover:underline">
            {{ t(`RAMON.COMO_IA.AVISOS.LINK.${aviso.link}`) }}
          </router-link>
        </p>
      </li>
      <li
        v-if="mostraConfirmacao"
        data-testid="limite-confirmacao"
        :class="LINHA"
      >
        <span
          class="i-lucide-bell size-4 shrink-0 text-n-slate-10"
          aria-hidden="true"
        />
        <span class="min-w-0 flex-1 text-n-slate-12" :class="TEXTO_UI">
          {{ t(`${K}.CONFIRMACAO`) }}
        </span>
        <router-link
          :to="accountScopedRoute('captain_automacoes_index')"
          class="text-xs font-medium text-n-blue-11 hover:underline"
        >
          {{ t(`${K}.ABRIR_FLUXOS`) }}
        </router-link>
      </li>
      <li
        v-if="etapa.chave === NEGOCIACAO"
        data-testid="limite-desconto"
        :class="LINHA"
      >
        <span
          class="i-lucide-percent size-4 shrink-0 text-n-slate-10"
          aria-hidden="true"
        />
        <span class="min-w-0 flex-1 text-n-slate-12" :class="TEXTO_UI">
          {{ t(`${K}.DESCONTO`) }}
        </span>
        <span class="!py-1.5 !text-xs" :class="[CHIP, TOM.ruby]">
          <span class="i-lucide-lock size-3" aria-hidden="true" />
          {{ t(`${K}.REGRA`) }}
        </span>
      </li>
      <li data-testid="limite-gatilhos" :class="LINHA">
        <span
          class="i-lucide-hand size-4 shrink-0 text-n-slate-10"
          aria-hidden="true"
        />
        <span
          class="flex min-w-0 flex-1 items-center gap-2 text-n-slate-12"
          :class="TEXTO_UI"
        >
          <span
            v-if="gatilhosAjustados"
            class="size-1.5 shrink-0 rounded-full bg-n-blue-9"
            :title="t(`${K}.AJUSTADO`)"
          />
          {{ t(`${K}.GATILHOS`) }}
          <span
            class="i-lucide-info size-3.5 text-n-slate-10"
            role="img"
            :title="t(`${K}.GATILHOS_DICA`)"
            :aria-label="t(`${K}.GATILHOS_DICA`)"
          />
        </span>
        <span class="flex flex-wrap justify-end gap-1.5 md:max-w-[62%]">
          <button
            v-for="gatilho in visiveis"
            :key="gatilho.chave"
            type="button"
            :data-testid="`gatilho-${gatilho.chave}`"
            :disabled="travado || gatilho.pendente"
            :aria-pressed="ligado(gatilho)"
            :title="
              gatilho.pendente ? t(`${K}.PENDENTE`) : t(`${K}.GATILHOS_DICA`)
            "
            class="inline-flex items-center gap-1 rounded-full border border-solid px-2.5 py-1 text-xs disabled:cursor-not-allowed"
            :class="[
              ligado(gatilho)
                ? `border-transparent font-medium ${TOM.ruby}`
                : gatilho.pendente
                  ? 'border-dashed border-n-weak text-n-slate-10'
                  : 'border-n-weak text-n-slate-11 hover:border-n-slate-8',
            ]"
            @click="alternar(gatilho)"
          >
            <span
              v-if="ligado(gatilho)"
              class="i-lucide-check size-3"
              aria-hidden="true"
            />
            {{ gatilho.nome }}
            <span v-if="gatilho.pendente" class="text-[11px]">
              {{ t(`${K}.PENDENTE_SUFIXO`) }}
            </span>
          </button>
        </span>
      </li>
    </ul>
    <p class="mt-3 flex flex-wrap gap-4 text-xs text-n-slate-10">
      <span
        v-for="[chave, cor] in LEGENDA"
        :key="chave"
        class="inline-flex items-center gap-1.5"
      >
        <span class="size-2 rounded-full" :class="cor" />
        {{ t(`RAMON.COMO_IA.LEGENDA.${chave}`) }}
      </span>
    </p>
  </div>
</template>
