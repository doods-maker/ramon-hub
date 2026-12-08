<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useConversationLabels } from 'dashboard/composables/useConversationLabels';
import { useFlashRemoto } from '../../composables/useFlashRemoto';
import LinhaDado from './LinhaDado.vue';
import SecaoRecolhivel from './SecaoRecolhivel.vue';
import { dataCurta } from '../../helpers/dataLocal';
import { prescriptionInfo } from '../../helpers/prescription';
import { semEtiquetasDoLead } from '../../helpers/leadNaConversa';
import { CHIP_TAG, CONTROLE_NU, FOCO_ANEL, ITEM_POP } from '../../helpers/ui';

const props = defineProps({
  lead: { type: Object, required: true },
  inConversation: { type: Boolean, default: false },
});
// Seção CASO do painel do lead: Tese, DCB, Origem, Etiquetas (só na conversa) e Contato desde.
// Tese/DCB/Origem gravam por leads/update (mesmo try/catch do Resumo de antes).
// Etiquetas gravam SÓ por add/remove do useConversationLabels (uma por vez): a lista
// visível não tem fase-*/tese-*, e regravá-la apagaria as que movem o funil (A11).
defineOptions({ name: 'SecaoCaso' });
const { t } = useI18n();
const store = useStore();
const theses = useMapGetter('theses/getTheses');
const channels = useMapGetter('leadConfig/getChannels');
const getContact = useMapGetter('contacts/getContact');
const { accountLabels, savedLabels, activeLabels, onUpdateLabels } =
  useConversationLabels();

const salvar = async payload => {
  try {
    await store.dispatch('leads/update', { id: props.lead.id, ...payload });
  } catch (e) {
    useAlert(t('RAMON.FUNIL.SAVE_ERROR'));
  }
};
const salvarSelect = (key, raw, numerico = true) => {
  const val = raw === '' ? null : raw;
  salvar({ [key]: numerico && val != null ? Number(val) : val });
};

const sangrando = computed(
  () => prescriptionInfo(props.lead)?.lostInstallments > 0
);

const teseAtivas = computed(() => (theses.value || []).filter(x => x.active));
const teseFora = computed(
  () =>
    props.lead?.thesis_id &&
    !teseAtivas.value.some(x => x.id === props.lead.thesis_id)
);
const comTese = computed(() => Boolean(props.lead?.thesis_id));

const origem = computed(() => {
  const canal = (channels.value || []).find(c => c.key === props.lead?.channel);
  return [canal?.label || props.lead?.channel, props.lead?.source]
    .filter(Boolean)
    .join(' · ');
});

const visiveis = computed(() =>
  accountLabels.value.filter(
    l => semEtiquetasDoLead([l.title], props.lead).length
  )
);
const chips = computed(() =>
  semEtiquetasDoLead(savedLabels.value, props.lead).map(title => ({
    title,
    color: accountLabels.value.find(l => l.title === title)?.color,
  }))
);
// Etiquetas piscam quando a lista muda por fora; só os chips novos entram, em cascata.
const { piscando } = useFlashRemoto(
  { etiquetas: () => savedLabels.value },
  () => props.lead?.id
);
const novos = ref([]);
watch(savedLabels, (atual, antes = []) => {
  novos.value = atual.filter(x => !antes.includes(x));
});
const atrasoChip = title => ({
  animationDelay: `calc(${novos.value.indexOf(title)} * var(--ramon-stagger))`,
});
const marcada = title => savedLabels.value.includes(title);
// Uma gravação por vez: dois cliques rápidos reenviariam a lista velha (fase-* antiga).
// Parte de activeLabels (com fase-*/tese-*), igual ao add/remove do composable, que não
// devolve a promessa e por isso não dá para esperar.
const gravando = ref(false);
const alternar = async label => {
  if (gravando.value) return;
  gravando.value = true;
  try {
    const atuais = activeLabels.value.map(l => l.title);
    await onUpdateLabels(
      marcada(label.title)
        ? atuais.filter(x => x !== label.title)
        : [...atuais, label.title]
    );
  } catch (e) {
    useAlert(t('RAMON.FUNIL.SAVE_ERROR'));
  } finally {
    gravando.value = false;
  }
};

const contato = computed(() => getContact.value?.(props.lead?.contact_id));
const contatoDesde = computed(() => dataCurta(contato.value?.created_at));
onMounted(() => {
  if (props.inConversation && props.lead?.contact_id && !contato.value?.id) {
    store.dispatch('contacts/show', { id: props.lead.contact_id });
  }
});

// anel no envoltório: o controle nativo é transparente (opacity-0) e o anel dele não aparece
const ANEL_ENVOLTORIO =
  'rounded-sm has-[:focus-visible]:ring-[1.5px] has-[:focus-visible]:ring-n-brand';
</script>

