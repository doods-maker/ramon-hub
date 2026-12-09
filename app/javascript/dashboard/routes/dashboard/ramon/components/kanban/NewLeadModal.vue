<script setup>
import { ref, computed, nextTick, onMounted } from 'vue';
import { onKeyStroke } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import LeadsAPI from 'dashboard/api/leads';
import ContactAPI from 'dashboard/api/contacts';
import {
  bordaDoValor,
  parseBrlInput,
  valorInvalido,
} from '../../helpers/currency';
import ErroValor from '../ErroValor.vue';
import { PRIORIDADES, chavePrioridade } from '../../helpers/prioridade';
import Button from 'dashboard/components-next/button/Button.vue';
import {
  CAMPO,
  SELECT,
  ROTULO,
  AVISO,
  LINK,
  TOM,
  FUNDO_JANELA,
  JANELA,
  TITULO_JANELA,
  RODAPE_JANELA,
} from '../../helpers/ui';

const props = defineProps({
  // Etapa de destino (o "+" da coluna); null = a 1ª etapa, como o botão do topo.
  stageId: { type: Number, default: null },
});
const emit = defineEmits(['close', 'created']);
const store = useStore();
const getters = useStoreGetters();
const { t } = useI18n();

const name = ref('');
const nameInput = ref(null);
const phone = ref('+55 ');

onMounted(() => {
  nextTick(() => nameInput.value?.focus());
  if (!getters['theses/getTheses'].value.length) store.dispatch('theses/get');
});
const thesisId = ref(null);
const priority = ref(null);
const source = ref('');
const channel = ref('');
const value = ref('');
const existingLead = ref(null);

// Esc só fecha com o formulário intocado — Esc por reflexo não pode
// descartar um lead meio digitado (fechar explícito = Cancelar/backdrop).
const isDirty = computed(
  () =>
    Boolean(name.value.trim()) ||
    phone.value.replace(/\D/g, '') !== '55' ||
    thesisId.value !== null ||
    priority.value !== null ||
    Boolean(source.value.trim()) ||
    Boolean(channel.value) ||
    value.value !== ''
);
onKeyStroke('Escape', () => {
  if (!isDirty.value) emit('close');
});
// Mesmo guard no backdrop: misclick não descarta um formulário sujo.
const onBackdrop = () => {
  if (!isDirty.value) emit('close');
};

const stages = computed(() => getters['leadConfig/getStages'].value);
// só teses ativas (mesmo critério do painel do lead)
const theses = computed(() =>
  getters['theses/getTheses'].value.filter(th => th.active)
);
const sources = computed(() => getters['leadConfig/getSources'].value);
const channels = computed(() => getters['leadConfig/getChannels'].value);

// E.164 a partir do que o usuário digitou; só considera telefone real quando há
// dígitos além do DDI (evita disparar em "+55 " default).
const normalizedPhone = computed(() => {
  const digits = phone.value.replace(/\D/g, '');
  if (digits.length < 8) return '';
  return `+${digits}`;
});

const existingStageName = computed(() => existingLead.value?.stage_name || '');

// Ao sair do campo telefone, procura lead já aberto (etapa ativa) com esse número.
const onPhoneBlur = async () => {
  existingLead.value = null;
  const q = normalizedPhone.value;
  if (!q) return;
  try {
    const { data } = await LeadsAPI.get({ q });
    const leads = data.payload || [];
    existingLead.value =
      leads.find(l => {
        const st = stages.value.find(s => s.id === l.lead_stage_id);
        return st && !st.is_won && !st.is_lost;
      }) || null;
  } catch (e) {
    // busca falhou: seguimos sem aviso de duplicidade
  }
};

const openExisting = () => {
  store.dispatch('leads/upsert', existingLead.value);
  store.dispatch('leads/select', existingLead.value.id);
  emit('close');
};

// Reaproveita o contato nativo pelo telefone; cria se não existir.
// Busca por dígitos SEM o "+": o `+` cru vira espaço na query (Rack) e o
// ILIKE não casa. Comparamos os resultados normalizando ambos os lados
// para só-dígitos. Se a resolução do contato falhar por completo, devolve
// null — o lead nunca deixa de ser criado por causa do contato.
const resolveContactId = async e164 => {
  const digits = e164.replace(/\D/g, '');
  try {
    const { data } = await ContactAPI.search(digits);
    const match = (data.payload || []).find(
      c => (c.phone_number || '').replace(/\D/g, '') === digits
    );
    if (match) return match.id;
  } catch (e) {
    // busca falhou: tenta a criação mesmo assim
  }
  try {
    const { data } = await ContactAPI.create({
      name: name.value.trim(),
      phone_number: e164,
    });
    return data.payload.contact.id;
  } catch (e) {
    useAlert(t('RAMON.FUNIL.NEW.CONTACT_ERROR'));
    return null;
  }
};

// Valor em formato BRL livre ("1.500,00"); texto inválido bloqueia o salvar.
const isValueInvalid = computed(() => valorInvalido(value.value));

// Guard contra duplo-clique: o segundo submit espera o primeiro terminar.
const submitting = ref(false);

