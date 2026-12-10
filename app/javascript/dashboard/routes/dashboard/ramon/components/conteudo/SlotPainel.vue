<script setup>
// Painel lateral de um horário do calendário: o editor ajusta tema/tese/formato/roteiro,
// aprova o roteiro e marca como gravado; a advogada só lê.
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { onKeyStroke } from '@vueuse/core';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonCalendarioAPI from 'dashboard/api/ramonCalendario';
import {
  CAMPO,
  CHIP,
  ROTULO,
  SECAO,
  SELECT,
  TEXTAREA,
  TITULO,
  TOM,
} from '../../helpers/ui';
import { mensagemErro } from '../../helpers/erro';
import { rotuloFormato } from '../../helpers/calendario';

const props = defineProps({
  horario: { type: Object, required: true },
  formatos: { type: Array, default: () => [] },
  podeEditar: { type: Boolean, default: false },
});
const emit = defineEmits(['changed', 'close']);

const { t } = useI18n();
onKeyStroke('Escape', () => emit('close'));
const ocupado = ref(false);
const form = ref({});
// Só reinicia ao trocar de horário: recarregar o mesmo (depois de salvar) não apaga o que está sendo digitado.
watch(
  () => props.horario.id,
  () => {
    const h = props.horario;
    form.value = {
      tema: h.tema || '',
      tese: h.tese || '',
      formato: h.formato,
      roteiro: h.roteiro || '',
    };
  },
  { immediate: true }
);

const quando = computed(() => {
  const texto = new Date(props.horario.inicio).toLocaleString('pt-BR', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
});
const formato = f => rotuloFormato(t, f);
const semRoteiro = computed(() => !form.value.roteiro.trim());

const rodar = async acao => {
  ocupado.value = true;
  try {
    const { data } = await acao();
    emit('changed', data);
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.CALENDARIO.ERRO')));
    // 409: o roteiro mudou no servidor; recarrega para a gaveta mostrar o texto novo.
    if (e.response?.status === 409) emit('changed');
  } finally {
    ocupado.value = false;
  }
};

const salvar = () =>
  rodar(() => RamonCalendarioAPI.atualizar(props.horario.id, form.value));
// Aprova o que está na tela: salva antes se o roteiro foi mexido.
const aprovar = () =>
  rodar(async () => {
    if (form.value.roteiro !== (props.horario.roteiro || '')) {
      await RamonCalendarioAPI.atualizar(props.horario.id, form.value);
    }
    return RamonCalendarioAPI.aprovarRoteiro(
      props.horario.id,
      form.value.roteiro
    );
  });
const gravar = () =>
  rodar(() =>
    RamonCalendarioAPI.marcarGravado(props.horario.id, !props.horario.gravado)
  );
</script>

<template>
  <aside
    class="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl max-sm:[&_input]:text-base max-sm:[&_select]:text-base max-sm:[&_textarea]:text-base flex-col gap-4 overflow-y-auto border-l border-n-weak bg-n-solid-2 p-6 shadow-xl [&>*]:shrink-0"
  >
    <header class="flex items-start justify-between gap-2">
      <div>
        <h2 class="text-base font-semibold leading-snug text-n-slate-12">
          {{ horario.tema || formato(horario.formato) }}
        </h2>
        <p class="text-xs text-n-slate-10">{{ quando }}</p>
        <span
          v-if="horario.editado"
          data-testid="editado"
          :class="[CHIP, TOM.amber]"
          class="mt-1"
        >
          {{ t('RAMON.CALENDARIO.EDITADO') }}
        </span>
      </div>
      <Button
        v-tooltip.top="$t('RAMON.LEAD_PANEL.CLOSE')"
        :aria-label="$t('RAMON.LEAD_PANEL.CLOSE')"
        ghost
        slate
        sm
        icon="i-lucide-x"
        @click="emit('close')"
      />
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
          <option v-for="f in formatos" :key="f" :value="f">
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
          slate
          faded
          :disabled="ocupado || semRoteiro || horario.roteiro_aprovado"
          :label="t('RAMON.CALENDARIO.APROVAR_ROTEIRO')"
          @click="aprovar"
        />
        <Button
          data-testid="marcar-gravado"
          slate
          faded
          :disabled="ocupado"
          :label="
            horario.gravado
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
        <dd class="mt-0.5 text-n-slate-12">{{ formato(horario.formato) }}</dd>
      </div>
      <div>
        <dt :class="TITULO">{{ t('RAMON.CALENDARIO.TEMA') }}</dt>
        <dd class="mt-0.5 text-n-slate-12">{{ horario.tema }}</dd>
      </div>
      <div>
        <dt :class="TITULO">{{ t('RAMON.CALENDARIO.TESE') }}</dt>
        <dd class="mt-0.5 text-n-slate-12">{{ horario.tese }}</dd>
      </div>
      <div>
        <dt :class="TITULO">{{ t('RAMON.CALENDARIO.ROTEIRO') }}</dt>
        <dd class="mt-0.5 whitespace-pre-line text-n-slate-12">
          {{ horario.roteiro }}
        </dd>
      </div>
    </dl>
    <slot />
  </aside>
</template>
