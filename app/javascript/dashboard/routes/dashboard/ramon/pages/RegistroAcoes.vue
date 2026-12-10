<script setup>
// Registro de ações (só administrador): quem fez o quê, quando, e o que era
// antes — a trilha somente-inclusão (audits), guardada por 5 anos (LGPD).
// Filtros vão pro backend; a frase em pt-BR sai de helpers/registroAcoes.
// ?tipo=ia (botão Histórico da tela Como a IA atende) já abre filtrado; linha da IA tem Desfazer por alvo.
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import { useAccount } from 'dashboard/composables/useAccount';
import RamonRegistroAcoesAPI from 'dashboard/api/ramonRegistroAcoes';
import RamonIaAtendimentoAPI from 'dashboard/api/ramonIaAtendimento';
import { mensagemErro } from '../helpers/erro';
import Button from 'dashboard/components-next/button/Button.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import EsqueletoLinhas from '../components/EsqueletoLinhas.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import ConfirmModal from '../components/ConfirmModal.vue';
import FiltrosAtivos from '../components/FiltrosAtivos.vue';
import {
  BOTAO_CABECALHO,
  CAMPO,
  CARTAO,
  CHIP,
  RECARREGANDO,
  ROTULO,
  SELECT,
  TEXTO_UI,
  TITULO,
  TOM,
} from '../helpers/ui';
import {
  TOM_DO_TIPO,
  fraseDoRegistro,
  linhaCsv,
  mudancasDaIa,
  modelosQueVoltam,
  mudancasDoRegistro,
  paraCsv,
  quandoSp,
  quemFez,
  rotaDoAlvo,
} from '../helpers/registroAcoes';

defineOptions({ name: 'RamonRegistroAcoes' });

const { t } = useI18n();
const { accountScopedRoute } = useAccount();
const route = useRoute();
const router = useRouter();

// Tipo desconhecido na URL o backend ignora (lista tudo); os tipos do filtro vêm do servidor.
const tipoInicial = route.query.tipo || '';
const filtros = ref({
  desde: '',
  ate: '',
  user_id: '',
  tipo: tipoInicial,
  q: '',
});
// A mesma tela vive em duas abas (Configurações → Registro e Inteligência →
// Mudanças da IA = ?tipo=ia): a query manda no filtro e o filtro volta para a
// query, senão a aba acesa e o que aparece se desencontram.
watch(
  () => route.query.tipo,
  v => {
    const tipo = v || '';
    if (filtros.value.tipo !== tipo) filtros.value.tipo = tipo;
  }
);
watch(
  () => filtros.value.tipo,
  tipo => {
    if ((route.query.tipo || '') === tipo) return;
    router.replace({ query: { ...route.query, tipo: tipo || undefined } });
  }
);
const pagina = ref(1);
const registros = ref([]);
const pessoas = ref([]);
const tipos = ref([]);

// Filtro ligado como etiqueta removível (7.4): "Quem fez: Ana ✕". Mudar o filtro já recarrega (watch).
const ROTULO_DO_FILTRO = {
  desde: 'RAMON.REGISTRO.DESDE',
  ate: 'RAMON.REGISTRO.ATE',
  user_id: 'RAMON.REGISTRO.QUEM',
  tipo: 'RAMON.REGISTRO.TIPO_FILTRO',
  q: 'RAMON.REGISTRO.BUSCA',
};
const valorDoFiltro = (chave, valor) => {
  if (chave === 'desde' || chave === 'ate')
    return valor.split('-').reverse().join('/');
  if (chave === 'user_id')
    return (
      pessoas.value.find(p => String(p.id) === String(valor))?.nome ?? valor
    );
  if (chave === 'tipo') return t(`RAMON.REGISTRO.TIPO.${valor}`);
  return valor;
};
const etiquetas = computed(() =>
  Object.entries(filtros.value)
    .filter(([, valor]) => valor !== '' && valor != null)
    .map(([chave, valor]) => ({
      chave,
      rotulo: t(ROTULO_DO_FILTRO[chave]),
      valor: valorDoFiltro(chave, valor),
    }))
);
const tirarFiltro = chave => {
  filtros.value[chave] = '';
};
const limparFiltros = () => {
  Object.keys(filtros.value).forEach(tirarFiltro);
};
const total = ref(0);
const porPagina = ref(50);
const loading = ref(true);
const error = ref(false);
const exportando = ref(false);

// Só os filtros preenchidos vão na query.
const params = extra =>
  Object.fromEntries(
    Object.entries({ ...filtros.value, ...extra }).filter(([, v]) => v !== '')
  );

