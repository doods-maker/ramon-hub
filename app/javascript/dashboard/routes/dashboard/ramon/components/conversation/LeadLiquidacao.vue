<script setup>
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import LeadsAPI from 'dashboard/api/leads';
import {
  parseBrlInput,
  valorInvalido,
  valorTexto,
} from '../../helpers/currency';
import Button from 'dashboard/components-next/button/Button.vue';
import Checkbox from 'dashboard/components-next/checkbox/Checkbox.vue';
import {
  AVISO,
  CAMPO,
  CARTAO,
  ROTULO,
  SELECT,
  TITULO,
  TOM,
} from '../../helpers/ui';

const props = defineProps({
  lead: { type: Object, required: true },
});
defineOptions({ name: 'LeadLiquidacao' });

const { t } = useI18n();

// Honorário contratual nasce com o % da tese do lead (padrão 30%), editável.
const pctDaTese = props.lead?.thesis_honorario_percentual;

const form = ref({
  rmi: '',
  dib: '',
  data_citacao: '',
  data_ajuizamento: '',
  data_sentenca_ou_acordao: '',
  data_fim: '',
  data_calculo: '',
  no_piso: false,
  regime_pos_ec136: 'art406',
  honorarios_sucumbenciais_pct: '',
  honorarios_contratuais_pct:
    pctDaTese == null ? '' : String(Number(pctDaTese)),
});
const abatimentos = ref([]);
const cabecalho = ref({
  segurado_nome: '',
  numero_processo: '',
  numero_beneficio: '',
});

const isLoading = ref(false);
const pdfLoading = ref(false);
const resultado = ref(null);
const motorDown = ref(false);
const errorMessage = ref('');

const brl = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});
const money = value => brl.format(Number(value || 0));

// percentual: "20" ou "20,5"
const normDecimal = v => String(v).replace(',', '.');

// Valor inválido trava o cálculo e aparece no campo, nunca some do envio.
const canCalcular = computed(
  () =>
    parseBrlInput(form.value.rmi) > 0 &&
    !abatimentos.value.some(a => valorInvalido(a.valor)) &&
    Boolean(form.value.dib)
);

// Pré-preenche a RMI a partir de um cartão do painel (Task 5).
const preencher = rmi => {
  // 2 casas pt-BR: "812.345" cru seria lido como milhar (812345).
  form.value.rmi = Number(rmi).toFixed(2).replace('.', ',');
};
defineExpose({ preencher });

const addAbatimento = () =>
  abatimentos.value.push({ ano: '', mes: '', valor: '' });
const removeAbatimento = index => abatimentos.value.splice(index, 1);

const DATAS = [
  'data_citacao',
  'data_ajuizamento',
  'data_sentenca_ou_acordao',
  'data_fim',
  'data_calculo',
];

// dinheiro/percentual como string no JSON (input number vira float)
const payload = () => {
  const f = form.value;
  const p = {
    rmi: valorTexto(f.rmi),
    dib: f.dib,
    no_piso: f.no_piso,
    regime_pos_ec136: f.regime_pos_ec136,
    abatimentos: abatimentos.value
      .filter(a => a.ano && a.mes && a.valor)
      .map(a => ({
        ano: Number(a.ano),
        mes: Number(a.mes),
        valor: valorTexto(a.valor),
      })),
  };
  DATAS.forEach(k => {
    if (f[k]) p[k] = f[k];
  });
  ['honorarios_sucumbenciais_pct', 'honorarios_contratuais_pct'].forEach(k => {
    if (f[k]) p[k] = normDecimal(f[k]);
  });
  return p;
};

// jsdom (specs) não implementa Blob.text() — FileReader funciona nos dois.
const blobToText = blob =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });

// liquidacaoPdf usa responseType: 'blob', então em erro o axios entrega
// error.response.data como Blob (não JSON) — precisa ler o texto antes.
const handleError = async error => {
  if (error?.response?.status === 503) {
    motorDown.value = true;
    return;
  }
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await blobToText(data));
      errorMessage.value = parsed.error || t('RAMON.SIMULADOR.GENERIC_ERROR');
    } catch {
      errorMessage.value = t('RAMON.SIMULADOR.GENERIC_ERROR');
    }
    return;
  }
  errorMessage.value = data?.error || t('RAMON.SIMULADOR.GENERIC_ERROR');
};

