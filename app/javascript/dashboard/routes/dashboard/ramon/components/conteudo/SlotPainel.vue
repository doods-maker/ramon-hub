<script setup>
// Painel lateral de um horário do calendário: o editor ajusta tema/tese/formato/roteiro,
// aprova o roteiro e marca como gravado; a advogada só lê.
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonCalendarioAPI from 'dashboard/api/ramonCalendario';
import {
  CAMPO,
  ROTULO,
  SECAO,
  SELECT,
  TEXTAREA,
  TITULO,
} from '../../helpers/ui';

const props = defineProps({
  slot: { type: Object, required: true },
  podeEditar: { type: Boolean, default: false },
});
const emit = defineEmits(['changed', 'close']);

const { t } = useI18n();
const FORMATOS = ['carrossel', 'estatico', 'reel', 'trial_reel'];
const ocupado = ref(false);
const form = ref({});
watch(
  () => props.slot,
  s => {
    form.value = {
      tema: s.tema || '',
      tese: s.tese || '',
      formato: s.formato,
      roteiro: s.roteiro || '',
    };
  },
  { immediate: true }
);

const quando = computed(() =>
  new Date(props.slot.inicio).toLocaleString('pt-BR', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  })
);
const formato = f => t(`RAMON.CALENDARIO.FORMATO.${f.toUpperCase()}`);
const semRoteiro = computed(() => !form.value.roteiro.trim());

const rodar = async acao => {
  ocupado.value = true;
  try {
    const { data } = await acao();
    emit('changed', data);
  } catch (e) {
    useAlert(e?.response?.data?.error || t('RAMON.CALENDARIO.ERRO'));
  } finally {
    ocupado.value = false;
  }
};

const salvar = () =>
  rodar(() => RamonCalendarioAPI.atualizar(props.slot.id, form.value));
// Aprova o que está na tela: salva antes se o roteiro foi mexido.
const aprovar = () =>
  rodar(async () => {
    if (form.value.roteiro !== (props.slot.roteiro || '')) {
      await RamonCalendarioAPI.atualizar(props.slot.id, form.value);
    }
    return RamonCalendarioAPI.aprovarRoteiro(props.slot.id);
  });
const gravar = () =>
  rodar(() =>
    RamonCalendarioAPI.marcarGravado(props.slot.id, !props.slot.gravado)
  );
</script>

<template>
  <aside
    class="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col gap-4 overflow-y-auto border-l border-n-weak bg-n-solid-2 p-6 shadow-xl"
  >
    <header class="flex items-start justify-between gap-2">
      <div>
        <h2 class="text-lg font-semibold leading-snug text-n-slate-12">
          {{ slot.tema || formato(slot.formato) }}
        </h2>
        <p class="text-xs capitalize text-n-slate-10">{{ quando }}</p>
      </div>
      <Button ghost slate sm icon="i-lucide-x" @click="emit('close')" />
    </header>

    <template v-if="podeEditar">
      <label :class="ROTULO">
        {{ t('RAMON.CALENDARIO.TEMA') }}
        <input v-model="form.tema" data-testid="tema" :class="CAMPO" />
      </label>
      <label :class="ROTULO">
        {{ t('RAMON.CALENDARIO.TESE') }}
        <input v-model="form.tese" data-testid="tese" :class="CAMPO" />
      </label>
      <label :class="ROTULO">
        {{ t('RAMON.CALENDARIO.FORMATO_ROTULO') }}
        <select v-model="form.formato" data-testid="formato" :class="SELECT">
          <option v-for="f in FORMATOS" :key="f" :value="f">
            {{ formato(f) }}
          </option>
        </select>
      </label>
      <label :class="ROTULO">
        {{ t('RAMON.CALENDARIO.ROTEIRO') }}
        <textarea
          v-model="form.roteiro"
          data-testid="roteiro"
          rows="12"
          :class="TEXTAREA"
        />
      </label>
      <div :class="SECAO" class="flex flex-wrap gap-2">
        <Button
          data-testid="salvar-slot"
          blue
          :disabled="ocupado"
          :label="t('RAMON.CALENDARIO.SALVAR')"
          @click="salvar"
        />
        <Button
          data-testid="aprovar-roteiro"
          teal
          :disabled="ocupado || semRoteiro || slot.roteiro_aprovado"
          :label="t('RAMON.CALENDARIO.APROVAR_ROTEIRO')"
          @click="aprovar"
        />
        <Button
          data-testid="marcar-gravado"
          slate
          faded
          :disabled="ocupado"
          :label="
            slot.gravado
              ? t('RAMON.CALENDARIO.DESMARCAR_GRAVADO')
              : t('RAMON.CALENDARIO.MARCAR_GRAVADO')
          "
          @click="gravar"
        />
      </div>
    </template>

    <dl v-else class="flex flex-col gap-3 text-sm">
      <div>
        <dt :class="TITULO">{{ t('RAMON.CALENDARIO.FORMATO_ROTULO') }}</dt>
        <dd class="mt-0.5 text-n-slate-12">{{ formato(slot.formato) }}</dd>
      </div>
      <div>
        <dt :class="TITULO">{{ t('RAMON.CALENDARIO.TEMA') }}</dt>
        <dd class="mt-0.5 text-n-slate-12">{{ slot.tema }}</dd>
      </div>
      <div>
        <dt :class="TITULO">{{ t('RAMON.CALENDARIO.TESE') }}</dt>
        <dd class="mt-0.5 text-n-slate-12">{{ slot.tese }}</dd>
      </div>
      <div>
        <dt :class="TITULO">{{ t('RAMON.CALENDARIO.ROTEIRO') }}</dt>
        <dd class="mt-0.5 whitespace-pre-line text-n-slate-12">
          {{ slot.roteiro }}
        </dd>
      </div>
    </dl>
  </aside>
</template>