// Falha ao recarregar com o mesmo filtro (outra página, Tentar de novo): o aviso vai em cima e as
// linhas ficam, esmaecidas. Falha com filtro novo: as linhas do filtro anterior saem (7.2).
const chaveDoFiltro = () => JSON.stringify(params());
const filtroCarregado = ref(null);
const listaNaTela = computed(
  () =>
    registros.value.length > 0 &&
    (!error.value || filtroCarregado.value === chaveDoFiltro())
);

const carregar = async () => {
  loading.value = true;
  error.value = false;
  try {
    const { data } = await RamonRegistroAcoesAPI.listar(
      params({ page: pagina.value })
    );
    filtroCarregado.value = chaveDoFiltro();
    registros.value = data.registros;
    pessoas.value = data.pessoas;
    tipos.value = data.tipos || [];
    total.value = data.total;
    porPagina.value = data.por_pagina;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
};

const irPara = n => {
  pagina.value = n;
  carregar();
};

// Busca digitada: espera parar de digitar antes de pedir de novo.
let espera;
watch(
  filtros,
  () => {
    clearTimeout(espera);
    espera = setTimeout(() => irPara(1), 300);
  },
  { deep: true }
);

// CSV do filtro atual inteiro (não só a página), com as mesmas frases da tela.
const exportarCsv = async () => {
  exportando.value = true;
  try {
    const { data } = await RamonRegistroAcoesAPI.listar(params({ todos: 1 }));
    const cabecalho = ['QUANDO', 'QUEM', 'TIPO', 'O_QUE', 'ALVO', 'MUDANCAS'];
    const csv = paraCsv([
      cabecalho.map(c => t(`RAMON.REGISTRO.CSV.${c}`)),
      ...data.registros.map(r => linhaCsv(r, t)),
    ]);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8' })
    );
    link.download = 'registro-de-acoes.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  } catch {
    useAlert(t('RAMON.REGISTRO.CSV_ERRO'));
  } finally {
    exportando.value = false;
  }
};

// Desfazer (linha da IA): regrava o valor de antes só naquele alvo — vira outra linha do registro.
const desfazendo = ref(false);
// Desfazer troca de modelo muda a IA de novo: confirma antes, dizendo o que volta.
const desfazendoModelo = ref(null); // registro esperando o confirmar
const desfazer = async (registro, alvo) => {
  if (alvo === 'modelos' && desfazendoModelo.value !== registro) {
    desfazendoModelo.value = registro;
    return;
  }
  desfazendoModelo.value = null;
  desfazendo.value = true;
  try {
    await RamonIaAtendimentoAPI.desfazer(registro.id, alvo);
    useAlert(t('RAMON.REGISTRO.IA.DESFEITO'));
    await carregar();
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.REGISTRO.IA.ERRO')));
  } finally {
    desfazendo.value = false;
  }
};

const rota = alvo => {
  const destino = rotaDoAlvo(alvo);
  return destino && accountScopedRoute(destino.name, destino.params);
};

const intervalo = () => ({
  de: (pagina.value - 1) * porPagina.value + 1,
  ate: (pagina.value - 1) * porPagina.value + registros.value.length,
  total: total.value,
});

onMounted(carregar);
</script>

