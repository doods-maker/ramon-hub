<script setup>
import { ref, watch, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import LeadsAPI from 'dashboard/api/leads';
import { formatBrl, parseBrlInput } from '../../helpers/currency';
import { formatCpf, stripCpf } from '../../helpers/cpf';
import { PRIORIDADES, chavePrioridade } from '../../helpers/prioridade';
import Button from 'dashboard/components-next/button/Button.vue';
import LinhaDado from './LinhaDado.vue';
import {
  SECAO,
  TITULO,
  SELECT,
  TOM,
  AVISO,
  CONTROLE_NU,
  FOCO_ANEL,
} from '../../helpers/ui';

// "Dados do contato": só o que o Resumo NÃO edita. Etapa, valor, caso
// (tese/benefício/DCB/canal) e responsáveis (campos rotulados), tarefas
// (Próximo passo / + Tarefa), notas (Notas) e telefone (identidade) moram
// no Resumo — aqui não se repetem.
const props = defineProps({ lead: { type: Object, required: true } });

const store = useStore();
const { t } = useI18n();
const stages = useMapGetter('leadConfig/getStages');
const lostReasons = useMapGetter('leadConfig/getLostReasons');

// Motivo da perda só aparece quando o lead está numa etapa marcada como perda.
const currentStage = computed(() =>
  stages.value.find(s => s.id === props.lead?.lead_stage_id)
);
const isLostStage = computed(() => !!currentStage.value?.is_lost);
const reasonNames = computed(() => lostReasons.value.map(r => r.name));

// refs locais editáveis, ressincronizados sempre que o lead muda
const name = ref('');
const source = ref('');
const benefitMonthlyValue = ref('');
const contactCpf = ref('');
const contactNascimento = ref('');
const contactSexo = ref('');
const npsScore = ref('');

// ressincroniza TUDO — usada na troca de lead e na reversão pós-erro de save
const syncAll = l => {
  name.value = l?.name ?? '';
  source.value = l?.source ?? '';
  benefitMonthlyValue.value = formatBrl(l?.benefit_monthly_value);
  contactCpf.value = formatCpf(l?.contact_cpf);
  contactNascimento.value = l?.contact_data_nascimento ?? '';
  contactSexo.value = l?.contact_sexo ?? '';
  npsScore.value = l?.custom_attributes?.nps?.score ?? '';
};

// [data-testid do input, ref local, leitura do lead] — p/ absorver broadcasts
// sem apagar o que o usuário está digitando (só atualiza campo SEM foco).
const FIELD_SYNC = [
  ['field-name', name, l => l?.name ?? ''],
  ['field-source', source, l => l?.source ?? ''],
  [
    'field-benefit-monthly-value',
    benefitMonthlyValue,
    l => formatBrl(l?.benefit_monthly_value),
  ],
  ['field-contact-cpf', contactCpf, l => formatCpf(l?.contact_cpf)],
  [
    'field-contact-nascimento',
    contactNascimento,
    l => l?.contact_data_nascimento ?? '',
  ],
  ['field-contact-sexo', contactSexo, l => l?.contact_sexo ?? ''],
  ['field-nps', npsScore, l => l?.custom_attributes?.nps?.score ?? ''],
];

watch(
  () => props.lead,
  (l, prev) => {
    // lead trocou: ressincroniza tudo
    if (l?.id !== prev?.id) {
      syncAll(l);
      return;
    }
    // mesmo lead (EDIT/MERGE/broadcast): preserva o campo em digitação
    const focused = document.activeElement?.dataset?.testid;
    FIELD_SYNC.forEach(([testId, target, read]) => {
      if (testId !== focused) target.value = read(l);
    });
  },
  { immediate: true }
);

// try/catch aqui cobre saveText/saveSelect e cia; no erro,
// ressincroniza os refs com o lead da store.
const save = async payload => {
  try {
    await store.dispatch('leads/update', { id: props.lead.id, ...payload });
  } catch (e) {
    useAlert(t('RAMON.FUNIL.SAVE_ERROR'));
    syncAll(props.lead);
  }
};

// texto: salva no blur só se mudou
const saveText = (key, refVal, original) => {
  const next = refVal.value === '' ? null : refVal.value;
  const prev = original ?? null;
  if (next === prev) return;
  save({ [key]: next });
};

const saveName = () => saveText('name', name, props.lead?.name);
const saveSource = () => saveText('source', source, props.lead?.source);
const saveBenefitMonthlyValue = () => {
  const next = parseBrlInput(benefitMonthlyValue.value);
  // texto inválido não-vazio: reverte a exibição e não salva (evita apagar o valor)
  if (next === null && String(benefitMonthlyValue.value).trim() !== '') {
    benefitMonthlyValue.value = formatBrl(props.lead?.benefit_monthly_value);
    return;
  }
  const prev =
    props.lead?.benefit_monthly_value == null
      ? null
      : Number(props.lead.benefit_monthly_value);
  benefitMonthlyValue.value = formatBrl(next);
  if (next === prev) return;
  save({ benefit_monthly_value: next });
};

// select: salva direto no change
const saveSelect = (key, val) => save({ [key]: val === '' ? null : val });

// NPS pós-ganho: grava só a chave nps (o PATCH faz deep_merge server-side).
const currentNps = computed(() => props.lead?.custom_attributes?.nps || null);
const npsRecordedAt = computed(() => {
  const em = currentNps.value?.em;
  if (!em) return null;
  const date = new Date(em);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('pt-BR');
});
const saveNps = async () => {
  const raw = String(npsScore.value).trim();
  if (raw === '') {
    npsScore.value = currentNps.value?.score ?? '';
    return;
  }
  const score = Number(raw);
  // fora de 0–10 ou não inteiro: reverte sem salvar
  if (!Number.isInteger(score) || score < 0 || score > 10) {
    npsScore.value = currentNps.value?.score ?? '';
    return;
  }
  if (score === currentNps.value?.score) return;
  try {
    await store.dispatch('leads/update', {
      id: props.lead.id,
      custom_attributes: {
        nps: { score, em: new Date().toISOString() },
      },
    });
    useAlert(t('RAMON.NPS.SAVED'));
  } catch (e) {
    useAlert(t('RAMON.FUNIL.SAVE_ERROR'));
    npsScore.value = currentNps.value?.score ?? '';
  }
};

// Portal do cliente: gera/reusa o token no backend e copia a URL pública.
const copyPortalLink = async () => {
  try {
    const { data } = await LeadsAPI.portalLink(props.lead.id);
    await copyTextToClipboard(data.url);
    useAlert(t('RAMON.PORTAL.COPIED'));
  } catch (error) {
    useAlert(t('RAMON.PORTAL.ERROR'));
  }
};

const saveContactField = async payload => {
  if (!props.lead?.contact_id) return;
  try {
    await store.dispatch('leads/updateContactFields', {
      leadId: props.lead.id,
      contactId: props.lead.contact_id,
      payload,
    });
  } catch (e) {
    useAlert(t('RAMON.FUNIL.SAVE_ERROR'));
    contactCpf.value = formatCpf(props.lead?.contact_cpf);
    contactNascimento.value = props.lead?.contact_data_nascimento ?? '';
    contactSexo.value = props.lead?.contact_sexo ?? '';
  }
};

const saveContactCpf = () => {
  const digits = stripCpf(contactCpf.value);
  if (digits === stripCpf(props.lead?.contact_cpf)) return;
  contactCpf.value = formatCpf(digits);
  saveContactField({ cpf: digits || null });
};

const saveContactNascimento = () =>
  saveContactField({ data_nascimento: contactNascimento.value || null });

const saveContactSexo = () =>
  saveContactField({ sexo: contactSexo.value || null });

// Consentimento LGPD de marketing (custom_attributes.consent_marketing do contato)
const consent = computed(() => props.lead?.contact_consent_marketing || null);
const consentGranted = computed(() => consent.value?.granted === true);
const consentStatusText = computed(() => {
  if (!consent.value) return t('RAMON.DRAWER.CONSENT.NONE');
  const date = consent.value.at
    ? new Date(consent.value.at).toLocaleDateString('pt-BR')
    : '—';
  if (consentGranted.value)
    return t('RAMON.DRAWER.CONSENT.GRANTED', {
      date,
      source: consent.value.source || '—',
    });
  return t('RAMON.DRAWER.CONSENT.REVOKED', { date });
});
const toggleConsent = () =>
  saveContactField({
    custom_attributes: {
      consent_marketing: {
        granted: !consentGranted.value,
        at: new Date().toISOString(),
        source: 'manual',
      },
    },
  });
</script>

<template>
  <div>
    <LinhaDado :rotulo="$t('RAMON.DRAWER.NAME')">
      <input
        v-model="name"
        data-testid="field-name"
        :aria-label="$t('RAMON.DRAWER.NAME')"
        :class="[CONTROLE_NU, FOCO_ANEL]"
        @blur="saveName"
      />
    </LinhaDado>

    <!-- prioridade: o select sai na T9 (vira linha da seção ATENDIMENTO) -->
    <label class="mx-3 mb-1 mt-2 block text-xs text-n-slate-10">{{
      $t('RAMON.DRAWER.PRIORITY')
    }}</label>
    <select
      :value="lead.priority || ''"
      data-testid="lead-priority"
      class="!mb-3"
      :class="SELECT"
      @change="e => saveSelect('priority', e.target.value)"
    >
      <option value="">—</option>
      <option v-for="p in PRIORIDADES" :key="p" :value="p">
        {{ $t(chavePrioridade(p)) }}
      </option>
    </select>

    <LinhaDado :rotulo="$t('RAMON.DRAWER.SOURCE')">
      <input
        v-model="source"
        data-testid="field-source"
        :aria-label="$t('RAMON.DRAWER.SOURCE')"
        :class="[CONTROLE_NU, FOCO_ANEL]"
        @blur="saveSource"
      />
    </LinhaDado>

    <LinhaDado :rotulo="$t('RAMON.DRAWER.BENEFIT_MONTHLY_LABEL')">
      <input
        v-model="benefitMonthlyValue"
        data-testid="field-benefit-monthly-value"
        type="text"
        inputmode="decimal"
        :aria-label="$t('RAMON.DRAWER.BENEFIT_MONTHLY_LABEL')"
        class="font-mono"
        :class="[CONTROLE_NU, FOCO_ANEL]"
        @blur="saveBenefitMonthlyValue"
      />
    </LinhaDado>

    <LinhaDado v-if="isLostStage" :rotulo="$t('RAMON.DRAWER.LOST_REASON')" seta>
      <select
        data-testid="field-lost-reason"
        :value="lead.lost_reason"
        :aria-label="$t('RAMON.DRAWER.LOST_REASON')"
        class="cursor-pointer"
        :class="[CONTROLE_NU, FOCO_ANEL]"
        @change="e => saveSelect('lost_reason', e.target.value)"
      >
        <!-- perdido sem motivo não existe: o vazio não é escolha -->
        <option value="" disabled>—</option>
        <option
          v-if="lead.lost_reason && !reasonNames.includes(lead.lost_reason)"
          :value="lead.lost_reason"
        >
          {{ lead.lost_reason }}
        </option>
        <option v-for="r in lostReasons" :key="r.id" :value="r.name">
          {{ r.name }}
        </option>
      </select>
    </LinhaDado>

    <template v-if="lead.won_at">
      <LinhaDado :rotulo="$t('RAMON.NPS.LABEL')">
        <input
          v-model="npsScore"
          data-testid="field-nps"
          type="number"
          min="0"
          max="10"
          step="1"
          inputmode="numeric"
          :aria-label="$t('RAMON.NPS.LABEL')"
          class="font-mono"
          :class="[CONTROLE_NU, FOCO_ANEL]"
          @blur="saveNps"
        />
      </LinhaDado>
      <p
        v-if="npsRecordedAt"
        data-testid="nps-recorded-at"
        class="mx-3 mb-2 text-xs text-n-slate-9"
      >
        {{ $t('RAMON.NPS.RECORDED_AT', { date: npsRecordedAt }) }}
      </p>
    </template>

    <div
      v-if="lead.custom_attributes?.advbox"
      class="mx-3 mb-4 mt-2 flex items-center gap-2 text-xs"
      :class="SECAO"
      data-testid="advbox-sync"
    >
      <span :class="TITULO">{{ $t('RAMON.ADVBOX.TITLE') }}</span>
      <span
        v-if="lead.custom_attributes.advbox.lawsuits_id"
        class="text-n-teal-11"
      >
        {{
          $t('RAMON.ADVBOX.SYNCED', {
            lawsuit: lead.custom_attributes.advbox.lawsuits_id,
          })
        }}
      </span>
      <span
        v-else-if="lead.custom_attributes.advbox.erro"
        class="text-n-ruby-11"
      >
        {{ $t('RAMON.ADVBOX.ERROR') }}
      </span>
    </div>

    <div
      class="mx-3 mb-4 mt-2 flex items-center justify-between gap-2"
      :class="SECAO"
    >
      <span :class="TITULO">{{ $t('RAMON.PORTAL.LABEL') }}</span>
      <Button
        data-testid="portal-copy-link"
        sm
        faded
        slate
        icon="i-lucide-link"
        :label="$t('RAMON.PORTAL.COPY_LINK')"
        @click="copyPortalLink"
      />
    </div>

    <!-- contato (telefone fica em "Dados do contato", no Resumo) -->
    <div class="mt-2" :class="SECAO">
      <p class="mx-3 mb-1" :class="TITULO">
        {{ $t('RAMON.DRAWER.CONTACT') }}
      </p>
      <p v-if="lead.contact_email" class="mx-3 text-xs text-n-slate-10">
        {{ lead.contact_email }}
      </p>

      <template v-if="lead.contact_id">
        <LinhaDado :rotulo="$t('RAMON.DRAWER.PESSOA.CPF')">
          <input
            v-model="contactCpf"
            data-testid="field-contact-cpf"
            type="text"
            inputmode="numeric"
            :aria-label="$t('RAMON.DRAWER.PESSOA.CPF')"
            :placeholder="$t('RAMON.DRAWER.PESSOA.CPF_PLACEHOLDER')"
            class="font-mono"
            :class="[CONTROLE_NU, FOCO_ANEL]"
            @blur="saveContactCpf"
          />
        </LinhaDado>

        <LinhaDado :rotulo="$t('RAMON.DRAWER.PESSOA.BIRTHDATE')">
          <input
            v-model="contactNascimento"
            data-testid="field-contact-nascimento"
            type="date"
            :aria-label="$t('RAMON.DRAWER.PESSOA.BIRTHDATE')"
            class="font-mono"
            :class="[CONTROLE_NU, FOCO_ANEL]"
            @change="saveContactNascimento"
          />
        </LinhaDado>

        <LinhaDado :rotulo="$t('RAMON.DRAWER.PESSOA.SEX')" seta>
          <select
            v-model="contactSexo"
            data-testid="field-contact-sexo"
            :aria-label="$t('RAMON.DRAWER.PESSOA.SEX')"
            class="cursor-pointer"
            :class="[CONTROLE_NU, FOCO_ANEL]"
            @change="saveContactSexo"
          >
            <option value="">—</option>
            <option value="M">{{ $t('RAMON.DRAWER.PESSOA.SEX_M') }}</option>
            <option value="F">{{ $t('RAMON.DRAWER.PESSOA.SEX_F') }}</option>
          </select>
        </LinhaDado>

        <label class="mx-3 mb-1 mt-3 block text-xs text-n-slate-10">{{
          $t('RAMON.DRAWER.CONSENT.LABEL')
        }}</label>
        <div
          class="mx-3 mb-3 flex items-center justify-between gap-2"
          :class="[AVISO, TOM.slate]"
        >
          <span
            data-testid="consent-status"
            class="flex items-center gap-1.5 text-xs"
            :class="consentGranted ? 'text-n-teal-11' : 'text-n-slate-10'"
          >
            <span
              :class="
                consentGranted ? 'i-lucide-shield-check' : 'i-lucide-shield-off'
              "
              class="size-3.5"
            />
            {{ consentStatusText }}
          </span>
          <Button
            data-testid="consent-toggle"
            sm
            faded
            slate
            :label="
              consentGranted
                ? $t('RAMON.DRAWER.CONSENT.REVOKE')
                : $t('RAMON.DRAWER.CONSENT.GRANT')
            "
            @click="toggleConsent"
          />
        </div>

        <router-link
          v-slot="{ navigate }"
          custom
          :to="{
            name: 'ramon_linha_da_vida',
            params: { contactId: lead.contact_id },
          }"
        >
          <Button
            data-testid="field-linha-da-vida-link"
            link
            xs
            class="mx-3"
            icon="i-lucide-git-commit-vertical"
            :label="$t('RAMON.LINHA_DA_VIDA.OPEN')"
            @click="navigate"
          />
        </router-link>

        <!-- Cliente com acesso ao Painel do Cliente (mesmo CPF): abre ele lá -->
        <router-link
          v-if="lead.portal_cliente_id"
          v-slot="{ navigate }"
          data-testid="field-portal-cliente-link"
          custom
          :to="{
            name: 'ramon_portal_clientes',
            query: { cliente: lead.portal_cliente_id },
          }"
        >
          <Button
            link
            xs
            class="mx-3"
            icon="i-lucide-panels-top-left"
            :label="$t('RAMON.PORTAL_CLIENTES.OPEN_PORTAL_CLIENT')"
            @click="navigate"
          />
        </router-link>
      </template>
    </div>
  </div>
</template>
