<script setup>
// Um passo no quadro (mockup .no / .ramo-no): bloco de ícone na cor do tipo,
// título, detalhe, aviso de rascunho, erro com texto e hora da execução.
// Cheio = 440; compacto (ramo lateral, sem filhos) = 204. Alça de entrada em
// cima; saída de eixo no meio do pé; saídas laterais à direita.
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useI18n, I18nT } from 'vue-i18n';
import { onClickOutside } from '@vueuse/core';
import { Handle, Position, useVueFlow } from '@vue-flow/core';
import { useMapGetter } from 'dashboard/composables/store';
import AvatarIniciais from 'dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue';
import { DEFAULT_STAGE_COLOR } from 'dashboard/routes/dashboard/ramon/helpers/stage';
import {
  ANEL,
  ANEL_PERIGO,
  CHIP_20,
  FOCO_ANEL,
  MENU,
  RAIO_MEDIO,
  SOBRESCRITO,
  SOMBRA_XS,
  TEXTO_META,
  TEXTO_NOME,
  TEXTO_UI,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import {
  COR_PASSO,
  PASSOS,
  SEM_VALOR,
  chaveDoTipo,
  corDoPasso,
  iconeDoPasso,
  ladoDaSaida,
  saidasDe,
} from './fluxo';

const props = defineProps({
  id: { type: String, required: true },
  tipo: { type: String, required: true },
  config: { type: Object, default: () => ({}) },
  estado: { type: String, default: '' }, // execução: ''|'aceso'|'atual'|'apagado'
  selecionado: { type: Boolean, default: false },
  erro: { type: String, default: '' },
  secao: { type: Object, default: null }, // valor de secoesDoQuadro
  limite: { type: Object, default: null }, // { limite, hoje }, só o gatilho
  rodou: { type: Object, default: null }, // { em: iso, falhou }
  somenteLeitura: { type: Boolean, default: false },
  folha: { type: Boolean, default: false },
  entrando: { type: Boolean, default: false },
});
const emit = defineEmits(['adicionar', 'configurar', 'duplicar', 'excluir']);

const K = 'CAPTAIN_RAMON.FLUXOS';
const { t } = useI18n();
const etapas = useMapGetter('leadConfig/getStages');
const caixas = useMapGetter('inboxes/getInboxes');
const etiquetas = useMapGetter('labels/getLabels');
const agentes = useMapGetter('agents/getAgents');
const times = useMapGetter('teams/getTeams');

const BORDA = {
  '': 'border-n-weak hover:border-n-strong',
  atual: 'border-[rgb(var(--ramon-atencao-texto))]',
};
const PORTA =
  '!size-2 !min-h-0 !min-w-0 !rounded-full !border !border-n-strong !bg-n-solid-1';
const PONTO = '·';
const CHIP_NEUTRO = `${CHIP_20} bg-n-sunken text-n-slate-11`;
const PILULA = `${CHIP_20} ramon-stage-pill border`;
const ITEM_MENU = `flex h-8 w-full items-center rounded-lg px-2 text-left ${TEXTO_UI} text-n-slate-12 hover:bg-n-hover ${FOCO_ANEL}`;

const gatilho = computed(() => props.tipo === 'gatilho');
const compacto = computed(() => !!props.secao?.compacto);
const saidas = computed(() => saidasDe(props.tipo, props.config));
const lateral = computed(() =>
  saidas.value.filter(s => ladoDaSaida(props.tipo, props.config, s) === 'lado')
);
// porta nova/apagada (casos do escolha): o Vue Flow remede as portas do passo
const { updateNodeInternals } = useVueFlow();
watch(
  () => saidas.value.join(),
  () => nextTick(() => updateNodeInternals([props.id]))
);

// entrada do passo recém-inserido: sobe e aparece; o reduced-motion zera a duração
const visivel = ref(!props.entrando);
onMounted(() => {
  if (props.entrando)
    requestAnimationFrame(() => {
      visivel.value = true;
    });
});

const moldura = computed(() => {
  const m = [
    props.erro
      ? 'border-[rgb(var(--ramon-perigo-texto))]'
      : (props.selecionado && 'border-n-brand') ||
        BORDA[props.estado] ||
        BORDA[''],
  ];
  if (props.selecionado) m.push(props.erro ? ANEL_PERIGO : ANEL);
  if (props.estado === 'apagado') m.push('opacity-[.35]');
  if (props.entrando && !visivel.value) m.push('opacity-0 translate-y-2');
  return m;
});

const porId = (lista, id) =>
  (lista.value || []).find(x => String(x.id) === String(id));
const nomes = (lista, ids) =>
  (lista.value || [])
    .filter(x => (ids || []).includes(x.id))
    .map(x => x.name)
    .join(', ');
const curto = texto =>
  texto && texto.length > 48 ? `${texto.slice(0, 47)}…` : texto || '';

const acao = computed(() =>
  props.tipo === 'acao_chatwoot' && props.config.acoes?.length === 1
    ? props.config.acoes[0]
    : null
);
const condicao = computed(() =>
  props.tipo === 'se' && props.config.condicoes?.length === 1
    ? props.config.condicoes[0]
    : null
);

const titulo = computed(() => {
  if (props.config.rotulo) return props.config.rotulo;
  if (condicao.value?.campo) return t(`${K}.CAMPOS.${condicao.value.campo}`);
  return t(`${K}.${chaveDoTipo(props.tipo, props.config)}`);
});

// chip de etiqueta/etapa com a cor dela; valor que não existe vira texto
const chipDe = (achado, texto) => ({
  texto: achado?.title || achado?.name || texto,
  cor: achado ? achado.color || DEFAULT_STAGE_COLOR : null,
});
const etiquetaPorTitulo = valor => {
  const l = (etiquetas.value || []).find(
    x => x.title === valor || String(x.id) === String(valor)
  );
  return chipDe(l, valor);
};
const etapaPorValor = valor => {
  const e =
    porId(etapas, valor) || (etapas.value || []).find(x => x.name === valor);
  return chipDe(e, valor);
};

const caixasDoGatilho = computed(() => {
  const c = props.config;
  if (
    !gatilho.value ||
    ['horario_conta', 'relogio', 'lead_parado', 'evento_advbox'].includes(
      c.tipo
    ) ||
    c.tipo === 'lead_mudou_etapa'
  )
    return [];
  return (caixas.value || []).filter(x => (c.caixa_ids || []).includes(x.id));
});

function detalheTexto() {
  const c = props.config;
  switch (props.tipo) {
    case 'gatilho':
      if (c.tipo === 'horario_conta')
        return c.a_cada_minutos
          ? t(`${K}.NO.A_CADA`, { n: c.a_cada_minutos })
          : t(`${K}.NO.AS_HORA`, { quando: c.hora || '—' });
      if (['relogio', 'lead_parado'].includes(c.tipo))
        return t(`${K}.NO.AS_HORA`, {
          quando: c.hora || (c.tipo === 'lead_parado' ? '11:00' : '—'),
        });
      if (c.tipo === 'evento_advbox')
        return (
          (c.regras || []).map(r => t(`${K}.REGRAS_ADVBOX.${r}`)).join(', ') ||
          t(`${K}.NO.QUALQUER_EVENTO`)
        );
      if (c.tipo === 'lead_mudou_etapa')
        return c.para_etapa_ids?.length
          ? t(`${K}.NO.PARA`, { etapas: nomes(etapas, c.para_etapa_ids) })
          : t(`${K}.NO.QUALQUER_ETAPA`);
      return '';
    case 'se':
      return t(`${K}.NO.CONDICOES`, { n: (c.condicoes || []).length });
    case 'mover_etapa': {
      const nome = nomes(etapas, [c.etapa_id]);
      return nome ? t(`${K}.NO.PARA`, { etapas: nome }) : '';
    }
    case 'criar_tarefa':
      return curto(c.titulo);
    case 'esperar': {
      if (c.ate === 'horario_comercial')
        return t(`${K}.PAINEL.ESPERAR_HORARIO`);
      if (c.desde === 'conversa' && c.prazo === 'sla_caixa')
        return t(`${K}.PAINEL.ESPERAR_SLA`);
      const tempo = `${c.quantidade ?? ''} ${c.unidade ? t(`${K}.${Number(c.quantidade) === 1 ? 'UNIDADES_UM' : 'UNIDADES'}.${c.unidade}`) : ''}`;
      if (c.desde === 'conversa') return t(`${K}.NO.DESDE_CONVERSA`, { tempo });
      return c.antes_de === 'reuniao'
        ? t(`${K}.NO.ANTES_DA_REUNIAO`, { tempo })
        : tempo;
    }
    case 'acao_chatwoot':
      return (c.acoes || [])
        .map(a => t(`${K}.ACOES_CHATWOOT.${a.action_name}`, a.action_name))
        .join(', ');
    case 'perguntar_ia':
      return curto(c.pergunta);
    case 'rascunho_ia':
    case 'rodar_skill':
      return curto(c.instrucao);
    case 'advbox':
      return c.acao ? t(`${K}.PAINEL.ADVBOX_ACOES.${c.acao}`) : '';
    case 'webhook':
      // só o host: o caminho/query pode levar token do hook
      return c.url?.match(/^https?:\/\/([^/?#]+)/)?.[1] || '';
    case 'trocar_responsavel':
      return c.papel ? t(`${K}.PAPEIS.${c.papel}`) : '';
    case 'preencher_campo':
      return c.chave || '';
    case 'rotina':
      return c.rotina ? t(`${K}.ROTINAS.${c.rotina}`) : '';
    case 'parar':
      return t(
        `${K}.NO.${props.secao?.secao === 'OUTRO' ? 'PARAR_OUTRO' : 'PARAR'}`
      );
    default:
      return curto(c.texto);
  }
}

// Detalhe rico (chips/avatar) ou texto; o `tipo` do retorno escolhe o bloco no template
const detalhe = computed(() => {
  const c = props.config;
  if (caixasDoGatilho.value.length)
    return {
      tipo: 'caixas',
      texto: t(
        `${K}.NO.${caixasDoGatilho.value.length > 1 ? 'SO_NAS_CAIXAS' : 'SO_NA_CAIXA'}`
      ),
      itens: caixasDoGatilho.value.map(x => x.name),
    };
  if (condicao.value) {
    const { campo, operador, valor } = condicao.value;
    const op = t(`${K}.OPERADORES.${operador}`);
    if (SEM_VALOR.includes(operador) || valor === undefined || valor === '')
      return { tipo: 'texto', texto: op };
    if (campo === 'etiquetas')
      return { tipo: 'chip', texto: op, chip: etiquetaPorTitulo(valor) };
    if (campo === 'etapa')
      return { tipo: 'chip', texto: op, chip: etapaPorValor(valor) };
    return { tipo: 'texto', texto: `${op} ${valor}` };
  }
  if (props.tipo === 'escolha' && c.campo)
    return {
      tipo: 'escolha',
      campo: t(`${K}.CAMPOS.${c.campo}`),
      casos: t(`${K}.NO.CASOS`, { n: (c.casos || []).length }),
    };
  if (acao.value) {
    const [p] = acao.value.action_params || [];
    if (acao.value.action_name === 'assign_agent') {
      const nome = porId(agentes, p)?.name;
      return nome
        ? { tipo: 'pessoa', nome }
        : { tipo: 'vazio', texto: t(`${K}.NO.NINGUEM`) };
    }
    if (['add_label', 'remove_label'].includes(acao.value.action_name))
      return {
        tipo: 'chips',
        chips: (acao.value.action_params || []).map(etiquetaPorTitulo),
      };
    if (acao.value.action_name === 'assign_team')
      return { tipo: 'texto', texto: porId(times, p)?.name || '' };
  }
  return { tipo: 'texto', texto: detalheTexto() };
});

const cor = computed(() => corDoPasso(props.tipo, props.config));
const icone = computed(() => iconeDoPasso(props.tipo, props.config));
const rascunho = computed(() => !!PASSOS[props.tipo]?.rascunho);

const FORMATO_HORA = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
const hora = computed(() =>
  props.rodou?.em ? FORMATO_HORA.format(new Date(props.rodou.em)) : ''
);

// alças laterais empilhadas a 12 px em volta de 50% da altura
const topoLateral = saida =>
  `calc(50% + ${(lateral.value.indexOf(saida) - (lateral.value.length - 1) / 2) * 12}px)`;
const rotuloSaida = saida => {
  if (['sim', 'nao', 'outro'].includes(saida)) return t(`${K}.SAIDAS.${saida}`);
  return (
    (props.config.casos || []).find(c => c.chave === saida)?.rotulo || saida
  );
};

const aberto = ref(false);
const menuEl = ref(null);
onClickOutside(menuEl, () => {
  aberto.value = false;
});
const escolher = fn => {
  aberto.value = false;
  fn();
};
</script>

<template>
  <div
    class="group relative border bg-n-solid-1"
    :class="[
      compacto
        ? 'flex min-h-[54px] w-[204px] items-center gap-2.5 rounded-xl px-2.5 py-2'
        : 'grid w-[440px] grid-cols-[40px_minmax(0,1fr)_auto] items-start gap-x-3 rounded-xl p-4',
      SOMBRA_XS,
      moldura,
      entrando
        ? 'transition-[opacity,transform] duration-[var(--ramon-dur-sm)] ease-[var(--ramon-ease-out)]'
        : '',
    ]"
    :data-testid="`no-${id}`"
  >
    <p
      v-if="secao"
      class="absolute bottom-full left-0 mb-1.5 text-n-slate-10"
      :class="SOBRESCRITO"
      :data-testid="`no-${id}-secao`"
    >
      {{ t(`${K}.SECAO.${secao.secao}`, { n: secao.n, rotulo: secao.rotulo }) }}
    </p>
    <Handle
      v-if="!gatilho"
      id="e"
      type="target"
      :position="Position.Top"
      :connectable="!somenteLeitura"
      :class="[
        PORTA,
        somenteLeitura ? 'opacity-0' : 'opacity-0 group-hover:opacity-100',
      ]"
    />
    <span
      class="grid shrink-0 place-items-center bg-n-sunken"
      :class="[
        compacto ? 'size-7 rounded-lg' : ['size-10', RAIO_MEDIO],
        cor === 'ia' ? COR_PASSO.ia : '',
      ]"
      :data-testid="`no-${id}-icone`"
    >
      <i
        :class="[
          icone,
          compacto ? 'size-4' : 'size-5',
          cor === 'ia' ? '' : COR_PASSO[cor],
        ]"
      />
    </span>

    <div class="min-w-0" :class="compacto ? 'flex-1' : 'pt-px'">
      <b
        class="block truncate font-medium text-n-slate-12"
        :class="compacto ? TEXTO_UI : TEXTO_NOME"
      >
        {{ titulo }}
      </b>
      <p
        v-if="
          ['texto', 'caixas', 'chip', 'vazio'].includes(detalhe.tipo) &&
          detalhe.texto
        "
        class="mt-0.5 text-n-slate-11"
        :class="[
          compacto ? ['truncate', TEXTO_META] : TEXTO_UI,
          !compacto && detalhe.tipo === 'texto' ? 'line-clamp-2' : '',
          !compacto && detalhe.tipo !== 'texto'
            ? 'flex flex-wrap items-center gap-1.5'
            : '',
          detalhe.tipo === 'vazio' ? '!text-n-slate-10' : '',
        ]"
      >
        <template v-if="detalhe.tipo === 'caixas'">
          {{ detalhe.texto }}
          <span v-for="n in detalhe.itens" :key="n" :class="CHIP_NEUTRO">
            <i class="i-lucide-inbox size-3" />{{ n }}
          </span>
        </template>
        <template v-else-if="detalhe.tipo === 'chip'">
          {{ detalhe.texto }}
          <span
            v-if="detalhe.chip.cor"
            :class="PILULA"
            :style="{ '--stage': detalhe.chip.cor }"
          >
            <span class="ramon-stage-dot size-1.5 rounded-full" />{{
              detalhe.chip.texto
            }}
          </span>
          <template v-else>{{ detalhe.chip.texto }}</template>
        </template>
        <template v-else>{{ detalhe.texto }}</template>
      </p>
      <p
        v-if="detalhe.tipo === 'escolha'"
        class="mt-0.5 flex flex-wrap items-center gap-1.5 text-n-slate-11"
        :class="compacto ? [TEXTO_META, 'truncate'] : TEXTO_UI"
      >
        {{ t(`${K}.NO.PELA`) }}
        <span :class="CHIP_NEUTRO">{{ detalhe.campo }}</span>
        {{ PONTO }} {{ detalhe.casos }}
      </p>
      <p
        v-else-if="detalhe.tipo === 'pessoa'"
        class="mt-0.5 flex items-center gap-1.5 text-n-slate-11"
        :class="compacto ? [TEXTO_META, 'truncate'] : TEXTO_UI"
      >
        <AvatarIniciais v-if="!compacto" :nome="detalhe.nome" :tamanho="20" />
        {{ detalhe.nome }}
      </p>
      <p
        v-else-if="detalhe.tipo === 'chips'"
        class="mt-0.5 flex flex-wrap items-center gap-1.5"
      >
        <span
          v-for="c in detalhe.chips"
          :key="c.texto"
          :class="c.cor ? PILULA : CHIP_NEUTRO"
          :style="c.cor ? { '--stage': c.cor } : null"
        >
          <span v-if="c.cor" class="ramon-stage-dot size-1.5 rounded-full" />
          {{ c.texto }}
        </span>
      </p>

      <p
        v-if="limite"
        class="mt-0.5 flex items-center gap-1.5 text-n-slate-10"
        :class="TEXTO_META"
        :data-testid="`no-${id}-limite`"
      >
        <i class="i-lucide-gauge size-3" />
        <I18nT keypath="CAPTAIN_RAMON.FLUXOS.NO.LIMITE" scope="global">
          <template #limite>
            <span class="font-mono tabular-nums">{{ limite.limite }}</span>
          </template>
          <template #hoje>
            <span class="font-mono tabular-nums">{{ limite.hoje }}</span>
          </template>
        </I18nT>
      </p>
      <p
        v-if="rascunho"
        class="mt-1.5 flex items-center gap-1 text-[rgb(var(--ramon-atencao-texto))]"
        :class="TEXTO_META"
      >
        <i class="i-lucide-file-pen-line size-3" />
        {{ t(`${K}.NO.SAI_RASCUNHO`) }}
      </p>
      <p
        v-if="erro"
        class="mt-1.5 flex items-start gap-1 text-[rgb(var(--ramon-perigo-texto))]"
        :class="TEXTO_META"
        :data-testid="`no-${id}-erro`"
      >
        <i
          class="mt-0.5 size-3 shrink-0"
          :class="rodou?.falhou ? 'i-lucide-circle-x' : 'i-lucide-circle-alert'"
        />
        {{ erro }}
      </p>
    </div>

    <span
      v-if="rodou"
      class="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium leading-4 tabular-nums"
      :class="
        rodou.falhou
          ? 'text-[rgb(var(--ramon-perigo-texto))]'
          : 'text-n-slate-10'
      "
      :title="t(`${K}.NO.${rodou.falhou ? 'FALHOU_AS' : 'RODOU_AS'}`, { hora })"
      :data-testid="`no-${id}-hora`"
    >
      {{ hora }}
      <i
        v-if="rodou.falhou"
        class="i-lucide-circle-x size-4 text-[rgb(var(--ramon-perigo-texto))]"
      />
      <i
        v-else
        class="i-lucide-circle-check size-4 text-[rgb(var(--ramon-sucesso-texto))]"
      />
    </span>
    <div
      v-else-if="!somenteLeitura && !compacto"
      ref="menuEl"
      class="nodrag relative"
    >
      <button
        type="button"
        class="-mr-1 -mt-0.5 grid size-6 place-items-center rounded-md text-n-slate-10 hover:bg-n-hover"
        :class="FOCO_ANEL"
        :aria-label="t(`${K}.NO.OPCOES`)"
        :data-testid="`no-${id}-opcoes`"
        @click.stop="aberto = !aberto"
      >
        <i class="i-lucide-ellipsis size-3.5" />
      </button>
      <div v-if="aberto" class="absolute right-0 top-7 z-10 w-44" :class="MENU">
        <button
          type="button"
          :class="ITEM_MENU"
          @click="escolher(() => emit('configurar'))"
        >
          {{ t(`${K}.NO.CONFIGURAR`) }}
        </button>
        <template v-if="!gatilho">
          <button
            type="button"
            :class="ITEM_MENU"
            @click="escolher(() => emit('duplicar'))"
          >
            {{ t(`${K}.PAINEL.DUPLICAR`) }}
          </button>
          <button
            type="button"
            class="text-[rgb(var(--ramon-perigo-texto))]"
            :class="[ITEM_MENU]"
            @click="escolher(() => emit('excluir'))"
          >
            {{ t(`${K}.PAINEL.EXCLUIR`) }}
          </button>
        </template>
      </div>
    </div>

    <!-- saída de eixo: meio do pé; laterais: à direita, empilhadas -->
    <template v-for="saida in saidas" :key="saida">
      <Handle
        v-if="ladoDaSaida(tipo, config, saida) === 'eixo'"
        :id="saida"
        type="source"
        :position="Position.Bottom"
        :connectable="!somenteLeitura"
        :title="rotuloSaida(saida)"
        :class="[
          PORTA,
          somenteLeitura ? 'opacity-0' : 'opacity-0 group-hover:opacity-100',
        ]"
      />
      <Handle
        v-else
        :id="saida"
        type="source"
        :position="Position.Right"
        :connectable="!somenteLeitura"
        :title="rotuloSaida(saida)"
        :style="{ top: topoLateral(saida) }"
        :class="[
          PORTA,
          somenteLeitura ? 'opacity-0' : 'opacity-0 group-hover:opacity-100',
        ]"
      />
    </template>

    <!-- "+" do fim: passo que ainda não leva a nada -->
    <div
      v-if="folha && saidas.length && !somenteLeitura && !compacto"
      class="absolute left-1/2 top-full flex h-10 w-6 -translate-x-1/2 flex-col items-center"
    >
      <span class="h-5 w-px bg-n-strong" />
      <button
        type="button"
        class="nodrag -mt-3 grid size-6 place-items-center rounded-full border border-n-weak bg-n-surface-2 text-n-slate-11 hover:border-n-strong hover:text-n-slate-12"
        :class="FOCO_ANEL"
        :aria-label="t(`${K}.NO.ADICIONAR_FIM`)"
        :data-testid="`no-${id}-mais`"
        @click="emit('adicionar')"
      >
        <i class="i-lucide-plus size-3.5" />
      </button>
    </div>
  </div>
</template>
