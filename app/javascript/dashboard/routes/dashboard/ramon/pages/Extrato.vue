<script setup>
// Extrato mensal da variável (playbook §13, item 6): o gestor vê todo mundo,
// lança papel/meta/fator do mês e o Programa de Metas do híbrido, e exporta em
// CSV; SDR/Closer veem só o seu. Duas grades (09/11/2026): sdr/closer = modelo
// A (valor até a meta e acima, × fator), hibrido = modelo B (comissão da tese +
// Programa). DSR em linha própria; bônus do Programa sem DSR por cima.
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import RamonExtratoAPI from 'dashboard/api/ramonExtrato';
import Button from 'dashboard/components-next/button/Button.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import BotaoAbrirConfiguracoes from '../components/BotaoAbrirConfiguracoes.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import { useUltimoPedido } from '../composables/useUltimoPedido';
import {
  CAMPO,
  CARTAO,
  CHIP,
  ITEM_MENU,
  ESQUELETO,
  RECARREGANDO,
  ROTULO,
  TEXTO_DESTAQUE,
  TITULO,
  TOM,
} from '../helpers/ui';
import { diaCurto, diaSp } from '../helpers/dataLocal';

defineOptions({ name: 'RamonExtrato' });

const { t } = useI18n();
const store = useStore();
const isAdmin = computed(
  () => store.getters.getCurrentRole === 'administrator'
);

const hoje = new Date();
const mes = ref(
  `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`
);
const loading = ref(true);
const error = ref(false);
const pessoas = ref([]);
// papel/meta/fator editáveis por pessoa (gestor), indexados pelo user id
const edicao = ref({});
const PAPEIS = ['sdr', 'closer', 'hibrido'];
// mês fechado antes de 09/11/2026 guardou o bônus como número (grade antiga)
const bonusDe = p => (Array.isArray(p.bonus) ? p.bonus : []);

const brl = valor =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    valor || 0
  );
const dataBr = iso => new Date(iso).toLocaleDateString('pt-BR');

// Mês fechado (regulamento §6): a API devolve o extrato guardado com
// fechado_em — só leitura, meta não muda mais.

// RS-33: a resposta de um mês que já saiu da tela é descartada; a recarga
// (ex.: depois de "Salvar meta") mantém os cartões, esmaecidos.
const pedido = useUltimoPedido();
// Falha ao atualizar o mesmo mês: o aviso vai em cima e os cartões ficam (7.2). Falha num mês
// novo: os cartões do mês anterior saem, para não passar por dados deste.
const mesCarregado = ref(null);
const listaNaTela = computed(
  () =>
    pessoas.value.length > 0 &&
    (!error.value || mesCarregado.value === mes.value)
);
// Do mês na tela: com a falha num mês novo, o "Fechado em" do anterior não aparece (listaNaTela).
const fechadoEm = computed(() =>
  listaNaTela.value ? pessoas.value[0]?.fechado_em : null
);
const podeEditar = computed(() => isAdmin.value && !fechadoEm.value);
const carregar = async () => {
  const atual = pedido.novo();
  loading.value = true;
  error.value = false;
  try {
    const { data } = await RamonExtratoAPI.get(mes.value);
    if (!atual()) return;
    pessoas.value = data.pessoas;
    mesCarregado.value = mes.value;
    edicao.value = Object.fromEntries(
      data.pessoas.map(p => [
        p.user.id,
        // fator vazio = vale o calculado; preenchido só se o gestor já corrigiu
        {
          papel: p.papel,
          meta: p.meta ?? '',
          fator: p.fator_base?.manual ? p.fator : '',
        },
      ])
    );
  } catch {
    if (atual()) error.value = true;
  } finally {
    if (atual()) loading.value = false;
  }
};

// RS-30: "Total do mês · dezembro", "12 de 50" com barra e a conta na ordem de leitura.
const mesNome = computed(() => {
  const [ano, m] = mes.value.split('-').map(Number);
  return new Date(ano, m - 1, 15).toLocaleDateString('pt-BR', {
    month: 'long',
  });
});
const pctMeta = p =>
  Math.min(100, Math.round(((p.contagem || 0) / p.meta) * 100));
