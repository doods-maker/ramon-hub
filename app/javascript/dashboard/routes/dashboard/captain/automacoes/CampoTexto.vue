<script setup>
// Texto com variáveis clicáveis (mockup .vars): insere {chave} onde está o cursor.
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  CHIP_20,
  FOCO_ANEL,
  ROTULO_CAMPO,
  TEXTAREA,
  TEXTO_META,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { VARIAVEIS } from './fluxo';

const props = defineProps({
  modelValue: { type: String, default: '' },
  rotulo: { type: String, required: true },
  linhas: { type: Number, default: 4 },
  grande: { type: Boolean, default: false }, // textarea de 172
  invalido: { type: Boolean, default: false },
  idAjuda: { type: String, default: undefined },
});
const emit = defineEmits(['update:modelValue']);
const { t } = useI18n();
const area = ref(null);
// as 5 do mockup; o resto atrás do +N
const PRINCIPAIS = ['nome', 'nome_completo', 'responsavel', 'tese', 'etapa'];
const verTodas = ref(false);
const fichas = computed(() =>
  (verTodas.value
    ? [...PRINCIPAIS, ...VARIAVEIS.filter(v => !PRINCIPAIS.includes(v))]
    : PRINCIPAIS
  ).map(v => ({ v, texto: `{${v}}` }))
);
const restantes = VARIAVEIS.length - PRINCIPAIS.length;

const inserir = token => {
  const el = area.value;
  const valor = props.modelValue || '';
  const inicio = el.selectionStart ?? valor.length;
  const fim = el.selectionEnd ?? valor.length;
  emit('update:modelValue', valor.slice(0, inicio) + token + valor.slice(fim));
};
</script>

<template>
  <div>
    <label :class="ROTULO_CAMPO">
      {{ rotulo }}
      <textarea
        ref="area"
        :class="[
          TEXTAREA,
          grande ? 'h-[172px] resize-none' : '',
          invalido ? '!outline-[rgb(var(--ramon-perigo-texto))]' : '',
        ]"
        :rows="linhas"
        :value="modelValue"
        :aria-invalid="invalido || undefined"
        :aria-describedby="invalido ? idAjuda : undefined"
        @input="emit('update:modelValue', $event.target.value)"
      />
    </label>
    <p :class="TEXTO_META" class="mt-2 text-n-slate-10">
      {{ t('CAPTAIN_RAMON.FLUXOS.PAINEL.VARIAVEIS_AJUDA') }}
    </p>
    <div class="mt-1.5 flex flex-wrap gap-1.5">
      <button
        v-for="ficha in fichas"
        :key="ficha.v"
        type="button"
        :data-testid="`var-${ficha.v}`"
        :class="[CHIP_20, FOCO_ANEL]"
        class="bg-n-sunken font-mono font-normal text-n-slate-11 hover:bg-n-selected hover:text-n-slate-12"
        @click="inserir(ficha.texto)"
      >
        {{ ficha.texto }}
      </button>
      <button
        v-if="!verTodas"
        type="button"
        data-testid="mais-variaveis"
        :class="[CHIP_20, FOCO_ANEL]"
        class="bg-n-sunken text-n-slate-11 hover:bg-n-selected hover:text-n-slate-12"
        @click="verTodas = true"
      >
        {{ t('CAPTAIN_RAMON.FLUXOS.PAINEL.MAIS_VARIAVEIS', { n: restantes }) }}
      </button>
    </div>
  </div>
</template>
