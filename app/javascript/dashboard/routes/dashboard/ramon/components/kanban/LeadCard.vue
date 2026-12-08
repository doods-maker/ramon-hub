<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import { brlInteiro } from '../../helpers/currency';
import { prescriptionInfo } from '../../helpers/prescription';
import { proximoPasso } from '../../helpers/nextAction';
import {
  responsavelDoLead,
  diasNaEtapa,
  prioridadeNoCartao,
  estadoSla,
  duracaoCurta,
  sinaisDoCartao,
  textoDoRotulo,
} from '../../helpers/cartaoLead';
import { useRelogio } from '../../composables/useRelogio';
import Button from 'dashboard/components-next/button/Button.vue';
import AvatarIniciais from '../AvatarIniciais.vue';
import MiniEsteira from '../lead/MiniEsteira.vue';
import {
  TOM,
  ANEL,
  SOMBRA_XS,
  FILETE_RISCO,
  FOCO_ANEL,
  AVATAR_IA,
} from '../../helpers/ui';

const props = defineProps({
  lead: { type: Object, required: true },
  focused: { type: Boolean, default: false },
  // Seleção em lote (visual por ora — a store de seleção chega em outra fase).
  selectable: { type: Boolean, default: false },
  selected: { type: Boolean, default: false },
  // Há seleção ativa no quadro: o checkbox fica sempre à vista.
  lote: { type: Boolean, default: false },
});
// openDossie fica declarado para o P13 religar no "Mais ações".
/* eslint-disable vue/no-unused-emit-declarations */
const emit = defineEmits([
  'openConversation',
  'openLead',
  'openDossie',
  'toggleSelect',
]);
/* eslint-enable vue/no-unused-emit-declarations */

