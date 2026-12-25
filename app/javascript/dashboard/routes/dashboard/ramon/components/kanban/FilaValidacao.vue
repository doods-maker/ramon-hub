<script setup>
// Fila "Para eu validar" do Funil (Ramon::ContratoApto): os contratos limpos que o
// advogado da tese (ou o admin) precisa validar, do prazo mais curto ao mais longo e os
// devolvidos no fim. Valida em lote os marcados; devolve um a um, com motivo. Nenhum fica
// apto sozinho: vencido o prazo, o caso espera (decisão do Eduardo, 25/12/2026).
// Sem assinatura conferida no ZapSign não entra no lote (decisão 1b, 09/12/2026):
// a caixa fica desabilitada e o servidor recusa; o contrato em papel se valida
// um a um, no Dossiê ou no painel do lead.
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useStore } from 'dashboard/composables/store';
import LeadAptosAPI from 'dashboard/api/leadAptos';
import LeadsAPI from 'dashboard/api/leads';
import Button from 'dashboard/components-next/button/Button.vue';
import AvisoFalha from '../AvisoFalha.vue';
import ConfirmModal from '../ConfirmModal.vue';
import EstadoVazio from '../EstadoVazio.vue';
import { seloContrato } from '../../helpers/seloContrato';
import { seloValidacao } from '../../helpers/cartaoLead';
import {
  CAMPO,
  CARTAO,
  CHIP,
  ESQUELETO,
  LINK,
  RECARREGANDO,
  ROTULO,
  TEXTAREA,
  TEXTO_TOM,
  TEXTO_UI,
  TOM,
} from '../../helpers/ui';

// mudou: validou, devolveu ou designou (o Funil refaz os contadores)
const emit = defineEmits(['mudou']);

const { t } = useI18n();
const store = useStore();
const isAdmin = computed(
  () => store.getters.getCurrentRole === 'administrator'
);
const agentes = computed(() => store.getters['agents/getAgents'] || []);
const loading = ref(true);
const error = ref(false);
const fila = ref([]);
const marcados = ref([]);
const salvando = ref(false);
const devolvendo = ref(null);
const motivo = ref('');

const dataBr = iso => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '');
const selo = caso => seloContrato(t, caso.contrato);
const diasDoPrazo = dias =>
  dias < 0
    ? t('RAMON.VALIDACAO_APTO.ATRASADO', { count: -dias })
    : t('RAMON.VALIDACAO_APTO.DIAS_RESTANTES', { count: dias });
// a mesma cor do selo do cartão; no prazo, o cinza do texto de apoio
const corDoPrazo = caso => {
  const tom = seloValidacao(caso)?.tom;
  return tom && tom !== 'slate' ? TEXTO_TOM[tom] : 'text-n-slate-11';
};

const aguardando = caso => caso.apto_situacao === 'aguardando';
const semAssinatura = caso =>
  aguardando(caso) && caso.assinatura_conferida === false;
// "Marcar todos": só quem pode ir no lote; o sem assinatura fica de fora e a tela diz quantos.
const pulados = ref(0);
const marcarTodos = () => {
  marcados.value = fila.value
    .filter(caso => aguardando(caso) && !semAssinatura(caso))
    .map(caso => caso.id);
  pulados.value = fila.value.filter(semAssinatura).length;
};

const abrirDevolver = id => {
  devolvendo.value = id;
  motivo.value = '';
};
const cancelarDevolver = () => {
  devolvendo.value = null;
  motivo.value = '';
};