<template>
  <PaginaIntranet
    :titulo="t('RAMON.REGISTRO.TITLE')"
    :subtitulo="t('RAMON.REGISTRO.SUBTITLE')"
  >
    <div class="flex flex-wrap items-end gap-3">
      <label :class="ROTULO">
        {{ t('RAMON.REGISTRO.DESDE') }}
        <input
          v-model="filtros.desde"
          type="date"
          data-testid="registro-desde"
          :class="CAMPO"
          class="w-40"
        />
      </label>
      <label :class="ROTULO">
        {{ t('RAMON.REGISTRO.ATE') }}
        <input
          v-model="filtros.ate"
          type="date"
          data-testid="registro-ate"
          :class="CAMPO"
          class="w-40"
        />
      </label>
      <label :class="ROTULO">
        {{ t('RAMON.REGISTRO.QUEM') }}
        <select
          v-model="filtros.user_id"
          data-testid="registro-pessoa"
          :class="SELECT"
          class="w-44"
        >
          <option value="">{{ t('RAMON.REGISTRO.TODOS') }}</option>
          <option v-for="p in pessoas" :key="p.id" :value="p.id">
            {{ p.nome }}
          </option>
        </select>
      </label>
      <label :class="ROTULO">
        {{ t('RAMON.REGISTRO.TIPO_FILTRO') }}
        <select
          v-model="filtros.tipo"
          data-testid="registro-tipo"
          :class="SELECT"
          class="w-44"
        >
          <option value="">{{ t('RAMON.REGISTRO.TODOS') }}</option>
          <option v-for="tipo in tipos" :key="tipo" :value="tipo">
            {{ t(`RAMON.REGISTRO.TIPO.${tipo}`) }}
          </option>
        </select>
      </label>
      <label :class="ROTULO" class="min-w-[12rem] flex-1">
        {{ t('RAMON.REGISTRO.BUSCA') }}
        <input
          v-model.trim="filtros.q"
          type="search"
          data-testid="registro-busca"
          :class="CAMPO"
          :placeholder="t('RAMON.REGISTRO.BUSCA_PLACEHOLDER')"
        />
      </label>
      <Button
        data-testid="registro-csv"
        sm
        faded
        slate
        icon="i-lucide-download"
        :is-loading="exportando"
        :disabled="!total"
        :label="t('RAMON.REGISTRO.EXPORTAR')"
        @click="exportarCsv"
      />
    </div>
    <FiltrosAtivos
      class="-mt-2"
      :itens="etiquetas"
      @tirar="tirarFiltro"
      @limpar="limparFiltros"
    />
    <p
      v-if="filtros.tipo === 'configuracao'"
      data-testid="registro-config-aviso"
      class="m-0 -mt-2 text-n-slate-11"
      :class="TEXTO_UI"
    >
      {{ t('RAMON.REGISTRO.CONFIG_NAO_REGISTRA') }}
    </p>

    <AvisoFalha
      v-if="error"
      :frase="t('RAMON.REGISTRO.LOAD_ERROR')"
      @tentar="carregar"
    />
    <!-- Carregando: esqueleto com a forma das linhas; recarregar mantém a lista esmaecida (7.2) -->
    <EsqueletoLinhas
      v-if="loading && !registros.length"
      :class="CARTAO"
      class="!p-2"
      :n="5"
    />
    <!-- vazio só sem erro: com erro, o aviso de cima basta -->
    <div
      v-else-if="!error && !registros.length"
      data-testid="registro-vazio"
      :class="CARTAO"
    >
      <EstadoVazio
        :icone="etiquetas.length ? 'i-lucide-search' : 'i-lucide-history'"
        :titulo="t('RAMON.REGISTRO.VAZIO')"
        :texto="
          t(
            etiquetas.length
              ? 'RAMON.REGISTRO.VAZIO_FILTRO_TEXTO'
              : 'RAMON.REGISTRO.VAZIO_TEXTO'
          )
        "
        largo
      >
        <button
          type="button"
          :class="BOTAO_CABECALHO"
          class="mt-3"
          @click="etiquetas.length ? limparFiltros() : carregar()"
        >
          <span
            class="size-4"
            :class="
              etiquetas.length ? 'i-lucide-filter-x' : 'i-lucide-refresh-cw'
            "
          />
          {{
            t(
              etiquetas.length
                ? 'RAMON.FILTROS_ATIVOS.LIMPAR'
                : 'RAMON.REGISTRO.ATUALIZAR'
            )
          }}
        </button>
      </EstadoVazio>
    </div>
    <section
      v-else-if="listaNaTela"
      :class="[CARTAO, loading && RECARREGANDO]"
      :aria-busy="loading"
      class="!p-0"
    >
      <div
        class="hidden grid-cols-[9.5rem_10rem_minmax(0,1fr)_minmax(0,17rem)_2rem] gap-4 border-b border-n-weak px-4 py-2.5 md:grid"
        :class="TITULO"
      >
        <span>{{ t('RAMON.REGISTRO.COL.QUANDO') }}</span>
        <span>{{ t('RAMON.REGISTRO.COL.QUEM') }}</span>
        <span>{{ t('RAMON.REGISTRO.COL.O_QUE') }}</span>
        <span>{{ t('RAMON.REGISTRO.COL.ANTES_DEPOIS') }}</span>
      </div>
      <ul class="m-0 list-none divide-y divide-n-weak p-0">
        <li
          v-for="r in registros"
          :key="r.id"
          data-testid="registro-linha"
          class="grid grid-cols-1 gap-x-4 gap-y-1 px-4 py-3 text-sm md:grid-cols-[9.5rem_10rem_minmax(0,1fr)_minmax(0,17rem)_2rem] md:items-start"
        >
          <time
            :datetime="r.quando"
            class="font-mono text-xs tabular-nums text-n-slate-11 md:pt-0.5"
          >
            {{ quandoSp(r.quando) }}
          </time>
          <span
            class="truncate"
            :class="r.quem ? 'text-n-slate-12' : 'italic text-n-slate-10'"
          >
            {{ quemFez(r, t) }}
          </span>
          <div class="flex min-w-0 flex-col gap-1">
            <span class="text-n-slate-12" data-testid="registro-frase">
              <span
                class="me-1.5 align-[1px]"
                :class="[CHIP, TOM[TOM_DO_TIPO[r.tipo]]]"
              >
                {{ t(`RAMON.REGISTRO.TIPO.${r.tipo}`) }}
              </span>
              {{ fraseDoRegistro(r, t) }}
            </span>
            <span v-if="r.alvo?.nome" class="truncate text-xs text-n-slate-10">
              {{ r.alvo.nome }}
            </span>
            <ul
              v-if="r.ia"
              class="m-0 flex list-none flex-col gap-1.5 p-0 text-xs"
            >
              <li
                v-for="grupo in mudancasDaIa(r, t)"
                :key="grupo.alvo"
                data-testid="registro-ia"
                class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
              >
                <span class="font-medium text-n-slate-12">
                  {{ `${grupo.nome}:` }}
                </span>
                <span class="min-w-0 flex-1 text-n-slate-11">
                  {{ grupo.frases.join(' · ') }}
                </span>
                <button
                  type="button"
                  data-testid="registro-desfazer"
                  class="font-medium text-n-blue-11 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                  :disabled="desfazendo"
                  @click="desfazer(r, grupo.alvo)"
                >
                  {{ t('RAMON.REGISTRO.IA.DESFAZER') }}
                </button>
              </li>
            </ul>
          </div>
          <ul class="m-0 flex list-none flex-col gap-0.5 p-0 text-xs">
            <li
              v-for="m in mudancasDoRegistro(r, t)"
              :key="m.campo"
              data-testid="registro-mudanca"
              class="min-w-0 break-words"
            >
              <span class="me-1.5 text-n-slate-10">{{ m.rotulo }}</span>
              <span
                class="text-n-slate-10 line-through decoration-n-slate-8"
                :class="m.mono && 'font-mono tabular-nums'"
              >
                {{ m.antes }}
              </span>
              <span
                class="i-lucide-arrow-right mx-1 size-3 align-[-2px] text-n-slate-9"
              />
              <span
                class="text-n-slate-12"
                :class="m.mono && 'font-mono tabular-nums'"
              >
                {{ m.depois }}
              </span>
            </li>
          </ul>
          <router-link
            v-if="rota(r.alvo)"
            :to="rota(r.alvo)"
            data-testid="registro-abrir"
            class="flex size-7 items-center justify-center rounded-lg text-n-slate-10 hover:bg-n-alpha-2 hover:text-n-slate-12"
            :title="t('RAMON.REGISTRO.ABRIR')"
            :aria-label="t('RAMON.REGISTRO.ABRIR')"
          >
            <span class="i-lucide-arrow-up-right size-4" />
          </router-link>
        </li>
      </ul>
      <footer
        class="flex items-center justify-between gap-3 border-t border-n-weak px-4 py-2.5"
      >
        <span
          data-testid="registro-paginacao"
          class="font-mono text-xs tabular-nums text-n-slate-10"
        >
          {{ t('RAMON.REGISTRO.PAGINACAO', intervalo()) }}
        </span>
        <div class="flex gap-2">
          <Button
            xs
            faded
            slate
            icon="i-lucide-chevron-left"
            data-testid="registro-anterior"
            :disabled="pagina === 1"
            :label="t('RAMON.REGISTRO.ANTERIOR')"
            @click="irPara(pagina - 1)"
          />
          <Button
            xs
            faded
            slate
            trailing-icon
            icon="i-lucide-chevron-right"
            data-testid="registro-proxima"
            :disabled="pagina * porPagina >= total"
            :label="t('RAMON.REGISTRO.PROXIMA')"
            @click="irPara(pagina + 1)"
          />
        </div>
      </footer>
    </section>
    <ConfirmModal
      v-if="desfazendoModelo"
      :title="t('RAMON.REGISTRO.IA.DESFAZER_MODELO_TITULO')"
      :message="
        t('RAMON.REGISTRO.IA.DESFAZER_MODELO_TEXTO', {
          modelos: modelosQueVoltam(desfazendoModelo, t),
        })
      "
      :confirm-label="t('RAMON.REGISTRO.IA.DESFAZER_MODELO_BOTAO')"
      confirm-color="blue"
      @confirm="desfazer(desfazendoModelo, 'modelos')"
      @cancel="desfazendoModelo = null"
    />
  </PaginaIntranet>
</template>