const fatorBr = fator => Number(fator ?? 1).toLocaleString('pt-BR');
// "12 × R$ 30,00" ou, com dois valores (até a meta e acima), "10 × R$ 8,00 + 2 × R$ 12,00"
const somaMontada = unidades => {
  const porValor = new Map();
  unidades.forEach(u => {
    const valor = Number(u.valor) || 0;
    porValor.set(valor, (porValor.get(valor) || 0) + 1);
  });
  return [...porValor].map(([valor, n]) => `${n} × ${brl(valor)}`).join(' + ');
};
const conta = p => {
  const soma = p.unidades.reduce((acc, u) => acc + (Number(u.valor) || 0), 0);
  const bonus = bonusDe(p).length
    ? bonusDe(p).map(b => ({
        rotulo: t(`RAMON.EXTRATO.BONUS_TIPO.${b.tipo}`),
        valor: b.valor,
      }))
    : [{ rotulo: t('RAMON.EXTRATO.BONUS'), valor: 0 }];
  return [
    {
      chave: 'soma',
      op: '',
      rotulo: p.unidades.length
        ? t('RAMON.EXTRATO.CONTA_SOMA', { conta: somaMontada(p.unidades) })
        : t('RAMON.EXTRATO.CONTA_SOMA_VAZIA'),
      valor: brl(soma),
    },
    {
      chave: 'fator',
      op: '×',
      rotulo: t('RAMON.EXTRATO.FATOR'),
      valor: `× ${fatorBr(p.fator)}`,
    },
    {
      chave: 'variavel',
      op: '=',
      rotulo: t('RAMON.EXTRATO.VARIAVEL'),
      valor: brl(p.variavel ?? p.subtotal),
    },
    {
      chave: 'dsr',
      op: '+',
      rotulo: t('RAMON.EXTRATO.DSR'),
      valor: brl(p.dsr),
    },
    ...bonus.map(b => ({ chave: 'bonus', op: '+', ...b, valor: brl(b.valor) })),
    {
      chave: 'total',
      op: '=',
      rotulo: t('RAMON.EXTRATO.TOTAL'),
      valor: brl(p.total),
    },
  ];
};

const salvarMeta = async pessoa => {
  const { papel, meta, fator } = edicao.value[pessoa.user.id];
  try {
    await RamonExtratoAPI.salvarMeta({
      mes: mes.value,
      user_id: pessoa.user.id,
      papel,
      meta: Number(meta) || 0,
      fator: fator === '' || fator === null ? null : Number(fator),
    });
    useAlert(t('RAMON.EXTRATO.META_SALVA'));
    await carregar();
  } catch {
    useAlert(t('RAMON.EXTRATO.META_ERRO'));
  }
};

