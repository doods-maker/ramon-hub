<script setup>
// Resultados → SLA (GL-17, decisão 12 do Eduardo, 09/12/2026): o nosso SLA no lugar do nativo do plano pago.
// % no prazo do 1º contato e da próxima resposta (período + variação), os estourados do período (cada um abre a
// conversa) e os minutos de cada caixa de lead. Só o admin entra (rota e backend); os minutos gravam na caixa.
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { PERIODOS } from '../helpers/periodos';
import { useAlert } from 'dashboard/composables';
import { useStore } from 'dashboard/composables/store';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonSlaAPI from 'dashboard/api/ramonSla';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import Variacao from '../components/Variacao.vue';
import { useUltimoPedido } from '../composables/useUltimoPedido';
import {
  ANEL,
  CAMPO,
  CARTAO,
  CHIP_20,
  CHIP_NEUTRO,
  ERRO_CAMPO,
  ESQUELETO,
  FOCO_ANEL,
  LINK,
  RECARREGANDO,
  SEGMENTADO,
  SEGMENTADO_ATIVO,
  SEGMENTADO_BOTAO,
  TEXTO_DESTAQUE,
  TEXTO_ERRO,
  TITULO,
  TOM,
} from '../helpers/ui';

defineOptions({ name: 'RamonSla' });

const TIPOS = ['primeiro', 'proxima'];

const { t } = useI18n();
const store = useStore();
const pedido = useUltimoPedido();

const periodo = ref('mes');
const dados = ref(null);
const carregando = ref(true);
const erro = ref(false);
const filtro = ref(null);

// ----- minutos por caixa: texto no campo; vazio = padrão do SLA
const minutos = ref({});
const preencherMinutos = caixas => {
  minutos.value = Object.fromEntries(
    caixas.map(c => [
      c.id,
      { primeiro: c.primeiro ?? '', proxima: c.proxima ?? '' },
    ])
  );
};
const carregar = async () => {
  const vale = pedido.novo();
  carregando.value = true;
  erro.value = false;
  try {
    const { data } = await RamonSlaAPI.get({ periodo: periodo.value });
    if (!vale()) return;
    dados.value = data;
    preencherMinutos(data.caixas);
  } catch {
    if (vale()) erro.value = true;
  } finally {
    if (vale()) carregando.value = false;
  }
};

const estourados = computed(() =>
  (dados.value?.estourados ?? []).filter(
    e => !filtro.value || e.tipo === filtro.value
  )
);
const pct = valor => (valor == null ? t('RAMON.SLA.SEM_DADO') : `${valor}%`);
const filtrar = tipo => {
  filtro.value = filtro.value === tipo ? null : tipo;
};

const valor = texto => (String(texto).trim() === '' ? null : Number(texto));
// Inteiro de 1 ao teto (240, Ramon::Cadencia::SLA_TETO_MINUTOS, a mesma validação da caixa); vazio = padrão.
const teto = computed(() => dados.value?.padrao?.teto ?? 240);
const invalido = texto => {
  const n = valor(texto);
  return n !== null && !(Number.isInteger(n) && n > 0 && n <= teto.value);
};
const mudadas = computed(() =>
  (dados.value?.caixas ?? []).filter(c => {
    const m = minutos.value[c.id];
    return (
      m && (valor(m.primeiro) !== c.primeiro || valor(m.proxima) !== c.proxima)
    );
  })
);
const temInvalido = computed(() =>
  Object.values(minutos.value).some(
    m => invalido(m.primeiro) || invalido(m.proxima)
  )
);
// Uma gravação por caixa mudada; a que falhar volta ao valor salvo (recarrega) e é nomeada no aviso.
const salvando = ref(false);
const salvar = async () => {
  salvando.value = true;
  const caixas = mudadas.value;
  const resultados = await Promise.allSettled(
    caixas.map(c =>
      store.dispatch('inboxes/updateInbox', {
        id: c.id,
        formData: false,
        first_response_sla_minutes: valor(minutos.value[c.id].primeiro),
        next_response_sla_minutes: valor(minutos.value[c.id].proxima),
      })
    )
  );
  const falharam = caixas
    .filter((_, i) => resultados[i].status === 'rejected')
    .map(c => c.nome);
  useAlert(
    falharam.length
      ? t('RAMON.SLA.ERRO_SALVAR', { caixas: falharam.join(', ') })
      : t('RAMON.SLA.SALVO')
  );
  await carregar();
  salvando.value = false;
};

watch(periodo, carregar);
onMounted(carregar);
</script>

