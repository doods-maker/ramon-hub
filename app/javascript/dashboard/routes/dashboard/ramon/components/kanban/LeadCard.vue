<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import { brlInteiro } from '../../helpers/currency';
import { proximoPasso } from '../../helpers/nextAction';
import {
  responsavelDoLead,
  docsDoCartao,
  duracaoCurta,
  pilulaDoCartao,
  prazoNaEtapa,
  prioridadeNoCartao,
  estadoSla,
  riscoDoCartao,
  sinaisDoCartao,
  textoDoRotulo,
} from '../../helpers/cartaoLead';
import { useRelogio } from '../../composables/useRelogio';
import Button from 'dashboard/components-next/button/Button.vue';
import AvatarIniciais from '../AvatarIniciais.vue';
import PilulaSla from './PilulaSla.vue';
import SeloValidacao from './SeloValidacao.vue';
import AcoesDoCartao from './AcoesDoCartao.vue';
import {
  ANEL,
  ATALHO,
  SELECIONADO,
  SOMBRA_XS,
  FILETE_RISCO,
  FOCO_ANEL,
  AVATAR_IA,
  CHIP_NEUTRO,
  TEXTO_TOM,
  TEXTO_UI,
  TOM,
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
const emit = defineEmits([
  'openConversation',
  'openLead',
  'openDossie',
  'toggleSelect',
  'move',
]);
// Peças só do cartão do Funil (7.4, GL-11 item 9: o que é de uma tela mora nela).
// Barra de ações do cartão do Funil (AcoesDoCartao): à vista no hover, no foco
// por teclado dentro do cartão (has-[:focus-visible]) e no da própria raiz
// (focus-visible: a raiz tem tabindex). O checkbox de lote segue a mesma regra.
// Classes literais: o Tailwind só gera o que aparece escrito.
const BARRA_NO_HOVER =
  'hidden group-hover:flex group-has-[:focus-visible]:flex group-focus-visible:flex';
const CHECKBOX_NO_HOVER =
  'hidden group-hover:grid group-has-[:focus-visible]:grid group-focus-visible:grid';
// Folga do nome e da tese para não passarem embaixo da barra: a barra tem
// 4 × 28 + 2 de p-px + 2 de borda = 116, a 8 da borda (end-2) = 124; a coluna
// já para a 42 da borda (padding 12 + botão de conversa 24 − 4 do -me-1 + gap 10).
// 124 − 42 = 82, arredondado para 84 (2 px de ar).
const FOLGA_BARRA = 'pe-[84px]';
const FOLGA_BARRA_NO_HOVER =
  'group-hover:pe-[84px] group-has-[:focus-visible]:pe-[84px] group-focus-visible:pe-[84px]';

const cardEl = ref(null);
watch(
  () => props.focused,
  isFocused => {
    if (isFocused)
      cardEl.value?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
);

const { t } = useI18n();

// As leituras do store daqui
// ficam defensivas para testes com store mínimo (só alguns getters).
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
const prazo = computed(() =>
  prazoNaEtapa(props.lead, stages.value, agora.value)
);
const textoPrazo = computed(() => {
  const { dias, limite, passou } = prazo.value;
  if (passou)
    return t('RAMON.KANBAN.CARD.PRAZO_PASSOU', { n: dias, limite }, dias);
  if (dias === 0) return t('RAMON.KANBAN.CARD.PRAZO_HOJE');
  return limite === null
    ? t('RAMON.KANBAN.CARD.PRAZO_DIAS', { n: dias }, dias)
    : t('RAMON.KANBAN.CARD.PRAZO_DE', { dias, limite });
});
const docs = computed(() => {
  const d = docsDoCartao(props.lead);
  return d && { ...d, texto: textoDoRotulo(t, d) };
});
const responsavel = computed(() => responsavelDoLead(props.lead));
const rotuloResponsavel = computed(() =>
  responsavel.value.ia
    ? t('RAMON.KANBAN.CARD.RESPONSAVEL_IA')
    : t('RAMON.KANBAN.CARD.RESPONSAVEL', { nome: responsavel.value.nome })
);
const passo = computed(() => proximoPasso(props.lead, t, agora.value));
const pilula = computed(() =>
  pilulaDoCartao(props.lead, stages.value, agora.value)
);
const textoPilula = computed(() => {
  const { chave, ms } = pilula.value;
  if (chave === 'PASSO') return passo.value.texto;
  if (chave !== 'ESPERA') return t(`RAMON.KANBAN.CARD.PILULA_${chave}`);
  const { n, unidade } = duracaoCurta(ms);
  const tempo = t(`RAMON.KANBAN.CARD.DURACAO_${unidade.toUpperCase()}`, { n });
  return t('RAMON.KANBAN.CARD.PILULA_ESPERA', { tempo });
});
// "Marcar próximo passo" abre o agendamento da barra de ações, ancorado na própria pílula.
const acoesRef = ref(null);
const marcarPasso = e =>
  acoesRef.value.agendarEm(e.currentTarget.getBoundingClientRect());
const prioridade = computed(() => prioridadeNoCartao(props.lead));
const rotuloPrioridade = computed(
  () =>
    // eslint-disable-next-line @intlify/vue-i18n/no-dynamic-keys -- chave nativa CONVERSATION.PRIORITY.OPTIONS.* (chavePrioridade)
    prioridade.value && t(prioridade.value.rotulo)
);

const sla = computed(() => estadoSla(props.lead, stages.value, agora.value));

// Barra de ações (hover/foco): o cartão só repassa o mover; o resto é efeito daqui.
const agents = computed(() => store?.getters?.['agents/getAgents'] || []);
// Mesma regra de papel do useAdmin (só o administrador troca SDR e Closer), sem ele:
// o useAdmin monta um computed por getter do store, em cada cartão do quadro.
const podeAtribuir = computed(
  () => store?.getters?.getCurrentRole === 'administrator'
);
const slaEstourado = computed(() => sla.value?.tipo === 'estourado');
const menuAberto = ref(false);

const atribuir = async ({ campo, agentId }) => {
  try {
    await store.dispatch('leads/update', {
      id: props.lead.id,
      [`${campo}_id`]: agentId,
    });
    useAlert(
      campo === 'closer'
        ? t('RAMON.KANBAN.CARD_ACOES.ATRIBUIDO_CLOSER')
        : t('RAMON.KANBAN.CARD_ACOES.ATRIBUIDO')
    );
  } catch (e) {
    useAlert(t('RAMON.FUNIL.SAVE_ERROR'));
  }
};
const copiarTelefone = async () => {
  try {
    await copyTextToClipboard(props.lead.contact_phone);
    useAlert(t('RAMON.KANBAN.CARD.PHONE_COPIED'));
  } catch (e) {
    useAlert(t('RAMON.DOCS.COPY_FAILED'));
  }
};
const agendar = async ({ dueAt, title }) => {
  try {
    await store.dispatch('leadTasks/create', {
      leadId: props.lead.id,
      title,
      kind: 'follow_up',
      dueAt,
    });
    useAlert(t('RAMON.KANBAN.CARD.TASK_SCHEDULED'));
  } catch (e) {
    useAlert(t('RAMON.TASKS.CREATE_ERROR'));
  }
};

// Risco = filete à esquerda por box-shadow (regra em riscoDoCartao).
const risco = computed(() =>
  riscoDoCartao(props.lead, stages.value, agora.value)
);
// Um só entre anel (foco do j/k), filete e sombra: duas shadow-[…] não somam. A seleção
// do lote (FU-13) é outline + fundo, então soma com qualquer um deles.
const rootClass = computed(() => {
  const fundo = props.selected ? SELECIONADO : 'bg-n-solid-1';
  if (props.focused) return [fundo, ANEL];
  return [fundo, risco.value ? FILETE_RISCO[risco.value] : SOMBRA_XS];
});

const TESTID_SINAL = {
  docs: 'docs-badge',
  followups: 'follow-up-badge',
  zapsign: 'zapsign-seal',
  contrato: 'contrato-limpo-badge',
  prescricao: 'prescription-badge',
  reuniao: 'sinal-reuniao',
  closer: 'sinal-closer',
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
// Barra à vista com menu aberto ou no cartão do J/K (lá ela mostra a tecla C).
const barraFixa = computed(() => menuAberto.value || props.focused);
const mostraCheckbox = computed(
  () => props.lote || props.selected || menuAberto.value
);
</script>

<template>
  <div
    ref="cardEl"
    data-testid="lead-card"
    :data-lead-id="lead.id"
    tabindex="0"
    class="group relative cursor-pointer rounded-xl border border-n-weak p-3 transition-colors hover:border-n-strong"
    :class="[rootClass, FOCO_ANEL, menuAberto && '!border-n-strong']"
    @click="emit('openLead', lead)"
    @keydown.enter.self="emit('openLead', lead)"
  >
    <!-- Linha 1: avatar (ou checkbox de lote) + nome + SLA + subtítulo + conversa -->
    <div class="flex items-start gap-2.5">
      <div class="relative size-7 shrink-0 mt-0.5">
        <!-- [.ramon-drag-lift_&] fica no class estático: o eslint --fix o quebra dentro de :class em array -->
        <AvatarIniciais
          :nome="lead.name"
          :tamanho="28"
          forte
          aria-hidden="true"
          class="[.ramon-drag-lift_&]:!visible"
          :class="{ invisible: selectable && mostraCheckbox }"
        />
        <button
          v-if="selectable"
          data-testid="select-toggle"
          type="button"
          role="checkbox"
          :aria-checked="String(selected)"
          :aria-label="t('RAMON.KANBAN.LIST.SELECT', { name: lead.name })"
          class="absolute inset-1.5 place-items-center rounded-[4px] border-[1.5px] border-solid p-0 [.ramon-drag-lift_&]:!hidden"
          :class="[
            mostraCheckbox ? 'grid' : CHECKBOX_NO_HOVER,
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
      <div
        data-testid="card-title-col"
        class="min-w-0 flex-1"
        :class="barraFixa ? FOLGA_BARRA : FOLGA_BARRA_NO_HOVER"
      >
        <div class="flex items-center gap-1.5">
          <button
            data-testid="lead-card-body"
            class="flex min-w-0 items-center gap-1.5 p-0 text-left"
            :aria-keyshortcuts="focused ? t('RAMON.KANBAN.TECLA.FICHA') : null"
            @click.stop="emit('openLead', lead)"
          >
            <p
              class="mb-0 pe-0 font-semibold truncate text-n-slate-12"
              :class="TEXTO_UI"
            >
              {{ lead.name }}
            </p>
            <!-- GL-16: a tecla só no cartão do J/K, onde E e C agem de verdade -->
            <kbd
              v-if="focused"
              data-testid="tecla-ficha"
              class="shrink-0 text-n-slate-11"
              :class="ATALHO"
            >
              {{ t('RAMON.KANBAN.TECLA.FICHA') }}
            </kbd>
          </button>
          <!-- estourado vai para a pílula do pé -->
          <PilulaSla v-if="!slaEstourado" :estado="sla" />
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

    <!-- Linha 2: valor (se há) + dias contra o limite da etapa + responsável -->
    <div class="flex items-center gap-2 mt-2.5 h-5">
      <span
        v-if="temValor"
        data-testid="lead-value"
        class="whitespace-nowrap tabular-nums font-semibold text-n-slate-12"
        :class="TEXTO_UI"
      >
        {{ brlInteiro(lead.value) }}
      </span>
      <span class="flex-1" />
      <span
        v-if="prazo"
        data-testid="stage-age"
        :title="$t('RAMON.KANBAN.CARD.AGE_TIP')"
        class="truncate tabular-nums text-xs"
        :class="
          prazo.passou
            ? [TEXTO_TOM.ruby, 'font-semibold']
            : 'text-n-slate-11 dark:text-n-slate-10'
        "
      >
        {{ textoPrazo }}
      </span>
      <span
        data-testid="lead-responsavel"
        role="img"
        :aria-label="rotuloResponsavel"
        :title="rotuloResponsavel"
        class="inline-flex shrink-0"
      >
        <AvatarIniciais
          :nome="responsavel.ia ? rotuloResponsavel : responsavel.nome"
          :tamanho="20"
          forte
          :tipo="responsavel.ia ? 'ia' : 'pessoa'"
          aria-hidden="true"
        />
      </span>
    </div>

    <!-- Linha 3: documentos recebidos -->
    <div
      v-if="docs"
      data-testid="docs-barra"
      role="img"
      :title="docs.texto"
      :aria-label="docs.texto"
      class="flex items-center gap-[3px] mt-2.5"
    >
      <span
        v-for="n in docs.total"
        :key="n"
        class="h-1.5 flex-1 rounded-sm"
        :class="n <= docs.recebidos ? 'bg-n-teal-9' : 'bg-n-sunken'"
      />
      <span class="ms-1.5 text-xs tabular-nums text-n-slate-11">
        {{ `${docs.recebidos}/${docs.total}` }}
      </span>
    </div>

    <SeloValidacao
      v-if="pilula?.chave !== 'VALIDACAO'"
      :lead="lead"
      class="mt-2"
    />

    <!-- Sinais: só quando há algum -->
    <div
      v-if="temSinais"
      data-testid="sinais"
      class="flex items-center gap-2.5 mt-2 h-5"
    >
      <span
        v-if="prioridade"
        data-testid="sinal-prioridade"
        :title="$t('RAMON.KANBAN.CARD.PRIORIDADE', { nome: rotuloPrioridade })"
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
        {{ rotuloPrioridade }}
      </span>
      <span
        v-for="sinal in sinais.itens"
        :key="sinal.chave"
        :data-testid="sinal.testid"
        role="img"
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
        :class="CHIP_NEUTRO"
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

    <!-- Pé: uma pílula só, a mais urgente (pilulaDoCartao) -->
    <button
      v-if="pilula?.chave === 'MARCAR'"
      type="button"
      data-testid="marcar-passo"
      aria-haspopup="true"
      class="flex w-full items-center gap-1.5 mt-2.5 px-2 py-1 rounded-md border border-dashed border-n-strong text-xs leading-4 text-n-slate-11 hover:bg-n-hover hover:text-n-slate-12"
      :class="FOCO_ANEL"
      @click.stop="marcarPasso"
    >
      <span class="i-lucide-calendar-plus size-3.5 shrink-0" />
      {{ textoPilula }}
    </button>
    <div
      v-else-if="pilula"
      data-testid="pilula"
      :title="passo.vazio ? textoPilula : passo.texto"
      class="flex items-center gap-1.5 mt-2.5 px-2 py-1 rounded-md text-xs leading-4"
      :class="
        pilula.tom === 'slate' ? 'bg-n-sunken text-n-slate-12' : TOM[pilula.tom]
      "
    >
      <span
        class="size-3.5 shrink-0"
        :class="
          pilula.tom === 'slate' ? 'i-lucide-calendar' : 'i-lucide-clock-alert'
        "
      />
      <span class="truncate">{{ textoPilula }}</span>
    </div>

    <div
      data-testid="card-actions-wrap"
      class="[.ramon-drag-lift_&]:!hidden"
      :class="barraFixa ? '!flex' : BARRA_NO_HOVER"
    >
      <AcoesDoCartao
        ref="acoesRef"
        :lead="lead"
        :teclas="focused"
        :stages="stages"
        :agents="agents"
        :pode-atribuir="podeAtribuir"
        :sla-estourado="slaEstourado"
        @open-conversation="id => emit('openConversation', id)"
        @move="payload => emit('move', payload)"
        @assign="atribuir"
        @open-dossie="l => emit('openDossie', l)"
        @schedule="agendar"
        @copy-phone="copiarTelefone"
        @menu-change="aberto => (menuAberto = aberto)"
      />
    </div>
  </div>
</template>