const calcular = async () => {
  isLoading.value = true;
  motorDown.value = false;
  errorMessage.value = '';
  resultado.value = null;
  try {
    const { data } = await LeadsAPI.liquidacao(props.lead.id, payload());
    resultado.value = data;
  } catch (error) {
    await handleError(error);
  } finally {
    isLoading.value = false;
  }
};

const baixarPdf = async () => {
  pdfLoading.value = true;
  motorDown.value = false;
  errorMessage.value = '';
  try {
    const { data } = await LeadsAPI.liquidacaoPdf(props.lead.id, {
      ...payload(),
      ...cabecalho.value,
    });
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `liquidacao-lead-${props.lead.id}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    await handleError(error);
  } finally {
    pdfLoading.value = false;
  }
};
</script>

<template>
  <div class="flex flex-col gap-2" data-testid="liq-form">
    <span :class="TITULO">
      {{ $t('RAMON.LIQUIDACAO.TITULO') }}
    </span>
    <div class="grid grid-cols-2 gap-2">
      <label :class="ROTULO">
        {{ $t('RAMON.LIQUIDACAO.RMI') }}
        <input
          v-model="form.rmi"
          type="text"
          inputmode="decimal"
          data-testid="liq-rmi"
          class="font-mono"
          :class="[CAMPO, { '!outline-n-ruby-8': valorInvalido(form.rmi) }]"
        />
        <span
          v-if="valorInvalido(form.rmi)"
          data-testid="liq-rmi-erro"
          class="text-xs text-n-ruby-11"
        >
          {{ $t('RAMON.FUNIL.WON.INVALID') }}
        </span>
      </label>
      <label :class="ROTULO">
        {{ $t('RAMON.LIQUIDACAO.DIB') }}
        <input
          v-model="form.dib"
          type="date"
          data-testid="liq-dib"
          class="font-mono"
          :class="[CAMPO]"
        />
      </label>
      <label :class="ROTULO">
        {{ $t('RAMON.LIQUIDACAO.CITACAO') }}
        <input
          v-model="form.data_citacao"
          type="date"
          data-testid="liq-citacao"
          class="font-mono"
          :class="[CAMPO]"
        />
      </label>
    </div>

    <details data-testid="liq-opcionais">
      <summary
        class="text-xs cursor-pointer text-n-slate-11 hover:text-n-slate-12"
      >
        {{ $t('RAMON.LIQUIDACAO.OPCIONAIS') }}
      </summary>
      <div class="grid grid-cols-2 gap-2 pt-2">
        <label :class="ROTULO">
          {{ $t('RAMON.LIQUIDACAO.AJUIZAMENTO') }}
          <input
            v-model="form.data_ajuizamento"
            type="date"
            data-testid="liq-ajuizamento"
            class="font-mono"
            :class="[CAMPO]"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.LIQUIDACAO.SENTENCA') }}
          <input
            v-model="form.data_sentenca_ou_acordao"
            type="date"
            data-testid="liq-sentenca"
            class="font-mono"
            :class="[CAMPO]"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.LIQUIDACAO.FIM') }}
          <input
            v-model="form.data_fim"
            type="date"
            data-testid="liq-fim"
            class="font-mono"
            :class="[CAMPO]"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.LIQUIDACAO.CALCULO_EM') }}
          <input
            v-model="form.data_calculo"
            type="date"
            data-testid="liq-calculo-em"
            class="font-mono"
            :class="[CAMPO]"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.LIQUIDACAO.HON_SUC') }}
          <input
            v-model="form.honorarios_sucumbenciais_pct"
            type="text"
            inputmode="decimal"
            data-testid="liq-hon-suc"
            class="font-mono"
            :class="[CAMPO]"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.LIQUIDACAO.HON_CONTR') }}
          <input
            v-model="form.honorarios_contratuais_pct"
            type="text"
            inputmode="decimal"
            data-testid="liq-hon-contr"
            class="font-mono"
            :class="[CAMPO]"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.LIQUIDACAO.REGIME') }}
          <select
            v-model="form.regime_pos_ec136"
            data-testid="liq-regime"
            :class="SELECT"
          >
            <option value="art406">
              {{ $t('RAMON.LIQUIDACAO.REGIME_ART406') }}
            </option>
            <option value="selic">
              {{ $t('RAMON.LIQUIDACAO.REGIME_SELIC') }}
            </option>
          </select>
        </label>
      </div>
      <label class="flex items-center gap-2 pt-2 text-xs text-n-slate-11">
        <Checkbox v-model="form.no_piso" data-testid="liq-no-piso" />
        {{ $t('RAMON.LIQUIDACAO.NO_PISO') }}
      </label>

      <div class="flex flex-col gap-1 pt-2">
        <span class="text-xs text-n-slate-10">
          {{ $t('RAMON.LIQUIDACAO.ABATIMENTOS') }}
        </span>
        <div
          v-for="(a, i) in abatimentos"
          :key="i"
          class="flex items-end gap-2"
          :data-testid="`liq-abatimento-${i}`"
        >
          <label :class="ROTULO">
            {{ $t('RAMON.LIQUIDACAO.ABATIMENTO_ANO') }}
            <input
              v-model="a.ano"
              type="number"
              :data-testid="`liq-abatimento-ano-${i}`"
              class="font-mono"
              :class="[CAMPO]"
            />
          </label>
          <label :class="ROTULO">
            {{ $t('RAMON.LIQUIDACAO.ABATIMENTO_MES') }}
            <input
              v-model="a.mes"
              type="number"
              min="1"
              max="12"
              :data-testid="`liq-abatimento-mes-${i}`"
              class="font-mono"
              :class="[CAMPO]"
            />
          </label>
          <label :class="ROTULO">
            {{ $t('RAMON.LIQUIDACAO.ABATIMENTO_VALOR') }}
            <input
              v-model="a.valor"
              type="text"
              inputmode="decimal"
              :data-testid="`liq-abatimento-valor-${i}`"
              class="font-mono"
              :class="[CAMPO, { '!outline-n-ruby-8': valorInvalido(a.valor) }]"
            />
            <span
              v-if="valorInvalido(a.valor)"
              :data-testid="`liq-abatimento-erro-${i}`"
              class="text-xs text-n-ruby-11"
            >
              {{ $t('RAMON.FUNIL.WON.INVALID') }}
            </span>
          </label>
          <Button
            link
            ruby
            xs
            :label="$t('RAMON.LIQUIDACAO.ABATIMENTO_REMOVER')"
            @click="removeAbatimento(i)"
          />
        </div>
        <Button
          data-testid="liq-abatimento-add"
          link
          slate
          xs
          class="self-start"
          :label="$t('RAMON.LIQUIDACAO.ABATIMENTO_ADD')"
          @click="addAbatimento"
        />
      </div>
    </details>

    <Button
      data-testid="liq-run"
      :disabled="!canCalcular || isLoading"
      sm
      class="self-start"
      :label="
        isLoading
          ? $t('RAMON.LIQUIDACAO.CALCULANDO')
          : $t('RAMON.LIQUIDACAO.CALCULAR')
      "
      @click="calcular"
    />

    <p
      v-if="motorDown"
      class="mb-0"
      :class="[AVISO, TOM.amber]"
      data-testid="liq-motor-down"
    >
      {{ $t('RAMON.SIMULADOR.MOTOR_DOWN') }}
    </p>
    <p
      v-else-if="errorMessage"
      class="mb-0"
      :class="[AVISO, TOM.ruby]"
      data-testid="liq-error"
    >
      {{ errorMessage }}
    </p>

    <div
      v-if="resultado"
      class="flex flex-col gap-1"
      :class="CARTAO"
      data-testid="liq-resultado"
    >
      <p
        class="mb-0 flex flex-wrap items-baseline gap-x-1 text-sm text-n-slate-12"
      >
        <span class="text-n-slate-10"
          >{{ $t('RAMON.LIQUIDACAO.TOTAL_PRINCIPAL') }}:</span
        >
        <span class="font-mono">{{
          money(resultado.total_principal_corrigido)
        }}</span>
      </p>
      <p
        class="mb-0 flex flex-wrap items-baseline gap-x-1 text-sm text-n-slate-12"
      >
        <span class="text-n-slate-10"
          >{{ $t('RAMON.LIQUIDACAO.TOTAL_JUROS') }}:</span
        >
        <span class="font-mono">{{ money(resultado.total_juros) }}</span>
      </p>
      <p
        v-if="Number(resultado.total_atualizacao_selic_ec136)"
        class="mb-0 flex flex-wrap items-baseline gap-x-1 text-sm text-n-slate-12"
      >
        <span class="text-n-slate-10"
          >{{ $t('RAMON.LIQUIDACAO.TOTAL_SELIC') }}:</span
        >
        <span class="font-mono">{{
          money(resultado.total_atualizacao_selic_ec136)
        }}</span>
      </p>
      <p
        class="mb-0 flex flex-wrap items-baseline gap-x-1 text-sm font-semibold text-n-slate-12"
      >
        <span class="font-normal text-n-slate-10"
          >{{ $t('RAMON.LIQUIDACAO.TOTAL_GERAL') }}:</span
        >
        <span class="font-mono">{{ money(resultado.total_geral) }}</span>
      </p>
      <p
        v-if="resultado.honorarios?.sucumbenciais"
        class="mb-0 flex flex-wrap items-baseline gap-x-1 text-sm text-n-slate-12"
      >
        <span class="text-n-slate-10"
          >{{ $t('RAMON.LIQUIDACAO.HONORARIOS_SUC') }}:</span
        >
        <span class="font-mono">{{
          money(resultado.honorarios.sucumbenciais.valor)
        }}</span>
      </p>
      <p
        v-if="resultado.honorarios?.contratuais"
        class="mb-0 flex flex-wrap items-baseline gap-x-1 text-sm text-n-slate-12"
      >
        <span class="text-n-slate-10"
          >{{ $t('RAMON.LIQUIDACAO.HONORARIOS_CONTR') }}:</span
        >
        <span class="font-mono">{{
          money(resultado.honorarios.contratuais.valor)
        }}</span>
      </p>
      <p
        v-if="resultado.honorarios?.contratuais"
        class="mb-0 flex flex-wrap items-baseline gap-x-1 text-sm text-n-slate-12"
      >
        <span class="text-n-slate-10"
          >{{ $t('RAMON.LIQUIDACAO.LIQUIDO_CLIENTE') }}:</span
        >
        <span class="font-mono">{{ money(resultado.liquido_cliente) }}</span>
      </p>
      <ul
        v-if="resultado.avisos && resultado.avisos.length"
        class="flex flex-col gap-1 pt-1 text-xs text-n-slate-10 list-disc ps-4"
      >
        <li v-for="(aviso, i) in resultado.avisos" :key="i">{{ aviso }}</li>
      </ul>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
        <label :class="ROTULO">
          {{ $t('RAMON.LIQUIDACAO.PDF_NOME') }}
          <input
            v-model="cabecalho.segurado_nome"
            type="text"
            data-testid="liq-pdf-nome"
            :class="CAMPO"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.LIQUIDACAO.PDF_PROCESSO') }}
          <input
            v-model="cabecalho.numero_processo"
            type="text"
            data-testid="liq-pdf-processo"
            :class="CAMPO"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.LIQUIDACAO.PDF_BENEFICIO') }}
          <input
            v-model="cabecalho.numero_beneficio"
            type="text"
            data-testid="liq-pdf-beneficio"
            :class="CAMPO"
          />
        </label>
      </div>
      <Button
        data-testid="liq-pdf-run"
        :disabled="pdfLoading || !canCalcular"
        sm
        faded
        slate
        class="self-start"
        :label="
          pdfLoading
            ? $t('RAMON.LIQUIDACAO.PDF_BAIXANDO')
            : $t('RAMON.LIQUIDACAO.PDF_BAIXAR')
        "
        @click="baixarPdf"
      />
    </div>
  </div>
</template>