const exportarCsv = () => {
  const linhas = [['pessoa', 'papel', 'data', 'lead', 'evento', 'valor']];
  pessoas.value.forEach(p => {
    p.unidades.forEach(u => {
      linhas.push([
        p.user.name,
        p.papel,
        dataBr(u.data),
        u.lead_nome,
        t(`RAMON.EXTRATO.EVENTO.${u.evento}`),
        String(u.valor).replace('.', ','),
      ]);
    });
    const resumo = [
      [t('RAMON.EXTRATO.DSR'), p.dsr],
      ...bonusDe(p).map(b => [
        t(`RAMON.EXTRATO.BONUS_TIPO.${b.tipo}`),
        b.valor,
      ]),
      [t('RAMON.EXTRATO.TOTAL'), p.total],
    ];
    resumo.forEach(([rotulo, valor]) => {
      linhas.push([
        p.user.name,
        p.papel,
        '',
        '',
        rotulo,
        String(valor ?? 0).replace('.', ','),
      ]);
    });
  });
  const csv = linhas
    .map(l => l.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';'))
    .join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([String.fromCharCode(0xfeff) + csv], {
      type: 'text/csv;charset=utf-8',
    })
  );
  link.download = `extrato-variavel-${mes.value}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// Papel, meta, fator e Programa de Metas só abrem pelo "⋯": no dia a dia a tela é de leitura.
const configurando = ref(false);
const secaoPrograma = ref(null);

// Programa de Metas do híbrido (um por trimestre; kit contratacao, doc 09)
const programas = ref([]);
const VAZIO = {
  id: null,
  inicio: '',
  fim: '',
  faixa1Min: '',
  faixa1Valor: '',
  faixa2Min: '',
  faixa2Valor: '',
  gasAcima: '',
  gasValor: '',
  constMin: '',
  constMax: '',
  constValor: '',
};
const CAMPOS_PROGRAMA = [
  ['faixa1Min', 'FAIXA1_MIN', 'faixa1-min'],
  ['faixa1Valor', 'FAIXA1_VALOR', 'faixa1-valor'],
  ['faixa2Min', 'FAIXA2_MIN', 'faixa2-min'],
  ['faixa2Valor', 'FAIXA2_VALOR', 'faixa2-valor'],
  ['gasAcima', 'GAS_ACIMA', 'gas-acima'],
  ['gasValor', 'GAS_VALOR', 'gas-valor'],
  ['constMin', 'CONST_MIN', 'const-min'],
  ['constMax', 'CONST_MAX', 'const-max'],
  ['constValor', 'CONST_VALOR', 'const-valor'],
];
const programa = reactive({ ...VAZIO });
const num = v => (v === '' || v === null || v === undefined ? null : Number(v));

const carregarProgramas = async () => {
  if (!isAdmin.value) return;
  try {
    const { data } = await RamonExtratoAPI.programas();
    programas.value = data;
  } catch {
    programas.value = [];
  }
};

const editarPrograma = item => {
  const { faixas = [], gas, constancia } = item.regras;
  Object.assign(programa, {
    ...VAZIO,
    id: item.id,
    inicio: item.inicio,
    fim: item.fim,
    faixa1Min: faixas[0]?.min ?? '',
    faixa1Valor: faixas[0]?.valor ?? '',
    faixa2Min: faixas[1]?.min ?? '',
    faixa2Valor: faixas[1]?.valor ?? '',
    gasAcima: gas?.acima_de ?? '',
    gasValor: gas?.valor ?? '',
    constMin: constancia?.min_mes ?? '',
    constMax: constancia ? constancia.max_problemas * 100 : '',
    constValor: constancia?.valor ?? '',
  });
};

const regrasDoForm = () => {
  const faixas = [
    [programa.faixa1Min, programa.faixa1Valor],
    [programa.faixa2Min, programa.faixa2Valor],
  ]
    .filter(([min, valor]) => num(min) !== null && num(valor) !== null)
    .map(([min, valor]) => ({ min: num(min), valor: num(valor) }));
  const regras = { faixas };
  if (num(programa.gasAcima) !== null && num(programa.gasValor) !== null) {
    regras.gas = {
      acima_de: num(programa.gasAcima),
      valor: num(programa.gasValor),
    };
  }
  if (num(programa.constMin) !== null && num(programa.constValor) !== null) {
    regras.constancia = {
      min_mes: num(programa.constMin),
      max_problemas: (num(programa.constMax) || 0) / 100,
      valor: num(programa.constValor),
    };
  }
  return regras;
};

const salvarPrograma = async () => {
  try {
    await RamonExtratoAPI.salvarPrograma({
      ...(programa.id ? { id: programa.id } : {}),
      inicio: programa.inicio,
      fim: programa.fim,
      regras: regrasDoForm(),
    });
    useAlert(t('RAMON.EXTRATO.PROGRAMA.SALVO'));
    Object.assign(programa, VAZIO);
    await Promise.all([carregarProgramas(), carregar()]);
  } catch {
    useAlert(t('RAMON.EXTRATO.PROGRAMA.ERRO'));
  }
};

const alternarConfiguracao = async () => {
  configurando.value = !configurando.value;
  if (!configurando.value || podeEditar.value) return;
  // Mês fechado: os cartões não mudam, e o Programa abre no fim da página.
  await nextTick();
  secaoPrograma.value?.scrollIntoView({ block: 'nearest' });
};

watch(mes, carregar);
onMounted(() => {
  carregar();
  carregarProgramas();
});
</script>

<template>
  <PaginaIntranet
    :titulo="t('RAMON.EXTRATO.TITLE')"
    :subtitulo="t('RAMON.EXTRATO.SUBTITLE')"
  >
    <template v-if="isAdmin" #menu>
      <button
        type="button"
        role="menuitem"
        data-testid="extrato-configurar"
        :class="ITEM_MENU"
        @click="alternarConfiguracao"
      >
        {{
          t(
            configurando
              ? 'RAMON.EXTRATO.FECHAR_CONFIGURACAO'
              : 'RAMON.EXTRATO.CONFIGURAR_METAS'
          )
        }}
      </button>
    </template>
    <div class="flex flex-wrap items-end gap-3">
      <label :class="ROTULO">
        {{ t('RAMON.EXTRATO.MES') }}
        <input
          v-model="mes"
          type="month"
          data-testid="extrato-mes"
          :class="CAMPO"
          class="w-44"
        />
      </label>
      <Button
        v-if="listaNaTela"
        data-testid="extrato-csv"
        sm
        faded
        slate
        icon="i-lucide-download"
        :label="t('RAMON.EXTRATO.EXPORTAR')"
        @click="exportarCsv"
      />
      <span
        v-if="fechadoEm"
        data-testid="extrato-fechado"
        class="mb-1.5"
        :class="[CHIP, TOM.slate]"
      >
        <span class="i-lucide-lock size-3" />
        {{ t('RAMON.EXTRATO.FECHADO', { data: diaCurto(diaSp(fechadoEm)) }) }}
      </span>
    </div>

    <AvisoFalha
      v-if="error"
      :frase="t('RAMON.EXTRATO.LOAD_ERROR')"
      @tentar="carregar"
    />
    <!-- Carregando: esqueleto com a forma dos cartões por pessoa (7.2) -->
    <div
      v-if="loading && !pessoas.length"
      aria-busy="true"
      class="grid gap-4 xl:grid-cols-2"
    >
      <div v-for="n in 2" :key="n" :class="CARTAO" class="flex flex-col gap-3">
        <span :class="ESQUELETO" class="h-5 w-40" />
        <span :class="ESQUELETO" class="h-3 w-24" />
        <span :class="ESQUELETO" class="h-8 w-32" />
        <span :class="ESQUELETO" class="h-4 w-full" />
      </div>
    </div>
    <!-- vazio só sem erro: com erro, o aviso de cima basta -->
    <div
      v-else-if="!error && !pessoas.length"
      data-testid="extrato-vazio"
      :class="CARTAO"
    >
      <EstadoVazio
        icone="i-lucide-receipt-text"
        :titulo="t('RAMON.EXTRATO.VAZIO_TITULO')"
        :texto="
          t(
            isAdmin ? 'RAMON.EXTRATO.VAZIO_GESTOR' : 'RAMON.EXTRATO.VAZIO_TEXTO'
          )
        "
        largo
      >
        <BotaoAbrirConfiguracoes v-if="isAdmin" />
      </EstadoVazio>
    </div>
    <div
      v-else-if="listaNaTela"
      data-testid="extrato-lista"
      :aria-busy="String(loading)"
      class="grid gap-4 transition-opacity xl:grid-cols-2"
      :class="loading && RECARREGANDO"
    >
      <section
        v-for="p in pessoas"
        :key="`${p.user.id}-${p.papel}`"
        data-testid="extrato-pessoa"
        :class="CARTAO"
        class="flex flex-col gap-3"
      >
        <header class="flex flex-wrap items-center justify-between gap-2">
          <h3
            class="m-0 flex items-center gap-2 text-base font-semibold text-n-slate-12"
          >
            {{ p.user.name }}
            <span :class="[CHIP, TOM.slate]">
              {{ t(`RAMON.EXTRATO.PAPEL.${p.papel}`) }}
            </span>
          </h3>
        </header>

        <div>
          <p
            data-testid="extrato-total-rotulo"
            class="m-0 text-xs text-n-slate-11"
          >
            {{ t('RAMON.EXTRATO.TOTAL_MES', { mes: mesNome }) }}
          </p>
          <p
            data-testid="extrato-total"
            class="m-0 font-mono tabular-nums text-n-slate-12"
            :class="TEXTO_DESTAQUE"
          >
            {{ brl(p.total) }}
          </p>
        </div>

        <div data-testid="extrato-progresso" class="flex flex-col gap-1.5">
          <p
            class="m-0 flex flex-wrap items-baseline justify-between gap-2 text-xs text-n-slate-11"
          >
            <span>
              {{
                p.meta
                  ? t('RAMON.EXTRATO.DE_META', {
                      n: p.contagem,
                      meta: p.meta,
                      oque: t(`RAMON.EXTRATO.CONTAGEM.${p.papel}`),
                    })
                  : t('RAMON.EXTRATO.CONTAGEM_N', {
                      n: p.contagem,
                      oque: t(`RAMON.EXTRATO.CONTAGEM.${p.papel}`),
                    })
              }}
            </span>
            <span v-if="p.faltam_meta > 0" data-testid="extrato-faltam">
              {{ t('RAMON.EXTRATO.FALTAM_META', { count: p.faltam_meta }) }}
            </span>
            <span
              v-else-if="p.faltam_meta === 0"
              data-testid="extrato-faltam"
              class="text-n-teal-11"
            >
              {{ t('RAMON.EXTRATO.META_BATIDA') }}
            </span>
          </p>
          <span
            v-if="p.meta"
            class="block h-1.5 overflow-hidden rounded-full bg-n-alpha-2"
          >
            <span
              data-testid="extrato-barra"
              class="block h-full rounded-full bg-n-blue-9"
              :style="{ width: `${pctMeta(p)}%` }"
            />
          </span>
        </div>

        <div class="flex flex-wrap items-end gap-3 text-sm">
          <template v-if="podeEditar && configurando">
            <label :class="ROTULO">
              {{ t('RAMON.EXTRATO.PAPEL_ROTULO') }}
              <select
                v-model="edicao[p.user.id].papel"
                data-testid="extrato-papel"
                :class="CAMPO"
                class="w-32"
              >
                <option v-for="papel in PAPEIS" :key="papel" :value="papel">
                  {{ t(`RAMON.EXTRATO.PAPEL.${papel}`) }}
                </option>
              </select>
            </label>
            <template v-if="edicao[p.user.id].papel !== 'hibrido'">
              <label :class="ROTULO">
                {{ t('RAMON.EXTRATO.META') }}
                <input
                  v-model="edicao[p.user.id].meta"
                  type="number"
                  min="0"
                  data-testid="extrato-meta"
                  :class="CAMPO"
                  class="w-24 font-mono tabular-nums"
                />
              </label>
              <label :class="ROTULO" :title="t('RAMON.EXTRATO.FATOR_AJUDA')">
                {{ t('RAMON.EXTRATO.FATOR') }}
                <input
                  v-model="edicao[p.user.id].fator"
                  type="number"
                  min="0.1"
                  max="2"
                  step="0.1"
                  data-testid="extrato-fator"
                  :class="CAMPO"
                  class="w-28 font-mono tabular-nums"
                />
              </label>
            </template>
            <Button
              data-testid="extrato-salvar-meta"
              sm
              :label="t('RAMON.EXTRATO.SALVAR')"
              @click="salvarMeta(p)"
            />
          </template>
          <span
            v-else-if="p.papel !== 'hibrido'"
            data-testid="extrato-meta-leitura"
            class="text-n-slate-11"
          >
            {{ t('RAMON.EXTRATO.META') }}:
            <span class="font-mono tabular-nums text-n-slate-12">
              {{ p.meta }}
            </span>
            <template v-if="p.fator && p.fator !== 1">
              · {{ t('RAMON.EXTRATO.FATOR') }}
              <span class="font-mono tabular-nums">{{ p.fator }}</span>
            </template>
          </span>
        </div>

        <!-- A cenoura: quanto falta, a conta do fator, reuniões da IA, constância -->
        <ul class="m-0 flex flex-col gap-1 p-0 text-xs text-n-slate-11">
          <li v-if="p.fator_base?.tipo" data-testid="extrato-fator-base">
            {{
              t(`RAMON.EXTRATO.FATOR_BASE.${p.fator_base.tipo}`, {
                num: p.fator_base.numerador,
                den: p.fator_base.denominador,
                taxa: Math.round((p.fator_base.taxa || 0) * 100),
                fator: p.fator_base.calculado ?? p.fator,
              })
            }}
          </li>
          <li
            v-if="p.fator_base?.realizadas_ia || p.fator_base?.faltas_ia"
            data-testid="extrato-fator-ia"
          >
            {{
              t('RAMON.EXTRATO.FATOR_BASE.da_ia', {
                realizadas: p.fator_base.realizadas_ia || 0,
                faltas: p.fator_base.faltas_ia || 0,
              })
            }}
          </li>
          <li
            v-else-if="p.fator_base?.primeiro"
            data-testid="extrato-fator-base"
          >
            {{ t('RAMON.EXTRATO.FATOR_BASE.primeiro') }}
          </li>
          <li v-if="p.fator_base?.manual" data-testid="extrato-fator-manual">
            {{
              t('RAMON.EXTRATO.FATOR_BASE.manual', {
                fator: p.fator,
                calculado: p.fator_base.calculado,
              })
            }}
          </li>
          <li
            v-if="p.sem_valor"
            data-testid="extrato-sem-valor"
            class="text-n-amber-11"
          >
            {{ t('RAMON.EXTRATO.SEM_VALOR', { count: p.sem_valor }) }}
          </li>
          <li v-if="p.reunioes_ia" data-testid="extrato-reunioes-ia">
            {{ t('RAMON.EXTRATO.REUNIOES_IA', { count: p.reunioes_ia }) }}
          </li>
          <li v-if="p.proxima_faixa" data-testid="extrato-proxima-faixa">
            {{
              t(
                p.proxima_faixa.gas
                  ? 'RAMON.EXTRATO.PROXIMO_GAS'
                  : 'RAMON.EXTRATO.PROXIMA_FAIXA',
                {
                  faltam: p.proxima_faixa.faltam,
                  valor: brl(p.proxima_faixa.valor),
                }
              )
            }}
          </li>
          <li v-if="p.constancia" class="flex flex-wrap items-center gap-2">
            {{ t('RAMON.EXTRATO.CONSTANCIA', { min: p.constancia.min_mes }) }}
            <span
              v-for="m in p.constancia.meses"
              :key="m.mes"
              data-testid="extrato-constancia-mes"
              :class="[CHIP, m.ok ? TOM.teal : TOM.amber]"
            >
              <span
                :class="m.ok ? 'i-lucide-check' : 'i-lucide-triangle-alert'"
                class="size-3"
                aria-hidden="true"
              />
              {{ m.mes }} · {{ m.contagem }}
            </span>
            <span
              v-if="
                p.constancia.taxa !== null && p.constancia.taxa !== undefined
              "
              data-testid="extrato-constancia-taxa"
              :class="[
                CHIP,
                p.constancia.taxa <= p.constancia.max_problemas
                  ? TOM.teal
                  : TOM.amber,
              ]"
            >
              {{
                t('RAMON.EXTRATO.CONSTANCIA_TAXA', {
                  taxa: Math.round(p.constancia.taxa * 100),
                  max: Math.round(p.constancia.max_problemas * 100),
                })
              }}
            </span>
          </li>
        </ul>

        <table v-if="p.unidades.length" class="w-full text-sm">
          <thead>
            <tr class="text-left">
              <th class="py-1.5 pe-3" :class="TITULO">
                {{ t('RAMON.EXTRATO.COL.DATA') }}
              </th>
              <th class="py-1.5 pe-3" :class="TITULO">
                {{ t('RAMON.EXTRATO.COL.LEAD') }}
              </th>
              <th class="py-1.5 pe-3" :class="TITULO">
                {{ t('RAMON.EXTRATO.COL.EVENTO') }}
              </th>
              <th class="py-1.5 text-right" :class="TITULO">
                {{ t('RAMON.EXTRATO.COL.VALOR') }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="u in p.unidades"
              :key="`${u.evento}-${u.lead_id}`"
              data-testid="extrato-unidade"
              class="border-t border-n-weak"
            >
              <td class="py-1.5 pe-3 font-mono tabular-nums text-n-slate-11">
                {{ dataBr(u.data) }}
              </td>
              <td class="max-w-48 truncate py-1.5 pe-3 text-n-slate-12">
                {{ u.lead_nome }}
              </td>
              <td class="py-1.5 pe-3 text-n-slate-11">
                {{ t(`RAMON.EXTRATO.EVENTO.${u.evento}`) }}
              </td>
              <td
                class="whitespace-nowrap py-1.5 text-right font-mono tabular-nums"
                :class="u.valor < 0 ? 'text-n-ruby-11' : 'text-n-slate-12'"
              >
                {{ brl(u.valor) }}
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="m-0 text-sm text-n-slate-10">
          {{ t('RAMON.EXTRATO.SEM_UNIDADES') }}
        </p>

        <!-- A conta que a pessoa confere, na ordem de leitura -->
        <table data-testid="extrato-conta" class="w-full text-[13px]">
          <tbody>
            <tr
              v-for="(linha, i) in conta(p)"
              :key="`${linha.chave}-${i}`"
              data-testid="extrato-conta-linha"
              :data-chave="linha.chave"
              :class="
                linha.chave === 'total'
                  ? 'border-t border-n-strong font-semibold text-n-slate-12'
                  : 'border-t border-dashed border-n-weak text-n-slate-11'
              "
            >
              <td class="w-6 py-1.5 font-mono text-n-slate-10">
                {{ linha.op }}
              </td>
              <td class="py-1.5">{{ linha.rotulo }}</td>
              <td
                class="whitespace-nowrap py-1.5 text-right font-mono tabular-nums text-n-slate-12"
              >
                {{ linha.valor }}
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>

    <section
      v-if="isAdmin && configurando"
      ref="secaoPrograma"
      data-testid="extrato-programa"
      :class="CARTAO"
      class="flex flex-col gap-4"
    >
      <h3 class="m-0 text-base font-semibold text-n-slate-12">
        {{ t('RAMON.EXTRATO.PROGRAMA.TITULO') }}
      </h3>
      <p class="m-0 text-xs text-n-slate-10">
        {{ t('RAMON.EXTRATO.PROGRAMA.AJUDA') }}
      </p>
      <ul v-if="programas.length" class="m-0 flex flex-col gap-1 p-0">
        <li
          v-for="item in programas"
          :key="item.id"
          class="flex items-center gap-2 text-sm text-n-slate-12"
        >
          <span class="font-mono tabular-nums">
            {{
              t('RAMON.EXTRATO.PROGRAMA.VIGENCIA', {
                inicio: dataBr(`${item.inicio}T12:00:00`),
                fim: dataBr(`${item.fim}T12:00:00`),
              })
            }}
          </span>
          <Button
            link
            xs
            :label="t('RAMON.EXTRATO.PROGRAMA.EDITAR')"
            @click="editarPrograma(item)"
          />
        </li>
      </ul>
      <div class="flex flex-wrap items-end gap-4 text-sm">
        <label :class="ROTULO">
          {{ t('RAMON.EXTRATO.PROGRAMA.INICIO') }}
          <input
            v-model="programa.inicio"
            type="date"
            data-testid="programa-inicio"
            :class="CAMPO"
          />
        </label>
        <label :class="ROTULO">
          {{ t('RAMON.EXTRATO.PROGRAMA.FIM') }}
          <input
            v-model="programa.fim"
            type="date"
            data-testid="programa-fim"
            :class="CAMPO"
          />
        </label>
      </div>
      <div class="grid gap-4 text-sm sm:grid-cols-3">
        <label
          v-for="[campo, rotulo, testid] in CAMPOS_PROGRAMA"
          :key="campo"
          :class="ROTULO"
        >
          {{ t(`RAMON.EXTRATO.PROGRAMA.${rotulo}`) }}
          <input
            v-model="programa[campo]"
            type="number"
            min="0"
            :data-testid="`programa-${testid}`"
            :class="CAMPO"
            class="font-mono tabular-nums"
          />
        </label>
      </div>
      <div>
        <Button
          data-testid="programa-salvar"
          sm
          :disabled="!programa.inicio || !programa.fim"
          :label="t('RAMON.EXTRATO.PROGRAMA.SALVAR')"
          @click="salvarPrograma"
        />
      </div>
    </section>
  </PaginaIntranet>
</template>
