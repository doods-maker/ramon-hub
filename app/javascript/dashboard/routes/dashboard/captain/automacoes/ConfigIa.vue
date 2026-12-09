<script setup>
// Passos de IA: perguntar (sim/não), rascunho escrito pela IA, rodar uma skill do Captain.
// Assistentes e skills vêm das APIs do Captain (enterprise); sem elas, aviso e nada quebra.
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useUltimoPedido } from 'dashboard/routes/dashboard/ramon/composables/useUltimoPedido';
import { useI18n } from 'vue-i18n';
import CaptainAssistantAPI from 'dashboard/api/captain/assistant';
import CaptainScenariosAPI from 'dashboard/api/captain/scenarios';
import {
  AVISO,
  CAMPO,
  ROTULO_CAMPO,
  SELECT,
  TOM,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import CampoTexto from './CampoTexto.vue';

const props = defineProps({
  tipo: { type: String, required: true },
  config: { type: Object, required: true },
});
const emit = defineEmits(['update:config']);
const K = 'CAPTAIN_RAMON.FLUXOS.PAINEL';
const { t } = useI18n();
const assistentes = ref([]);
const skills = ref([]);
const semCaptain = ref(false);

const muda = (chave, valor) =>
  emit('update:config', { ...props.config, [chave]: valor });
const numeroOuNada = v => (v === '' ? null : Number(v));

// descarta resposta velha (troca rápida de assistente ou componente desmontado)
const pedidos = useUltimoPedido();
const carregarSkills = async id => {
  const vale = pedidos.novo();
  skills.value = [];
  if (!id) return;
  try {
    const { data } = await CaptainScenariosAPI.get({ assistantId: id });
    if (!vale()) return;
    // o index devolve ligadas e desligadas; skill desligada falha no fluxo
    skills.value = (data.payload || []).filter(s => s.enabled);
  } catch {
    if (vale()) semCaptain.value = true;
  }
};

const trocaAssistente = id => {
  emit('update:config', { ...props.config, assistente_id: id, skill_id: null });
  carregarSkills(id);
};

onMounted(async () => {
  if (props.tipo !== 'rodar_skill') return;
  try {
    const { data } = await CaptainAssistantAPI.get();
    assistentes.value = data.payload || [];
  } catch {
    semCaptain.value = true;
    return;
  }
  carregarSkills(props.config.assistente_id);
});
// desmontou: a resposta que ainda chegar é velha
onBeforeUnmount(() => {
  pedidos.descartar();
});
</script>

<template>
  <div class="flex flex-col gap-4">
    <template v-if="tipo === 'perguntar_ia'">
      <CampoTexto
        :rotulo="t(`${K}.PERGUNTA`)"
        :linhas="2"
        :model-value="config.pergunta || ''"
        @update:model-value="v => muda('pergunta', v)"
      />
      <p class="text-xs text-n-slate-10">{{ t(`${K}.PERGUNTA_AJUDA`) }}</p>
    </template>

    <template v-else-if="tipo === 'rascunho_ia'">
      <CampoTexto
        :rotulo="t(`${K}.INSTRUCAO`)"
        :model-value="config.instrucao || ''"
        @update:model-value="v => muda('instrucao', v)"
      />
      <p class="text-xs text-n-slate-10">{{ t(`${K}.INSTRUCAO_AJUDA`) }}</p>
      <label :class="ROTULO_CAMPO">
        {{ t(`${K}.ONDE_RASCUNHO`) }}
        <select
          data-testid="ia-onde"
          :class="SELECT"
          :value="config.onde || ''"
          @change="muda('onde', $event.target.value || undefined)"
        >
          <option value="">{{ t(`${K}.ONDE_CONVERSA`) }}</option>
          <option value="notas_do_lead">{{ t(`${K}.ONDE_NOTAS`) }}</option>
        </select>
      </label>
      <label :class="ROTULO_CAMPO">
        {{ t(`${K}.TITULO_RASCUNHO`) }}
        <input
          data-testid="ia-titulo"
          :class="CAMPO"
          :value="config.titulo || ''"
          @input="muda('titulo', $event.target.value || undefined)"
        />
      </label>
      <CampoTexto
        data-testid="ia-reserva"
        :rotulo="t(`${K}.RESERVA_IA`)"
        :linhas="2"
        :model-value="config.reserva || ''"
        @update:model-value="v => muda('reserva', v || undefined)"
      />
      <p class="text-xs text-n-slate-10">{{ t(`${K}.RESERVA_IA_AJUDA`) }}</p>
    </template>

    <template v-else>
      <p
        v-if="semCaptain"
        data-testid="ia-sem-captain"
        :class="[AVISO, TOM.ruby]"
      >
        {{ t(`${K}.SEM_CAPTAIN`) }}
      </p>
      <label :class="ROTULO_CAMPO">
        {{ t(`${K}.ASSISTENTE`) }}
        <select
          data-testid="ia-assistente"
          :class="SELECT"
          :value="config.assistente_id ?? ''"
          @change="trocaAssistente(numeroOuNada($event.target.value))"
        >
          <option value="" disabled>{{ t(`${K}.ESCOLHA`) }}</option>
          <option v-for="a in assistentes" :key="a.id" :value="a.id">
            {{ a.name }}
          </option>
        </select>
      </label>
      <label :class="ROTULO_CAMPO">
        {{ t(`${K}.SKILL`) }}
        <select
          data-testid="ia-skill"
          :class="SELECT"
          :disabled="!config.assistente_id"
          :value="config.skill_id ?? ''"
          @change="muda('skill_id', numeroOuNada($event.target.value))"
        >
          <option value="" disabled>{{ t(`${K}.ESCOLHA`) }}</option>
          <option v-for="s in skills" :key="s.id" :value="s.id">
            {{ s.title }}
          </option>
        </select>
      </label>
      <CampoTexto
        :rotulo="t(`${K}.INSTRUCAO_SKILL`)"
        :linhas="2"
        :model-value="config.instrucao || ''"
        @update:model-value="v => muda('instrucao', v)"
      />
      <p class="text-xs text-n-slate-10">{{ t(`${K}.SKILL_AJUDA`) }}</p>
    </template>
  </div>
</template>