<template>
  <SecaoRecolhivel
    data-testid="secao-caso"
    :titulo="t('RAMON.LEAD_PANEL.SECAO.CASO')"
  >
    <LinhaDado
      data-testid="lead-row-tese"
      icone="i-lucide-scale"
      :rotulo="t('RAMON.LEAD_PANEL.LINHA.TESE')"
      :vazio="!comTese"
      seta
    >
      <select
        data-testid="field-thesis"
        :value="lead.thesis_id ?? ''"
        :aria-label="t('RAMON.LEAD_PANEL.LINHA.TESE')"
        class="cursor-pointer"
        :class="[CONTROLE_NU, FOCO_ANEL]"
        @change="e => salvarSelect('thesis_id', e.target.value)"
      >
        <option value="">{{ t('RAMON.LEAD_PANEL.VAZIO.TESE') }}</option>
        <!-- tese inativa (ou lista ainda não carregada): mostra a do lead -->
        <option v-if="teseFora" :value="lead.thesis_id">
          {{ lead.thesis_name }}
        </option>
        <option v-for="th in teseAtivas" :key="th.id" :value="th.id">
          {{ th.name }}
        </option>
      </select>
    </LinhaDado>
    <p
      v-if="!comTese"
      data-testid="no-thesis-hint"
      class="px-3 text-xs leading-4 text-n-slate-10"
    >
      {{ t('RAMON.DRAWER.NO_THESIS_HINT') }}
    </p>

    <LinhaDado
      data-testid="lead-row-dcb"
      icone="i-lucide-calendar-x"
      :rotulo="t('RAMON.LEAD_PANEL.LINHA.DCB')"
      :vazio="!lead.dcb_em"
      seta
    >
      <span
        class="relative flex min-w-0 flex-1"
        :class="lead.dcb_em ? '' : ANEL_ENVOLTORIO"
      >
        <!-- sem DCB: o texto cinza aparece e o campo nativo fica transparente por cima -->
        <span v-if="!lead.dcb_em" class="truncate">
          {{ t('RAMON.LEAD_PANEL.VAZIO.DCB') }}
        </span>
        <input
          data-testid="field-dcb-em"
          type="date"
          :value="lead.dcb_em || ''"
          :aria-label="t('RAMON.LEAD_PANEL.LINHA.DCB')"
          class="cursor-pointer font-mono"
          :class="[
            CONTROLE_NU,
            FOCO_ANEL,
            sangrando ? '!text-n-ruby-11' : '',
            lead.dcb_em ? '' : 'absolute inset-0 size-full opacity-0',
          ]"
          @click="e => !lead.dcb_em && e.target.showPicker?.()"
          @change="e => salvar({ dcb_em: e.target.value || null })"
        />
      </span>
    </LinhaDado>

    <LinhaDado
      data-testid="lead-row-origem"
      icone="i-lucide-megaphone"
      :rotulo="t('RAMON.LEAD_PANEL.LINHA.ORIGEM')"
      :vazio="!origem"
      seta
    >
      <span
        data-testid="lead-origem-texto"
        class="relative block min-w-0 flex-1 truncate"
        :class="ANEL_ENVOLTORIO"
      >
        {{ origem || t('RAMON.LEAD_PANEL.VAZIO.ORIGEM') }}
        <!-- troca o canal da captação; transparente sobre o valor -->
        <select
          data-testid="field-channel"
          :value="lead.channel ?? ''"
          :aria-label="t('RAMON.LEAD_PANEL.LINHA.ORIGEM')"
          class="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
          :class="FOCO_ANEL"
          @change="e => salvarSelect('channel', e.target.value, false)"
        >
          <option value="">{{ t('RAMON.LEAD_PANEL.VAZIO.ORIGEM') }}</option>
          <option v-for="c in channels" :key="c.key" :value="c.key">
            {{ c.label }}
          </option>
        </select>
      </span>
    </LinhaDado>

    <LinhaDado
      v-if="inConversation"
      data-testid="lead-row-etiquetas"
      :class="{ 'ramon-flash': piscando('etiquetas') }"
      icone="i-lucide-tag"
      :rotulo="t('RAMON.LEAD_PANEL.LINHA.ETIQUETAS')"
      :vazio="!chips.length"
      alta
    >
      <span
        v-for="c in chips"
        :key="c.title"
        data-testid="lead-chip-etiqueta"
        :class="[
          CHIP_TAG,
          piscando('etiquetas') &&
            novos.includes(c.title) &&
            'ramon-entra-chip',
        ]"
        :style="{
          '--stage': c.color,
          ...(novos.includes(c.title) && atrasoChip(c.title)),
        }"
      >
        <span
          class="ramon-stage-dot size-1.5 shrink-0 rounded-full"
          aria-hidden="true"
        />
        {{ c.title }}
      </span>
      <span v-if="!chips.length">
        {{ t('RAMON.LEAD_PANEL.VAZIO.ETIQUETAS') }}
      </span>
      <!-- sem .stop: o clique sobe até a linha, que é quem abre o popover -->
      <button
        type="button"
        data-testid="lead-etiqueta-mais"
        :aria-label="t('RAMON.LEAD_PANEL.ETIQUETA_ADICIONAR')"
        tabindex="-1"
        class="grid size-5 shrink-0 place-items-center rounded-md hover:bg-n-hover"
        :class="FOCO_ANEL"
      >
        <span class="i-lucide-plus size-3" aria-hidden="true" />
      </button>
      <template #menu>
        <div role="presentation" class="max-h-72 overflow-y-auto">
          <button
            v-for="l in visiveis"
            :key="l.title"
            type="button"
            role="menuitemcheckbox"
            :aria-checked="marcada(l.title)"
            :data-testid="`lead-opcao-etiqueta-${l.title}`"
            :class="ITEM_POP"
            @click="alternar(l)"
          >
            <span
              class="ramon-stage-dot size-2 shrink-0 self-center rounded-full"
              :style="{ '--stage': l.color }"
              aria-hidden="true"
            />
            <span class="min-w-0 flex-1 truncate">{{ l.title }}</span>
            <span
              v-if="marcada(l.title)"
              class="i-lucide-check size-4 shrink-0"
              aria-hidden="true"
            />
          </button>
        </div>
      </template>
    </LinhaDado>

    <LinhaDado
      data-testid="lead-row-contato-desde"
      icone="i-lucide-hourglass"
      :rotulo="t('RAMON.LEAD_PANEL.LINHA.CONTATO_DESDE')"
      :vazio="!contatoDesde"
    >
      {{ contatoDesde || '—' }}
    </LinhaDado>
  </SecaoRecolhivel>
</template>
