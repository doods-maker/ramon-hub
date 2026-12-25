<script setup>
// Contrato apto (Ramon::ContratoApto): depois do contrato limpo, o advogado da
// tese valida ("Apto para protocolo") ou devolve com motivo. O prazo é uma meta de
// 5 dias úteis: vencido, o caso continua esperando uma pessoa (decisão do Eduardo,
// 25/12/2026). Sem assinatura conferida no ZapSign a tela avisa. O Closer do lead reenvia o devolvido;
// o admin designa o advogado do lead (tese sem advogado fixo, ex.: IR). Quem
// pode cada ação o backend confere (apto_pode_validar vem do servidor).
// Também no Dossiê (CL-10): `atualizado` devolve o lead com a situação nova,
// para quem não lê o lead da store (o painel lê e ignora).
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import ConfirmModal from '../ConfirmModal.vue';
import { CAMPO, ROTULO, SECAO, TEXTAREA } from '../../helpers/ui';

const props = defineProps({ lead: { type: Object, required: true } });
const emit = defineEmits(['atualizado']);

const store = useStore();
const { t } = useI18n();
const saving = ref(false);
const devolvendo = ref(false);
const motivo = ref('');

const situacao = computed(() => props.lead.apto_situacao);
const admin = computed(() => store.getters.getCurrentRole === 'administrator');
const podeReenviar = computed(
  () =>
    situacao.value === 'devolvido' &&
    (admin.value || props.lead.closer_id === store.getters.getCurrentUserID)
);
const agentes = computed(() => store.getters['agents/getAgents'] || []);
const prazo = computed(() =>
  props.lead.apto_prazo
    ? new Date(props.lead.apto_prazo).toLocaleDateString('pt-BR')
    : ''
);

const agir = async (acao, extra = {}) => {
  saving.value = true;
  try {
    const lead = await store.dispatch('leads/apto', {
      id: props.lead.id,
      acao,
      ...extra,
    });
    emit('atualizado', lead);
    devolvendo.value = false;
    motivo.value = '';
  } catch (e) {
    useAlert(t('RAMON.APTO.ERRO'));
  } finally {
    saving.value = false;
  }
};

// Sem assinatura conferida (contrato em papel) o apto não volta atrás: confirma
// antes, com o foco no Cancelar. Com assinatura, um clique.
const confirmandoSemAssinatura = ref(false);
const validar = () => {
  if (props.lead.assinatura_conferida === false) {
    confirmandoSemAssinatura.value = true;
    return;
  }
  agir('validar');
};
const validarSemAssinatura = () => {
  confirmandoSemAssinatura.value = false;
  agir('validar');
};

// o select de designar precisa da equipe (o Dossiê não carrega antes)
onMounted(() => {
  if (admin.value && !agentes.value.length) store.dispatch('agents/get');
});

// vazio = volta para os advogados da tese
const designar = event => {
  agir('designar', { userId: Number(event.target.value) || null });
};
</script>

<template>
  <div v-if="situacao" data-testid="lead-apto" class="mt-3" :class="SECAO">
    <label class="mb-1" :class="ROTULO">
      {{ $t('RAMON.APTO.TITULO') }}
    </label>
    <p
      class="text-sm"
      :class="
        situacao.startsWith('apto') ? 'text-n-teal-11' : 'text-n-slate-12'
      "
    >
      {{ $t(`RAMON.APTO.SITUACAO.${situacao}`) }}
      <span
        v-if="prazo"
        data-testid="apto-prazo"
        class="font-mono text-xs text-n-slate-10"
      >
        {{ $t('RAMON.APTO.PRAZO', { data: prazo }) }}
      </span>
    </p>
    <p
      v-if="situacao === 'aguardando' && lead.assinatura_conferida === false"
      data-testid="apto-sem-assinatura"
      class="mt-1 text-xs text-n-amber-11"
    >
      {{ $t('RAMON.APTO.SEM_ASSINATURA') }}
    </p>
    <p
      v-if="situacao === 'devolvido' && lead.devolvido_motivo"
      class="mt-1 text-xs text-n-amber-11"
    >
      {{ lead.devolvido_motivo }}
    </p>

    <div
      v-if="situacao === 'aguardando' && lead.apto_pode_validar"
      class="flex flex-wrap items-center gap-2 mt-2"
    >
      <Button
        data-testid="apto-validar"
        size="sm"
        color="blue"
        :disabled="saving"
        :label="$t('RAMON.APTO.VALIDAR')"
        @click="validar"
      />
      <Button
        data-testid="apto-devolver"
        size="sm"
        variant="faded"
        color="slate"
        :disabled="saving"
        :label="$t('RAMON.APTO.DEVOLVER')"
        @click="devolvendo = true"
      />
    </div>
    <div v-if="devolvendo" class="mt-2 flex flex-col gap-2">
      <label :class="ROTULO">
        {{ $t('RAMON.APTO.MOTIVO') }}
        <textarea
          v-model="motivo"
          data-testid="apto-motivo"
          rows="2"
          :class="TEXTAREA"
        />
      </label>
      <Button
        data-testid="apto-devolver-confirmar"
        size="sm"
        color="amber"
        :disabled="saving || !motivo.trim()"
        :label="$t('RAMON.APTO.DEVOLVER_CONFIRMAR')"
        @click="agir('devolver', { motivo: motivo.trim() })"
      />
    </div>

    <Button
      v-if="podeReenviar"
      data-testid="apto-reenviar"
      class="mt-2"
      size="sm"
      color="blue"
      :disabled="saving"
      :label="$t('RAMON.APTO.REENVIAR')"
      @click="agir('reenviar')"
    />

    <label v-if="admin" class="mt-2" :class="ROTULO">
      {{ $t('RAMON.APTO.DESIGNAR') }}
      <select
        data-testid="apto-designar"
        :class="CAMPO"
        :value="lead.validador_id || ''"
        :disabled="saving"
        @change="designar"
      >
        <option value="">{{ $t('RAMON.APTO.DESIGNAR_TESE') }}</option>
        <option v-for="agente in agentes" :key="agente.id" :value="agente.id">
          {{ agente.name }}
        </option>
      </select>
    </label>
    <ConfirmModal
      v-if="confirmandoSemAssinatura"
      :title="$t('RAMON.APTO.CONFIRMAR_SEM_ASSINATURA')"
      :message="$t('RAMON.APTO.CONFIRMAR_SEM_ASSINATURA_MSG')"
      :confirm-label="$t('RAMON.APTO.VALIDAR_MESMO_ASSIM')"
      confirm-color="blue"
      @confirm="validarSemAssinatura"
      @cancel="confirmandoSemAssinatura = false"
    />
  </div>
</template>