const carregar = async () => {
  loading.value = true;
  error.value = false;
  try {
    const { data } = await LeadAptosAPI.get();
    fila.value = data;
    marcados.value = [];
    pulados.value = 0;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
};

// O apto não volta atrás: confirma antes.
const confirmandoLote = ref(false);
const validarLote = async () => {
  confirmandoLote.value = false;
  salvando.value = true;
  try {
    const { data } = await LeadAptosAPI.validarLote(marcados.value);
    const validados = t('RAMON.VALIDACAO_APTO.VALIDADOS', {
      count: data.validados.length,
    });
    useAlert(
      data.recusados?.length
        ? `${validados}. ${t('RAMON.VALIDACAO_APTO.RECUSADOS', { count: data.recusados.length })}`
        : validados
    );
    emit('mudou');
    await carregar();
  } catch {
    useAlert(t('RAMON.VALIDACAO_APTO.ERRO'));
  } finally {
    salvando.value = false;
  }
};

// admin escolhe o advogado do caso (tese sem advogado fixo, ex.: IR)
const designar = async (id, event) => {
  const userId = Number(event.target.value) || null;
  try {
    await LeadsAPI.apto(id, { acao: 'designar', userId });
    emit('mudou');
    await carregar();
  } catch {
    useAlert(t('RAMON.VALIDACAO_APTO.ERRO'));
  }
};

const devolver = async id => {
  salvando.value = true;
  try {
    await LeadsAPI.apto(id, { acao: 'devolver', motivo: motivo.value.trim() });
    devolvendo.value = null;
    motivo.value = '';
    emit('mudou');
    await carregar();
  } catch {
    useAlert(t('RAMON.VALIDACAO_APTO.ERRO'));
  } finally {
    salvando.value = false;
  }
};

onMounted(() => {
  carregar();
  if (isAdmin.value && !agentes.value.length) store.dispatch('agents/get');
});
</script>

<template>
  <div
    class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4"
    data-testid="fila-validacao"
  >
    <p class="m-0 text-n-slate-11" :class="TEXTO_UI">
      {{ t('RAMON.VALIDACAO_APTO.SUBTITLE') }}
    </p>
    <div
      v-if="loading && !fila.length"
      class="h-32 !rounded-xl"
      :class="ESQUELETO"
    />
    <AvisoFalha
      v-else-if="error"
      data-testid="validacao-erro"
      :frase="t('RAMON.VALIDACAO_APTO.ERRO')"
      @tentar="carregar"
    />
    <EstadoVazio
      v-else-if="!fila.length"
      data-testid="validacao-vazia"
      icone="i-lucide-shield-check"
      :titulo="t('RAMON.VALIDACAO_APTO.VAZIA')"
      :texto="t('RAMON.VALIDACAO_APTO.VAZIA_TEXTO')"
    />
    <template v-else>
      <div class="flex flex-wrap items-center gap-3">
        <Button
          data-testid="validacao-marcar-todos"
          sm
          faded
          slate
          icon="i-lucide-list-checks"
          :label="t('RAMON.VALIDACAO_APTO.MARCAR_TODOS')"
          @click="marcarTodos"
        />
        <Button
          data-testid="validacao-lote"
          sm
          faded
          :disabled="salvando || !marcados.length"
          :label="
            t('RAMON.VALIDACAO_APTO.VALIDAR_LOTE', { count: marcados.length })
          "
          @click="confirmandoLote = true"
        />
        <p
          v-if="pulados"
          data-testid="validacao-pulados"
          class="m-0 text-xs text-n-amber-11"
        >
          {{ t('RAMON.VALIDACAO_APTO.PULADOS', { count: pulados }) }}
        </p>
      </div>
      <ul
        class="m-0 flex flex-col gap-2 p-0"
        :class="loading && RECARREGANDO"
        :aria-busy="loading"
      >
        <li
          v-for="caso in fila"
          :key="caso.id"
          data-testid="validacao-linha"
          :class="CARTAO"
          class="flex flex-col gap-2"
        >
          <div class="flex flex-wrap items-center gap-4">
            <input
              v-if="aguardando(caso)"
              v-model="marcados"
              type="checkbox"
              :value="caso.id"
              data-testid="validacao-marcar"
              class="disabled:cursor-not-allowed"
              :aria-label="caso.name"
              :disabled="semAssinatura(caso)"
              :title="
                semAssinatura(caso)
                  ? t('RAMON.VALIDACAO_APTO.SEM_ASSINATURA_CAIXA')
                  : undefined
              "
              :aria-describedby="
                semAssinatura(caso) ? `sem-assinatura-${caso.id}` : undefined
              "
            />
            <router-link
              class="font-medium"
              :class="[LINK, TEXTO_UI]"
              :to="{ name: 'ramon_lead_dossie', params: { leadId: caso.id } }"
            >
              {{ caso.name }}
            </router-link>
            <span :class="[CHIP, TOM.slate]">{{ caso.tese }}</span>
            <span class="text-xs text-n-slate-11">
              {{
                t('RAMON.VALIDACAO_APTO.CLOSER', {
                  nome: caso.closer || t('RAMON.VALIDACAO_APTO.SEM_CLOSER'),
                })
              }}
            </span>
            <span
              data-testid="validacao-prazo"
              class="ms-auto text-xs"
              :class="corDoPrazo(caso)"
            >
              {{ t(`RAMON.APTO.SITUACAO.${caso.apto_situacao}`) }}
              <template v-if="caso.apto_prazo">
                ·
                {{ t('RAMON.APTO.PRAZO', { data: dataBr(caso.apto_prazo) }) }}
                ·
                {{ diasDoPrazo(caso.apto_dias_restantes) }}
              </template>
            </span>
          </div>
          <!-- o contrato à vista: o selo da Passagem ao jurídico e a pasta no Drive -->
          <div
            v-if="caso.contrato || caso.drive_url"
            class="flex flex-wrap items-center gap-4 text-xs"
          >
            <span
              v-if="caso.contrato"
              data-testid="validacao-contrato"
              class="inline-flex items-center gap-1.5"
              :class="selo(caso).cor"
            >
              <span class="size-1.5 shrink-0 rounded-full bg-current" />
              {{ selo(caso).label }}
            </span>
            <a
              v-if="caso.drive_url"
              data-testid="validacao-pasta"
              :href="caso.drive_url"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1"
              :class="LINK"
            >
              <span class="i-lucide-folder-open size-3.5" />
              {{ t('RAMON.VALIDACAO_APTO.ABRIR_PASTA') }}
            </a>
          </div>
          <p
            v-if="semAssinatura(caso)"
            :id="`sem-assinatura-${caso.id}`"
            data-testid="validacao-sem-assinatura"
            class="m-0 text-xs text-n-amber-11"
          >
            {{ t('RAMON.APTO.SEM_ASSINATURA') }}
            {{ t('RAMON.VALIDACAO_APTO.SEM_ASSINATURA_UM_A_UM') }}
          </p>
          <p
            v-if="caso.sem_validador"
            data-testid="validacao-sem-validador"
            class="m-0 text-xs text-n-amber-11"
          >
            {{ t('RAMON.VALIDACAO_APTO.SEM_VALIDADOR') }}
          </p>
          <label v-if="isAdmin" :class="ROTULO" class="max-w-xs">
            {{ t('RAMON.APTO.DESIGNAR') }}
            <select
              data-testid="validacao-designar"
              :class="CAMPO"
              :value="caso.validador_id || ''"
              @change="designar(caso.id, $event)"
            >
              <option value="">{{ t('RAMON.APTO.DESIGNAR_TESE') }}</option>
              <option
                v-for="agente in agentes"
                :key="agente.id"
                :value="agente.id"
              >
                {{ agente.name }}
              </option>
            </select>
          </label>
          <p v-if="caso.devolvido_motivo" class="m-0 text-xs text-n-amber-11">
            {{ caso.devolvido_motivo }}
          </p>
          <div v-if="caso.apto_situacao === 'aguardando'">
            <Button
              v-if="devolvendo !== caso.id"
              data-testid="validacao-devolver"
              xs
              faded
              slate
              :label="t('RAMON.APTO.DEVOLVER')"
              @click="abrirDevolver(caso.id)"
            />
            <div v-else class="flex flex-col gap-2">
              <label :class="ROTULO">
                {{ t('RAMON.APTO.MOTIVO') }}
                <textarea
                  v-model="motivo"
                  data-testid="validacao-motivo"
                  rows="2"
                  :class="TEXTAREA"
                />
              </label>
              <div class="flex items-center gap-2">
                <Button
                  data-testid="validacao-devolver-cancelar"
                  xs
                  faded
                  slate
                  :label="t('RAMON.VALIDACAO_APTO.CANCELAR')"
                  @click="cancelarDevolver"
                />
                <Button
                  data-testid="validacao-devolver-confirmar"
                  xs
                  color="amber"
                  :disabled="salvando || !motivo.trim()"
                  :label="t('RAMON.APTO.DEVOLVER_CONFIRMAR')"
                  @click="devolver(caso.id)"
                />
              </div>
            </div>
          </div>
        </li>
      </ul>
    </template>
    <ConfirmModal
      v-if="confirmandoLote"
      :title="
        t('RAMON.VALIDACAO_APTO.CONFIRMA_TITULO', { count: marcados.length })
      "
      :message="t('RAMON.VALIDACAO_APTO.CONFIRMA_TEXTO')"
      :confirm-label="
        t('RAMON.VALIDACAO_APTO.VALIDAR_LOTE', { count: marcados.length })
      "
      confirm-color="blue"
      @confirm="validarLote"
      @cancel="confirmandoLote = false"
    />
  </div>
</template>