const cardEl = ref(null);
watch(
  () => props.focused,
  isFocused => {
    if (isFocused)
      cardEl.value?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
);

const { t } = useI18n();

// useStore não lança fora de um app com store (retorna undefined); leituras de
// getters/dispatch ficam defensivas para o card renderizar em testes sem store.
const store = useStore();
const stages = computed(() => store?.getters?.['leadConfig/getStages'] || []);
const stage = computed(
  () => stages.value.find(s => s.id === props.lead.lead_stage_id) || null
);
const agora = useRelogio();

// Chip "IA moveu": o desfazer devolve o lead e o broadcast redesenha o card.
const desfazendo = ref(false);
const desfazerIa = async () => {
  desfazendo.value = true;
  try {
    await store.dispatch('leads/desfazerFunilAcao', {
      id: props.lead.id,
      acaoId: props.lead.funil_acao.id,
    });
  } catch (error) {
    useAlert(error?.response?.data?.message || t('RAMON.FUNIL_AUTO.ERRO'));
  } finally {
    desfazendo.value = false;
  }
};

const temValor = computed(() => {
  const v = props.lead.value;
  return v !== null && v !== undefined && v !== '';
});
const dias = computed(() => diasNaEtapa(props.lead, agora.value));
const responsavel = computed(() => responsavelDoLead(props.lead));
const passo = computed(() => proximoPasso(props.lead, t, agora.value));
const prioridade = computed(() => prioridadeNoCartao(props.lead));

const sla = computed(() => {
  const estado = estadoSla(props.lead, stages.value, agora.value);
  if (!estado) return null;
  const { n, unidade } = duracaoCurta(estado.ms);
  const texto = t(
    unidade === 'min'
      ? 'RAMON.KANBAN.CARD.DURACAO_MIN'
      : 'RAMON.KANBAN.CARD.DURACAO_H',
    { n }
  );
  return estado.tipo === 'restam'
    ? {
        tom: TOM.amber,
        texto,
        title: t('RAMON.KANBAN.SLA.REMAINING', { time: texto }),
      }
    : {
        estourado: true,
        tom: TOM.ruby,
        texto: t('RAMON.KANBAN.SLA.HA', { tempo: texto }),
        title: t('RAMON.KANBAN.SLA.OVERDUE_SINCE', { time: texto }),
      };
});

// Risco = filete à esquerda por box-shadow: perigo (prescrevendo, apodrecido,
// SLA estourado) tem prioridade sobre alerta (parado).
const risco = computed(() => {
  const limite = stage.value?.stalled_after_days;
  const apodrecido =
    limite != null && dias.value != null && dias.value > 2 * limite;
  const prescrevendo =
    prescriptionInfo(props.lead, new Date(agora.value))?.lostInstallments > 0;
  if (prescrevendo || apodrecido || sla.value?.estourado) return 'perigo';
  return props.lead.stalled ? 'alerta' : null;
});
// Um só entre anel (foco do j/k), filete e sombra: duas shadow-[…] não somam.
const rootClass = computed(() => {
  if (props.focused) return ANEL;
  return risco.value ? FILETE_RISCO[risco.value] : SOMBRA_XS;
});

const TESTID_SINAL = {
  docs: 'docs-badge',
  followups: 'follow-up-badge',
  zapsign: 'zapsign-seal',
  contrato: 'contrato-limpo-badge',
  prescricao: 'prescription-badge',
  reuniao: 'sinal-reuniao',
  apoio: 'sinal-apoio',
  temperatura: 'temperatura-chip',
};
const sinais = computed(() => {
  const { itens, extra } = sinaisDoCartao(props.lead, {
    etapa: stage.value,
    agora: agora.value,
  });
  return {
    itens: itens.map(sinal => ({
      ...sinal,
      testid: TESTID_SINAL[sinal.chave],
      texto: textoDoRotulo(t, sinal),
    })),
    extra: extra.map(sinal => textoDoRotulo(t, sinal)),
  };
});
const temSinais = computed(
  () =>
    prioridade.value ||
    sinais.value.itens.length ||
    sinais.value.extra.length ||
    props.lead.funil_acao
);
const mostraCheckbox = computed(() => props.lote || props.selected);
</script>

<template>
  <div
    ref="cardEl"
    class="group relative cursor-pointer rounded-xl border border-n-weak bg-n-solid-1 p-3 transition-colors hover:border-n-strong"
    :class="rootClass"
    @click="emit('openLead', lead)"
  >
    <!-- Linha 1: avatar (ou checkbox de lote) + nome + SLA + subtítulo + conversa -->
    <div class="flex items-start gap-2.5">
      <div class="relative size-6 shrink-0 mt-0.5">
        <AvatarIniciais
          :nome="lead.name"
          :tamanho="24"
          tipo="pessoa"
          aria-hidden="true"
          class="[.ramon-drag-lift_&]:!visible"
          :class="{ invisible: selectable && mostraCheckbox }"
        />
        <button
          v-if="selectable"
          data-testid="select-toggle"
          class="absolute inset-1 place-items-center rounded-[4px] border-[1.5px] border-solid p-0 [.ramon-drag-lift_&]:!hidden"
          :class="[
            mostraCheckbox
              ? 'grid'
              : 'hidden group-hover:grid group-focus-within:grid',
            selected
              ? 'bg-n-brand border-n-brand'
              : 'border-n-strong bg-n-solid-1',
            FOCO_ANEL,
          ]"
          @click.stop="emit('toggleSelect', lead)"
        >
          <span v-if="selected" class="i-lucide-check size-2.5 text-white" />
        </button>
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5">
          <button
            data-testid="lead-card-body"
            class="min-w-0 p-0 text-left"
            @click.stop="emit('openLead', lead)"
          >
            <p
              class="mb-0 pe-0 text-[13px] leading-5 font-semibold truncate text-n-slate-12"
            >
              {{ lead.name }}
            </p>
          </button>
          <span
            v-if="sla"
            data-testid="sla-pill"
            :title="sla.title"
            class="inline-flex items-center gap-[3px] h-[18px] px-[5px] rounded-md shrink-0 text-[11px] font-medium font-mono tabular-nums leading-none"
            :class="sla.tom"
          >
            <span class="i-lucide-timer size-3" />
            {{ sla.texto }}
          </span>
        </div>
        <p
          v-if="lead.thesis_name"
          class="mb-0 text-xs truncate text-n-slate-10"
        >
          {{ lead.thesis_name }}
        </p>
      </div>
      <Button
        v-if="lead.conversation_id"
        data-testid="open-conversation"
        ghost
        slate
        xs
        icon="i-lucide-message-square"
        class="shrink-0 !size-6 !p-0 !rounded-md -mt-0.5 -me-1 !text-n-slate-10"
        :class="FOCO_ANEL"
        :aria-label="
          $t('RAMON.KANBAN.CARD.ABRIR_CONVERSA', { nome: lead.name })
        "
        :title="$t('RAMON.KANBAN.CARD.ABRIR_CONVERSA', { nome: lead.name })"
        @click.stop="emit('openConversation', lead.conversation_id)"
      />
    </div>

    <!-- Linha 2: valor + tempo na etapa + responsável -->
    <div class="flex items-center gap-2 mt-2.5 h-5">
      <span
        v-if="temValor"
        data-testid="lead-value"
        class="flex-1 font-mono tabular-nums text-[13px] leading-5 font-semibold text-n-slate-12"
      >
        {{ brlInteiro(lead.value) }}
      </span>
      <span
        v-else
        data-testid="lead-value"
        class="flex-1 text-xs text-n-slate-10"
      >
        {{ $t('RAMON.KANBAN.CARD.SEM_VALOR') }}
      </span>
      <span
        v-if="dias !== null"
        data-testid="stage-age"
        :title="$t('RAMON.KANBAN.CARD.AGE_TIP')"
        class="inline-flex items-center gap-1 font-mono tabular-nums text-xs text-n-slate-10"
      >
        <span class="i-lucide-clock size-3" />
        {{
          dias === 0
            ? $t('RAMON.KANBAN.CARD.AGE_NOW')
            : $t('RAMON.KANBAN.CARD.AGE', { days: dias })
        }}
      </span>
      <span
        data-testid="lead-responsavel"
        role="img"
        :aria-label="
          responsavel.ia
            ? $t('RAMON.KANBAN.CARD.RESPONSAVEL_IA')
            : $t('RAMON.KANBAN.CARD.RESPONSAVEL', { nome: responsavel.nome })
        "
        :title="
          responsavel.ia
            ? $t('RAMON.KANBAN.CARD.RESPONSAVEL_IA')
            : $t('RAMON.KANBAN.CARD.RESPONSAVEL', { nome: responsavel.nome })
        "
        class="inline-flex shrink-0"
      >
        <AvatarIniciais
          :nome="
            responsavel.ia
              ? $t('RAMON.KANBAN.CARD.RESPONSAVEL_IA')
              : responsavel.nome
          "
          :tamanho="20"
          :tipo="responsavel.ia ? 'ia' : 'pessoa'"
          aria-hidden="true"
        />
      </span>
    </div>

    <!-- Linha 3: próximo passo -->
    <div
      :data-testid="passo.vazio ? 'no-next-action' : 'next-action'"
      class="flex items-center gap-1.5 mt-2 text-xs leading-4"
      :class="
        passo.atrasado
          ? 'text-[rgb(var(--ramon-perigo-texto))]'
          : 'text-n-slate-10'
      "
    >
      <span class="i-lucide-calendar size-3 shrink-0" />
      <span class="truncate">{{ passo.texto }}</span>
    </div>

    <!-- Sinais: só quando há algum -->
    <div
      v-if="temSinais"
      data-testid="sinais"
      class="flex items-center gap-2.5 mt-2 h-5"
    >
      <span
        v-if="prioridade"
        data-testid="sinal-prioridade"
        :title="
          $t('RAMON.KANBAN.CARD.PRIORIDADE', { nome: $t(prioridade.rotulo) })
        "
        class="inline-flex items-center gap-[5px] text-[11px] font-medium text-n-slate-11"
      >
        <span
          class="size-1.5 rounded-full"
          :class="
            prioridade.urgente
              ? 'bg-[rgb(var(--ramon-perigo-texto))]'
              : 'bg-[rgb(var(--ramon-atencao-texto))]'
          "
        />
        {{ $t(prioridade.rotulo) }}
      </span>
      <span
        v-for="sinal in sinais.itens"
        :key="sinal.chave"
        :data-testid="sinal.testid"
        :title="sinal.texto"
        :aria-label="sinal.texto"
        class="inline-flex items-center gap-[3px]"
      >
        <span
          class="size-3.5"
          :class="[
            sinal.icone,
            sinal.perigo
              ? 'text-[rgb(var(--ramon-perigo-texto))]'
              : 'text-n-slate-10',
          ]"
        />
        <span
          v-if="sinal.numero"
          class="text-[11px] font-medium font-mono tabular-nums text-n-slate-11"
        >
          {{ sinal.numero }}
        </span>
      </span>
      <span
        v-if="sinais.extra.length"
        data-testid="sinais-mais"
        :title="sinais.extra.join(' · ')"
        class="text-[11px] font-medium font-mono tabular-nums text-n-slate-11"
      >
        {{ `+${sinais.extra.length}` }}
      </span>
      <span
        v-if="lead.funil_acao"
        data-testid="funil-acao-chip"
        :title="
          $t('RAMON.FUNIL_AUTO.IA_MOVEU', { texto: lead.funil_acao.texto })
        "
        class="inline-flex items-center gap-[5px] h-5 px-1.5 rounded-md bg-n-sunken text-xs font-medium text-n-slate-11"
      >
        <span
          class="size-3 !rounded-[3px] inline-grid place-items-center"
          :class="AVATAR_IA"
        >
          <span class="i-lucide-bot size-[62%]" />
        </span>
        {{ $t('RAMON.FUNIL_AUTO.IA_MOVEU_CURTO') }}
        <button
          type="button"
          data-testid="funil-acao-desfazer"
          class="text-n-blue-11 hover:underline disabled:opacity-50"
          :disabled="desfazendo"
          @click.stop="desfazerIa"
        >
          {{ $t('RAMON.FUNIL_AUTO.DESFAZER') }}
        </button>
      </span>
    </div>

    <!-- Linha 4: mini esteira -->
    <MiniEsteira
      class="mt-2.5"
      :stages="stages"
      :current-id="lead.lead_stage_id"
    />
  </div>
</template>