<template>
  <div class="h-full w-full overflow-y-auto bg-n-background p-4 sm:p-8">
    <div class="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <RamonPageHeader
        class="!mb-0"
        :title="t('RAMON.SLA.TITLE')"
        :subtitle="t('RAMON.SLA.SUBTITLE')"
        compact
      />

      <div :class="SEGMENTADO" class="self-start">
        <button
          v-for="p in PERIODOS"
          :key="p"
          type="button"
          class="px-2.5"
          :class="[
            SEGMENTADO_BOTAO,
            FOCO_ANEL,
            periodo === p && SEGMENTADO_ATIVO,
          ]"
          :aria-pressed="periodo === p ? 'true' : 'false'"
          @click="periodo = p"
        >
          {{ t(`RAMON.PERIODO.${p}`) }}
        </button>
      </div>

      <AvisoFalha
        v-if="erro"
        class="self-start"
        :frase="t('RAMON.SLA.ERRO')"
        @tentar="carregar"
      />

      <div
        v-if="!dados && carregando"
        aria-busy="true"
        data-testid="sla-carregando"
        class="flex flex-col gap-5"
      >
        <div class="grid gap-3 sm:grid-cols-2">
          <span v-for="n in 2" :key="n" class="h-28" :class="ESQUELETO" />
        </div>
        <span class="h-40" :class="ESQUELETO" />
        <span class="h-32" :class="ESQUELETO" />
      </div>

      <template v-if="dados">
        <div
          class="grid gap-3 sm:grid-cols-2"
          :class="carregando && RECARREGANDO"
        >
          <button
            v-for="tipo in TIPOS"
            :key="tipo"
            type="button"
            :data-testid="`sla-cartao-${tipo}`"
            :aria-pressed="filtro === tipo ? 'true' : 'false'"
            class="flex flex-col items-start text-left hover:border-n-strong"
            :class="[
              CARTAO,
              FOCO_ANEL,
              filtro === tipo && ['bg-n-alpha-2', ANEL],
            ]"
            @click="filtrar(tipo)"
          >
            <span class="text-xs text-n-slate-11">
              {{ t(`RAMON.SLA.CARTAO.${tipo}`) }}
            </span>
            <span
              class="mt-0.5 font-mono tabular-nums text-n-slate-12"
              :class="TEXTO_DESTAQUE"
            >
              {{ pct(dados[tipo].pct) }}
            </span>
            <Variacao
              :atual="dados[tipo].pct"
              :anterior="dados[tipo].anterior?.pct ?? null"
              unidade="%"
              :periodo="dados.anterior"
            />
            <span class="mt-1 font-mono text-xs tabular-nums text-n-slate-10">
              {{
                t('RAMON.SLA.DE', {
                  num: dados[tipo].no_prazo,
                  den: dados[tipo].total,
                })
              }}
            </span>
          </button>
        </div>

        <section class="flex flex-col gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="m-0" :class="TITULO">
              {{ t('RAMON.SLA.ESTOURADOS') }}
            </h2>
            <button
              v-if="filtro"
              type="button"
              data-testid="sla-filtro-limpar"
              :class="[CHIP_NEUTRO, FOCO_ANEL]"
              :aria-label="t('RAMON.SLA.LIMPAR_FILTRO')"
              :title="t('RAMON.SLA.LIMPAR_FILTRO')"
              @click="filtro = null"
            >
              {{ t(`RAMON.SLA.TIPO.${filtro}`) }}
              <span class="i-lucide-x size-3" />
            </button>
            <span
              v-if="dados.total_estourados > dados.estourados.length"
              data-testid="sla-mostrando"
              class="ms-auto font-mono text-xs tabular-nums text-n-slate-10"
            >
              {{
                t('RAMON.SLA.MOSTRANDO', {
                  n: dados.estourados.length,
                  total: dados.total_estourados,
                })
              }}
            </span>
          </div>
          <div :class="[CARTAO, carregando && RECARREGANDO]" class="!p-0">
            <EstadoVazio
              v-if="!estourados.length && filtro"
              data-testid="sla-vazio"
              icone="i-lucide-search"
              :titulo="
                t('RAMON.SLA.VAZIO_FILTRO', {
                  tipo: t(`RAMON.SLA.TIPO.${filtro}`),
                })
              "
              :texto="t('RAMON.SLA.VAZIO_FILTRO_TEXTO')"
            >
              <Button
                slate
                outline
                xs
                class="mt-3"
                :label="t('RAMON.SLA.LIMPAR_FILTRO')"
                @click="filtro = null"
              />
            </EstadoVazio>
            <EstadoVazio
              v-else-if="!estourados.length && !dados.caixas.length"
              data-testid="sla-vazio"
              icone="i-lucide-inbox"
              :titulo="t('RAMON.SLA.SEM_CAIXA')"
              :texto="t('RAMON.SLA.SEM_CAIXA_TEXTO')"
            >
              <router-link
                :to="{ name: 'settings_inbox_list' }"
                class="mt-3 text-[13px]"
                :class="LINK"
              >
                {{ t('RAMON.SLA.LIGAR_CRIAR_LEAD') }}
              </router-link>
            </EstadoVazio>
            <EstadoVazio
              v-else-if="!estourados.length"
              data-testid="sla-vazio"
              icone="i-lucide-circle-check"
              :titulo="t('RAMON.SLA.VAZIO')"
              :texto="t('RAMON.SLA.VAZIO_TEXTO')"
            >
              <Button
                v-if="periodo !== 'mes_passado'"
                slate
                outline
                xs
                class="mt-3"
                :label="t('RAMON.SLA.VER_MES_PASSADO')"
                @click="periodo = 'mes_passado'"
              />
            </EstadoVazio>
            <div v-else class="overflow-x-auto">
              <table class="w-full text-[13px]">
                <thead>
                  <tr>
                    <th
                      v-for="col in ['LEAD', 'TIPO', 'CAIXA', 'QUEM']"
                      :key="col"
                      class="px-3 py-2 text-left"
                      :class="TITULO"
                    >
                      {{ t(`RAMON.SLA.COLUNA.${col}`) }}
                    </th>
                    <th class="px-3 py-2 text-right" :class="TITULO">
                      {{ t('RAMON.SLA.COLUNA.PASSOU') }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(e, i) in estourados"
                    :key="`${e.tipo}-${e.conversa}-${i}`"
                    data-testid="sla-estourado"
                    class="border-t border-n-weak"
                  >
                    <td class="px-3 py-2">
                      <router-link
                        :to="{
                          name: 'inbox_conversation',
                          params: { conversation_id: e.conversa },
                        }"
                        :class="LINK"
                      >
                        {{ e.lead || t('RAMON.SLA.SEM_NOME') }}
                      </router-link>
                    </td>
                    <td class="px-3 py-2 text-n-slate-11">
                      {{ t(`RAMON.SLA.TIPO.${e.tipo}`) }}
                      <span
                        v-if="e.esperando"
                        class="ms-1"
                        :class="[CHIP_20, TOM.amber]"
                      >
                        {{ t('RAMON.SLA.ESPERANDO') }}
                      </span>
                    </td>
                    <td class="px-3 py-2 text-n-slate-11">{{ e.caixa }}</td>
                    <td
                      class="px-3 py-2"
                      :class="e.quem ? 'text-n-slate-12' : 'text-n-slate-10'"
                    >
                      {{ e.quem || t('RAMON.SLA.SEM_ATENDENTE') }}
                    </td>
                    <td
                      class="px-3 py-2 text-right font-mono tabular-nums text-n-slate-12"
                    >
                      {{ t('RAMON.SLA.MIN', { n: e.passou }) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section class="flex flex-col gap-2">
          <h2 class="m-0" :class="TITULO">{{ t('RAMON.SLA.MINUTOS') }}</h2>
          <div :class="CARTAO" class="flex flex-col gap-3">
            <p class="m-0 text-xs text-n-slate-10">
              {{
                t('RAMON.SLA.MINUTOS_AJUDA', {
                  primeiro: dados.padrao.primeiro,
                  proxima: dados.padrao.proxima,
                })
              }}
            </p>
            <EstadoVazio
              v-if="!dados.caixas.length"
              icone="i-lucide-inbox"
              :titulo="t('RAMON.SLA.SEM_CAIXA')"
              :texto="t('RAMON.SLA.SEM_CAIXA_TEXTO')"
            >
              <router-link
                :to="{ name: 'settings_inbox_list' }"
                class="mt-3 text-[13px]"
                :class="LINK"
              >
                {{ t('RAMON.SLA.LIGAR_CRIAR_LEAD') }}
              </router-link>
            </EstadoVazio>
            <table v-else class="w-full text-[13px]">
              <thead>
                <tr>
                  <th class="py-2 pe-3 text-left" :class="TITULO">
                    {{ t('RAMON.SLA.COLUNA.CAIXA') }}
                  </th>
                  <th
                    v-for="tipo in TIPOS"
                    :key="tipo"
                    class="px-3 py-2 text-right"
                    :class="TITULO"
                  >
                    {{ t(`RAMON.SLA.TIPO.${tipo}`) }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="c in dados.caixas"
                  :key="c.id"
                  class="border-t border-n-weak"
                >
                  <td class="py-2 pe-3 text-n-slate-12">{{ c.nome }}</td>
                  <td v-for="tipo in TIPOS" :key="tipo" class="px-3 py-2">
                    <input
                      v-if="minutos[c.id]"
                      v-model="minutos[c.id][tipo]"
                      :data-testid="`sla-minutos-${c.id}-${tipo}`"
                      type="number"
                      inputmode="numeric"
                      min="1"
                      :max="teto"
                      step="1"
                      :placeholder="String(dados.padrao[tipo])"
                      :aria-label="
                        t('RAMON.SLA.CAMPO', {
                          tipo: t(`RAMON.SLA.TIPO.${tipo}`),
                          caixa: c.nome,
                        })
                      "
                      class="ms-auto block !w-24 text-right font-mono tabular-nums"
                      :class="[
                        CAMPO,
                        invalido(minutos[c.id][tipo]) && ERRO_CAMPO,
                      ]"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-if="temInvalido" role="alert" :class="TEXTO_ERRO">
              {{ t('RAMON.SLA.MINUTOS_INVALIDOS', { teto }) }}
            </p>
            <div v-if="dados.caixas.length" class="flex justify-end">
              <Button
                data-testid="sla-salvar"
                blue
                :disabled="!mudadas.length || temInvalido || salvando"
                :is-loading="salvando"
                :label="t('RAMON.SLA.SALVAR')"
                @click="salvar"
              />
            </div>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>
