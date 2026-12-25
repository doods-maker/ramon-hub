<script setup>
// Dados da tese: nome, palavras-chave, honorário, contrato e quem valida o apto. Salva ao sair do campo.
import { ref, reactive, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import TagInput from 'dashboard/components-next/taginput/TagInput.vue';
import LeadsAPI from 'dashboard/api/leads';
import { textoParaLista } from '../../helpers/roteiro';
import {
  AVISO,
  CAMPO,
  CAMPO_GRANDE,
  CARTAO,
  ROTULO,
  SELECT,
  TEXTAREA,
  TOM,
} from '../../helpers/ui';

// Quem usa põe :key="tese.id": os campos nascem da tese e a resposta do salvar não os troca enquanto a pessoa digita.
const props = defineProps({ tese: { type: Object, required: true } });

const OPCOES_BOTOES = ['desligado', 'ligado', 'teste_ab'];

const store = useStore();
const getters = useStoreGetters();
const { t } = useI18n();
const agentes = computed(() => getters['agents/getAgents']?.value || []);

const detail = reactive({
  name: props.tese.name || '',
  description: props.tese.description || '',
  area: props.tese.area || '',
  honorarioPercentual: props.tese.honorario_percentual ?? '',
  honorarioNMensalidades: props.tese.honorario_n_mensalidades ?? '',
  honorarioMinimoQtd: props.tese.honorario_minimo_qtd ?? '',
  honorarioMinimoBase: props.tese.honorario_minimo_base ?? '',
  honorarioNaTabela: !!props.tese.honorario_na_tabela,
  palavrasChave: [...(props.tese.palavras_chave || [])],
  zapsignTemplateId: props.tese.zapsign_template_id || '',
  opcoesBotoes: props.tese.opcoes_botoes || 'desligado',
  passaDocumentos: !!props.tese.passa_documentos,
  validadorIds: [...(props.tese.validador_ids || [])],
  comissaoApto: props.tese.comissao_apto ?? '',
});

const saveDetail = () => {
  store
    .dispatch('theses/update', {
      id: props.tese.id,
      name: detail.name,
      description: detail.description,
      area: detail.area,
      honorario_percentual: detail.honorarioPercentual,
      honorario_n_mensalidades: detail.honorarioNMensalidades,
      honorario_minimo_qtd: detail.honorarioMinimoQtd,
      honorario_minimo_base: detail.honorarioMinimoBase || null,
      honorario_na_tabela: detail.honorarioNaTabela,
      palavras_chave: detail.palavrasChave,
      zapsign_template_id: detail.zapsignTemplateId || null,
      opcoes_botoes: detail.opcoesBotoes,
      passa_documentos: detail.passaDocumentos,
      validador_ids: detail.validadorIds,
      comissao_apto: detail.comissaoApto === '' ? null : detail.comissaoApto,
    })
    .catch(() => useAlert(t('RAMON.FUNIL.SAVE_ERROR')));
};

// O TagInput muda a lista no lugar e não emite update:modelValue (mesma referência) — grava pelos eventos add/remove.
// Etiqueta colada com vírgulas vira várias; repetida some.
const salvarPalavrasChave = lista => {
  detail.palavrasChave = [...new Set(textoParaLista(lista.join(',')))];
  saveDetail();
};

// Modelos do ZapSign (a mesma lista do painel do lead) — o modo "sozinha até o contrato" usa o da tese. Valor salvo que
// não vier na lista (ZapSign fora do ar, modelo apagado) aparece pelo id.
const modelosZapsign = ref([]);
const modelosErro = ref(false);
const carregarModelos = async () => {
  try {
    const { data } = await LeadsAPI.zapsignTemplates();
    modelosZapsign.value = data;
  } catch {
    modelosErro.value = true;
  }
};
const opcoesModelo = computed(() => {
  const atual = detail.zapsignTemplateId;
  const lista = modelosZapsign.value;
  return atual && !lista.some(tpl => tpl.token === atual)
    ? [...lista, { token: atual, name: atual }]
    : lista;
});

onMounted(() => {
  // advogados que validam o apto da tese
  if (!agentes.value.length) store.dispatch('agents/get');
  carregarModelos();
});
</script>

<template>
  <div class="flex flex-col gap-5">
    <div
      class="flex flex-col gap-3 !p-4"
      :class="CARTAO"
      data-testid="playbooks-detail"
    >
      <div class="flex flex-wrap items-end gap-3">
        <label class="min-w-0 flex-1 md:min-w-64" :class="ROTULO">
          {{ $t('RAMON.PLAYBOOKS.NAME') }}
          <input
            v-model="detail.name"
            data-testid="playbooks-name-input"
            class="!text-base font-medium"
            :class="CAMPO_GRANDE"
            :placeholder="$t('RAMON.PLAYBOOKS.NAME')"
            @blur="saveDetail"
          />
        </label>
      </div>
      <label :class="ROTULO">
        {{ $t('RAMON.PLAYBOOKS.DESCRIPTION') }}
        <textarea
          v-model="detail.description"
          data-testid="playbooks-description-input"
          rows="2"
          :class="TEXTAREA"
          :placeholder="$t('RAMON.PLAYBOOKS.DESCRIPTION')"
          @blur="saveDetail"
        />
      </label>
      <div :class="ROTULO">
        {{ $t('RAMON.ROTEIRO_IA.PALAVRAS_CHAVE') }}
        <div
          class="rounded-xl border border-n-weak px-3 py-2"
          data-testid="playbooks-palavras-chave"
        >
          <TagInput
            :model-value="detail.palavrasChave"
            :placeholder="$t('RAMON.ROTEIRO_IA.PALAVRAS_CHAVE_PLACEHOLDER')"
            :auto-open-dropdown="false"
            allow-create
            @add="
              ({ value }) =>
                salvarPalavrasChave([...detail.palavrasChave, value])
            "
            @remove="salvarPalavrasChave(detail.palavrasChave)"
          />
        </div>
        {{ $t('RAMON.ROTEIRO_IA.PALAVRAS_CHAVE_AJUDA') }}
      </div>
      <div class="grid gap-3 md:grid-cols-3">
        <label :class="ROTULO">
          {{ $t('RAMON.PLAYBOOKS.AREA') }}
          <input
            v-model="detail.area"
            data-testid="playbooks-area-input"
            :class="CAMPO"
            :placeholder="$t('RAMON.PLAYBOOKS.AREA')"
            @blur="saveDetail"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.PLAYBOOKS.HONORARIO_PERCENT') }}
          <input
            v-model="detail.honorarioPercentual"
            type="number"
            min="0"
            max="100"
            step="0.5"
            data-testid="playbooks-honorario-percentual-input"
            class="font-mono"
            :class="CAMPO"
            :placeholder="$t('RAMON.PLAYBOOKS.HONORARIO_PERCENT')"
            @blur="saveDetail"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.PLAYBOOKS.HONORARIO_INSTALLMENTS') }}
          <input
            v-model="detail.honorarioNMensalidades"
            type="number"
            min="0"
            step="1"
            data-testid="playbooks-honorario-mensalidades-input"
            class="font-mono"
            :class="CAMPO"
            :placeholder="$t('RAMON.PLAYBOOKS.HONORARIO_INSTALLMENTS')"
            @blur="saveDetail"
          />
        </label>
      </div>
      <div class="grid gap-3 md:grid-cols-3">
        <label :class="ROTULO">
          {{ $t('RAMON.PLAYBOOKS.HONORARIO_MINIMO') }}
          <input
            v-model="detail.honorarioMinimoQtd"
            type="number"
            min="0"
            step="1"
            data-testid="playbooks-honorario-minimo-qtd-input"
            class="font-mono"
            :class="CAMPO"
            @blur="saveDetail"
          />
        </label>
        <label :class="ROTULO">
          {{ $t('RAMON.PLAYBOOKS.HONORARIO_MINIMO_BASE') }}
          <select
            v-model="detail.honorarioMinimoBase"
            data-testid="playbooks-honorario-minimo-base"
            :class="SELECT"
            @change="saveDetail"
          >
            <option value="">—</option>
            <option value="sm">
              {{ $t('RAMON.PLAYBOOKS.BASE_SM') }}
            </option>
            <option value="sb">
              {{ $t('RAMON.PLAYBOOKS.BASE_SB') }}
            </option>
          </select>
        </label>
        <label
          :class="ROTULO"
          class="h-8 !flex-row items-center !gap-2 self-end"
        >
          <input
            v-model="detail.honorarioNaTabela"
            type="checkbox"
            data-testid="playbooks-honorario-na-tabela"
            @change="saveDetail"
          />
          {{ $t('RAMON.PLAYBOOKS.HONORARIO_NA_TABELA') }}
        </label>
      </div>
      <p
        data-testid="playbooks-honorario-padrao"
        class="m-0 text-xs text-n-slate-10"
      >
        {{ $t('RAMON.PLAYBOOKS.HONORARIO_PADRAO') }}
      </p>
      <label
        :class="ROTULO"
        :title="$t('RAMON.PLAYBOOKS.ZAPSIGN_MODELO_AJUDA')"
      >
        {{ $t('RAMON.PLAYBOOKS.ZAPSIGN_MODELO') }}
        <select
          v-model="detail.zapsignTemplateId"
          data-testid="playbooks-zapsign-modelo"
          :class="SELECT"
          @change="saveDetail"
        >
          <option value="">
            {{ $t('RAMON.PLAYBOOKS.ZAPSIGN_SEM_MODELO') }}
          </option>
          <option
            v-for="tpl in opcoesModelo"
            :key="tpl.token"
            :value="tpl.token"
          >
            {{ tpl.name }}
          </option>
        </select>
      </label>
      <p
        v-if="modelosErro"
        data-testid="playbooks-zapsign-erro"
        :class="[AVISO, TOM.amber]"
      >
        {{ $t('RAMON.PLAYBOOKS.ZAPSIGN_MODELOS_ERRO') }}
      </p>
      <label :class="ROTULO" :title="$t('RAMON.PLAYBOOKS.OPCOES_BOTOES_AJUDA')">
        {{ $t('RAMON.PLAYBOOKS.OPCOES_BOTOES') }}
        <select
          v-model="detail.opcoesBotoes"
          data-testid="playbooks-opcoes-botoes"
          :class="SELECT"
          @change="saveDetail"
        >
          <option v-for="modo in OPCOES_BOTOES" :key="modo" :value="modo">
            {{ $t(`RAMON.PLAYBOOKS.OPCOES_BOTOES_MODO.${modo}`) }}
          </option>
        </select>
      </label>
      <label
        :class="ROTULO"
        class="!flex-row items-center !gap-2"
        :title="$t('RAMON.PLAYBOOKS.PASSA_DOCUMENTOS_AJUDA')"
      >
        <input
          v-model="detail.passaDocumentos"
          type="checkbox"
          data-testid="playbooks-passa-documentos"
          @change="saveDetail"
        />
        {{ $t('RAMON.PLAYBOOKS.PASSA_DOCUMENTOS') }}
      </label>
    </div>

    <!-- Contrato apto: quem valida (POP RCP-01) e a comissão do híbrido por contrato apto -->
    <div class="grid gap-3 md:grid-cols-2" data-testid="playbooks-apto">
      <fieldset :class="ROTULO">
        <legend>{{ $t('RAMON.PLAYBOOKS.VALIDADORES') }}</legend>
        <label
          v-for="agente in agentes"
          :key="agente.id"
          class="flex items-center gap-2"
        >
          <input
            v-model="detail.validadorIds"
            type="checkbox"
            :value="agente.id"
            :data-testid="`playbooks-validador-${agente.id}`"
            @change="saveDetail"
          />
          {{ agente.name }}
        </label>
      </fieldset>
      <label :class="ROTULO" :title="$t('RAMON.PLAYBOOKS.COMISSAO_APTO_AJUDA')">
        {{ $t('RAMON.PLAYBOOKS.COMISSAO_APTO') }}
        <input
          v-model="detail.comissaoApto"
          type="number"
          min="0"
          step="0.01"
          data-testid="playbooks-comissao-apto"
          class="font-mono"
          :class="CAMPO"
          @change="saveDetail"
        />
      </label>
    </div>
  </div>
</template>