// Trava (A1): o lead nunca nasce em ganho/perda por fora do gate de valor e
// motivo; etapa recebida fechada (ou nenhuma) = a 1ª etapa aberta.
const aberta = s => !s.is_won && !s.is_lost;
const submit = async () => {
  const destino =
    stages.value.find(s => s.id === props.stageId && aberta(s)) ||
    stages.value.find(aberta);
  if (!name.value.trim() || !destino) return;
  if (submitting.value || isValueInvalid.value) return;
  submitting.value = true;

  try {
    let contactId = null;
    const e164 = normalizedPhone.value;
    if (e164) contactId = await resolveContactId(e164);

    try {
      const lead = await store.dispatch('leads/create', {
        name: name.value.trim(),
        lead_stage_id: destino.id,
        thesis_id: thesisId.value,
        priority: priority.value || null,
        source: source.value.trim() || null,
        channel: channel.value || null,
        value: value.value.trim() === '' ? null : parseBrlInput(value.value),
        contact_id: contactId,
        // banner de duplicado visível → o botão já diz "Criar mesmo assim",
        // então este clique é a confirmação explícita.
        force: existingLead.value ? true : undefined,
      });
      emit('created', lead);
      // FU-15: abre a ficha do lead criado (o relato do telefonema vai na hora)
      if (lead?.id) store.dispatch('leads/select', lead.id);
      emit('close');
    } catch (error) {
      const existing = error?.response?.data?.existing;
      if (error?.response?.status === 409 && existing) {
        // gate do servidor (cobre corrida em que o blur não rodou a tempo)
        existingLead.value = existing;
      } else {
        useAlert(t('RAMON.FUNIL.NEW.CREATE_ERROR'));
      }
    }
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div :class="FUNDO_JANELA" @click.self="onBackdrop">
    <div class="!w-96" :class="JANELA">
      <h2 :class="TITULO_JANELA">
        {{ $t('RAMON.FUNIL.NEW_LEAD') }}
      </h2>

      <div class="flex flex-col gap-3">
        <label :class="ROTULO">
          {{ $t('RAMON.FUNIL.LEAD_NAME') }}
          <input
            ref="nameInput"
            v-model="name"
            data-testid="new-lead-name"
            :class="CAMPO"
          />
        </label>

        <label :class="ROTULO">
          {{ $t('RAMON.FUNIL.LEAD_PHONE') }}
          <input
            v-model="phone"
            data-testid="new-lead-phone"
            class="font-mono"
            :class="CAMPO"
            @blur="onPhoneBlur"
          />
        </label>
        <div
          v-if="existingLead"
          data-testid="new-lead-dedup"
          class="flex items-center justify-between gap-2"
          :class="[AVISO, TOM.amber]"
        >
          <span>{{
            $t('RAMON.FUNIL.NEW.DEDUP', {
              name: existingLead.name,
              stage: existingStageName,
            })
          }}</span>
          <button
            type="button"
            data-testid="new-lead-open-existing"
            class="shrink-0 font-medium"
            :class="LINK"
            @click="openExisting"
          >
            {{ $t('RAMON.FUNIL.NEW.OPEN_EXISTING') }}
          </button>
        </div>

        <label :class="ROTULO">
          {{ $t('RAMON.FUNIL.NEW.THESIS') }}
          <select
            v-model="thesisId"
            data-testid="new-lead-thesis"
            :class="SELECT"
          >
            <option :value="null">{{ $t('RAMON.FUNIL.NEW.NO_THESIS') }}</option>
            <option v-for="th in theses" :key="th.id" :value="th.id">
              {{ th.name }}
            </option>
          </select>
        </label>

        <label :class="ROTULO">
          {{ $t('RAMON.FUNIL.NEW.SOURCE') }}
          <input
            v-model="source"
            list="new-lead-sources"
            data-testid="new-lead-source"
            :class="CAMPO"
          />
        </label>
        <datalist id="new-lead-sources">
          <option v-for="s in sources" :key="s" :value="s" />
        </datalist>

        <label :class="ROTULO">
          {{ $t('RAMON.FUNIL.NEW.CHANNEL') }}
          <select
            v-model="channel"
            data-testid="new-lead-channel"
            :class="SELECT"
          >
            <option value="">
              {{ $t('RAMON.FUNIL.NEW.CHANNEL_PLACEHOLDER') }}
            </option>
            <option v-for="c in channels" :key="c.key" :value="c.key">
              {{ c.label }}
            </option>
          </select>
        </label>

        <div class="flex gap-3">
          <div class="flex-1 min-w-0">
            <label :class="ROTULO">
              {{ $t('RAMON.FUNIL.NEW.VALUE') }}
              <input
                v-model="value"
                data-testid="new-lead-value"
                type="text"
                inputmode="decimal"
                :placeholder="$t('RAMON.VALOR_EXEMPLO')"
                class="font-mono"
                :class="[CAMPO, bordaDoValor(value)]"
              />
            </label>
            <ErroValor
              data-testid="new-lead-value-erro"
              class="block mt-1"
              :valor="value"
            />
          </div>
          <label class="flex-1 min-w-0" :class="ROTULO">
            {{ $t('RAMON.FUNIL.PRIORITY') }}
            <select
              v-model="priority"
              data-testid="new-lead-priority"
              :class="SELECT"
            >
              <option :value="null">—</option>
              <option v-for="p in PRIORIDADES" :key="p" :value="p">
                {{ $t(chavePrioridade(p)) }}
              </option>
            </select>
          </label>
        </div>
      </div>

      <div :class="RODAPE_JANELA">
        <Button
          sm
          faded
          slate
          :label="$t('RAMON.FUNIL.CANCEL')"
          @click="emit('close')"
        />
        <Button
          data-testid="new-lead-save"
          sm
          :label="
            existingLead
              ? $t('RAMON.FUNIL.NEW.CREATE_ANYWAY')
              : $t('RAMON.FUNIL.SAVE')
          "
          :is-loading="submitting"
          :disabled="
            !name.trim() || submitting || !stages.length || isValueInvalid
          "
          @click="submit"
        />
      </div>
    </div>
  </div>
</template>
