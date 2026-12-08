<script setup>
// Painel direito do editor (mockup .painel): config do passo selecionado.
// Sempre emite config NOVA (o editor troca no node do Vue Flow).
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useMapGetter } from 'dashboard/composables/store';
import Button from 'dashboard/components-next/button/Button.vue';
import {
  AJUDA_CAMPO,
  CAMPO,
  RAIO_BOLHA,
  ROTULO_CAMPO,
  SELECT,
  TEXTO_META,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import {
  PAPEIS,
  PASSOS,
  TIPOS_ATIVIDADE,
  TIPOS_TAREFA,
  UNIDADES,
  chaveDoTipo,
  corDoPasso,
  COR_PASSO,
  iconeDoPasso,
  rotinasPara,
} from './fluxo';
import CampoTexto from './CampoTexto.vue';
import ConfigAcoesChatwoot from './ConfigAcoesChatwoot.vue';
import ConfigCasos from './ConfigCasos.vue';
import ConfigAdvbox from './ConfigAdvbox.vue';
import ConfigCondicoes from './ConfigCondicoes.vue';
import ConfigGatilho from './ConfigGatilho.vue';
import LimitePorDia from './LimitePorDia.vue';
import ConfigIa from './ConfigIa.vue';
import JanelaHorario from './JanelaHorario.vue';
import ListaMarcar from './ListaMarcar.vue';

const props = defineProps({
  no: { type: Object, required: true },
  erros: { type: Array, default: () => [] },
  alvo: { type: String, default: 'lead' }, // B5: o alvo do gatilho do fluxo
  camposComErro: { type: Set, default: () => new Set() }, // params.campo dos FALTA do nó
  publicado: { type: Boolean, default: false }, // o fluxo tem versão publicada
  limite: { type: Object, default: null }, // { limite, hoje } do fluxo (só o gatilho mostra)
});
const emit = defineEmits([
  'update:config',
  'update:limite',
  'duplicar',
  'excluir',
  'fechar',
]);
const K = 'CAPTAIN_RAMON.FLUXOS';
const { t } = useI18n();
const etapas = useMapGetter('leadConfig/getStages');
const pessoas = useMapGetter('agents/getAgents');

const rotinas = computed(() => rotinasPara(props.alvo)); // B5: só as do alvo do gatilho
const tipo = computed(() => props.no.data.tipo);
const config = computed(() => props.no.data.config || {});
const info = computed(() => PASSOS[tipo.value] || PASSOS.parar);
const gatilho = computed(() => tipo.value === 'gatilho');
const icone = computed(() => iconeDoPasso(tipo.value, config.value));
const corIcone = computed(() => {
  const cor = corDoPasso(tipo.value, config.value);
  return cor === 'ia' ? COR_PASSO.ia : ['bg-n-sunken', COR_PASSO[cor]];
});
const numeroDoPasso = computed(() => String(props.no.id).replace(/\D/g, ''));
const invalido = c => props.camposComErro.has(c);
const idAjuda = c => `ajuda-${props.no.id}-${c}`;
const ERRO_CAMPO = '!outline-[rgb(var(--ramon-perigo-texto))]';
const AJUDA_ERRO =
  'flex items-center gap-1 text-[rgb(var(--ramon-perigo-texto))]';
const opcoesPessoas = computed(() =>
  pessoas.value.map(p => ({ id: p.id, nome: p.name }))
);
// esperar: um tempo (do passo anterior), até o horário comercial (B4.2: com a janela do passo), antes da reunião
// (B4.1: conta para trás) ou a partir da criação da conversa (B4.2: um tempo ou o SLA da caixa)
const modoEspera = computed(() => {
  const c = config.value;
  if (c.ate === 'horario_comercial') return 'horario';
  if (c.desde === 'conversa')
    return c.prazo === 'sla_caixa' ? 'sla' : 'conversa';
  return c.antes_de === 'reuniao' ? 'reuniao' : 'tempo';
});
const OPCOES_ESPERA = [
  { modo: 'tempo', rotulo: 'ESPERAR_TEMPO', ajuda: 'ESPERAR_AJUDA' },
  { modo: 'horario', rotulo: 'ESPERAR_HORARIO', ajuda: 'ESPERAR_AJUDA' },
  {
    modo: 'reuniao',
    rotulo: 'ESPERAR_REUNIAO',
    ajuda: 'ESPERAR_REUNIAO_AJUDA',
  },
  {
    modo: 'conversa',
    rotulo: 'ESPERAR_CONVERSA',
    ajuda: 'ESPERAR_CONVERSA_AJUDA',
  },
  { modo: 'sla', rotulo: 'ESPERAR_SLA', ajuda: 'ESPERAR_CONVERSA_AJUDA' },
];
const CONFIG_ESPERA = {
  tempo: { quantidade: 1, unidade: 'dias' },
  horario: { ate: 'horario_comercial' },
  reuniao: { antes_de: 'reuniao', quantidade: 1, unidade: 'horas' },
  conversa: { desde: 'conversa', quantidade: 60, unidade: 'minutos' },
  sla: { desde: 'conversa', prazo: 'sla_caixa' },
};
const ajudaEspera = computed(
  () => OPCOES_ESPERA.find(o => o.modo === modoEspera.value).ajuda
);
const pedeTempo = computed(
  () => !['horario', 'sla'].includes(modoEspera.value)
);
// sino: pessoas marcadas (padrão), Closer e SDR do lead, a conta toda (B4.1), SDR ou gestores, gestores (B4.2)
const PARA_SINO = [
  { valor: '', rotulo: 'PARA_PESSOAS' },
  { valor: 'closer_e_sdr', rotulo: 'PARA_CLOSER_SDR' },
  { valor: 'conta', rotulo: 'PARA_CONTA' },
  { valor: 'sdr_ou_gestores', rotulo: 'PARA_SDR_GESTORES' },
  { valor: 'gestores', rotulo: 'PARA_GESTORES' },
];

const muda = (chave, valor) =>
  emit('update:config', { ...config.value, [chave]: valor });
const numeroOuNada = v => (v === '' ? null : Number(v));
const trocaEspera = modo =>
  emit('update:config', {
    rotulo: config.value.rotulo,
    ...CONFIG_ESPERA[modo],
  });
// opção liga/desliga: desligada some do JSON
const marca = (chave, ligada, valor = true) =>
  muda(chave, ligada ? valor : undefined);
// mover para etapa de perda (PR #216): motivo da lista da conta, "Outro" (texto livre) ou vazio = automático
const motivosPerda = useMapGetter('leadConfig/getLostReasons');
const OUTRO = '__outro';
const outroMotivo = ref(false);
const etapaPerda = computed(
  () => etapas.value.find(e => e.id === config.value.etapa_id)?.is_lost
);
const motivoEscolhido = computed(() => {
  const motivo = config.value.motivo;
  const daLista = motivosPerda.value.some(r => r.name === motivo);
  return outroMotivo.value || (motivo && !daLista) ? OUTRO : motivo || '';
});
const escolheMotivo = valor => {
  outroMotivo.value = valor === OUTRO;
  muda('motivo', outroMotivo.value || !valor ? undefined : valor);
};
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div
      class="flex items-center gap-2.5 border-b border-n-weak py-3 pl-4 pr-3"
    >
      <span
        data-testid="painel-icone"
        class="grid size-8 shrink-0 place-items-center rounded-lg"
        :class="corIcone"
      >
        <i :class="icone" class="size-4" />
      </span>
      <div class="min-w-0 grow">
        <b class="block truncate text-sm font-semibold text-n-slate-12">
          {{ t(`${K}.${chaveDoTipo(tipo, config)}`, tipo) }}
        </b>
        <span :class="TEXTO_META" class="text-n-slate-10">
          {{ t(`${K}.CABECALHO.${tipo}`, tipo) }} ·
          {{ t(`${K}.NO.PASSO_N`, { id: numeroDoPasso }) }}
        </span>
      </div>
      <Button
        data-testid="painel-fechar"
        ghost
        slate
        sm
        icon="i-lucide-x"
        :aria-label="t(`${K}.PAINEL.FECHAR`)"
        @click="emit('fechar')"
      />
    </div>

    <div class="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
      <div
        v-if="erros.length"
        role="alert"
        class="flex gap-2.5 rounded-lg bg-n-ruby-9/10 px-3 py-2.5 text-xs leading-[18px] text-n-slate-12"
      >
        <i
          class="i-lucide-circle-alert mt-px size-4 shrink-0 text-[rgb(var(--ramon-perigo-texto))]"
        />
        <div>
          <span>
            <b class="font-semibold">{{ erros[0] }}</b>
            {{ t(`${K}.PAINEL.${publicado ? 'ERRO_PUBLICAR' : 'ERRO_LIGAR'}`) }}
          </span>
          <p v-for="e in erros.slice(1)" :key="e">{{ e }}</p>
        </div>
      </div>
      <div
        v-if="info.rascunho"
        data-testid="painel-aviso-rascunho"
        class="flex gap-2.5 rounded-lg bg-n-amber-9/15 px-3 py-2.5 text-xs leading-[18px] text-n-slate-12"
      >
        <i
          class="i-lucide-shield-check mt-px size-4 shrink-0 text-[rgb(var(--ramon-atencao-texto))]"
        />
        <span>{{ t(`${K}.PAINEL.AVISO_RASCUNHO`) }}</span>
      </div>

      <label v-if="!gatilho" :class="ROTULO_CAMPO">
        {{ t(`${K}.PAINEL.ROTULO`) }}
        <input
          :class="CAMPO"
          :value="config.rotulo || ''"
          @input="muda('rotulo', $event.target.value)"
        />
      </label>

      <template v-if="gatilho">
        <ConfigGatilho
          :config="config"
          @update:config="c => emit('update:config', c)"
        />
        <template v-if="limite">
          <div class="-mx-4 h-px shrink-0 bg-n-weak" aria-hidden="true" />
          <LimitePorDia
            :limite="limite.limite"
            :hoje="limite.hoje"
            @mudar="v => emit('update:limite', v)"
          />
        </template>
      </template>
      <ConfigCondicoes
        v-else-if="tipo === 'se'"
        :config="config"
        @update:config="c => emit('update:config', c)"
      />
      <ConfigCasos
        v-else-if="tipo === 'escolha'"
        :config="config"
        @update:config="c => emit('update:config', c)"
      />
      <ConfigAcoesChatwoot
        v-else-if="tipo === 'acao_chatwoot'"
        :config="config"
        @update:config="c => emit('update:config', c)"
      />
      <ConfigIa
        v-else-if="
          ['perguntar_ia', 'rascunho_ia', 'rodar_skill'].includes(tipo)
        "
        :key="`${no.id}-${tipo}`"
        :tipo="tipo"
        :config="config"
        @update:config="c => emit('update:config', c)"
      />
      <ConfigAdvbox
        v-else-if="tipo === 'advbox'"
        :key="no.id"
        :config="config"
        @update:config="c => emit('update:config', c)"
      />

      <template v-else-if="tipo === 'nota_privada'">
        <CampoTexto
          :invalido="invalido('texto')"
          :id-ajuda="idAjuda('texto')"
          :rotulo="t(`${K}.PAINEL.TEXTO`)"
          :model-value="config.texto || ''"
          @update:model-value="v => muda('texto', v)"
        />
        <p
          v-if="invalido('texto')"
          :id="idAjuda('texto')"
          :class="[AJUDA_ERRO, TEXTO_META]"
        >
          <i class="i-lucide-circle-alert size-3" />
          {{
            t(`${K}.PAINEL.AJUDA_PREENCHA`, {
              campo: t(`${K}.CAMPOS_OBRIGATORIOS.texto`),
            })
          }}
        </p>
      </template>

      <template v-else-if="tipo === 'rascunho_texto'">
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.ONDE_RASCUNHO`) }}
          <select
            data-testid="rascunho-onde"
            :class="SELECT"
            :value="config.onde || ''"
            @change="muda('onde', $event.target.value || undefined)"
          >
            <option value="">{{ t(`${K}.PAINEL.ONDE_CONVERSA`) }}</option>
            <option value="notas_do_lead">
              {{ t(`${K}.PAINEL.ONDE_NOTAS`) }}
            </option>
          </select>
        </label>
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.TITULO_RASCUNHO`) }}
          <input
            data-testid="rascunho-titulo"
            :class="CAMPO"
            :value="config.titulo || ''"
            @input="muda('titulo', $event.target.value)"
          />
        </label>
        <CampoTexto
          grande
          :invalido="invalido('texto')"
          :id-ajuda="idAjuda('texto')"
          :rotulo="t(`${K}.PAINEL.TEXTO`)"
          :model-value="config.texto || ''"
          @update:model-value="v => muda('texto', v)"
        />
        <p
          v-if="invalido('texto')"
          :id="idAjuda('texto')"
          :class="[AJUDA_ERRO, TEXTO_META]"
        >
          <i class="i-lucide-circle-alert size-3" />
          {{
            t(`${K}.PAINEL.AJUDA_PREENCHA`, {
              campo: t(`${K}.CAMPOS_OBRIGATORIOS.texto`),
            })
          }}
        </p>
        <div
          v-if="config.texto?.trim()"
          data-testid="previa-rascunho"
          class="flex flex-col gap-1.5"
        >
          <span :class="ROTULO_CAMPO">{{ t(`${K}.PAINEL.COMO_CHEGA`) }}</span>
          <div
            :title="t(`${K}.PAINEL.PREVIA_DICA`)"
            class="rounded-xl border border-n-weak bg-n-canvas px-3 pt-3"
          >
            <div
              :class="RAIO_BOLHA"
              class="mb-3 ml-auto max-w-[236px] bg-n-amber-9/15 px-3 py-2.5 text-[13px] leading-5 text-n-slate-12"
            >
              <span
                class="mb-0.5 block text-[11px] font-semibold leading-4 text-[rgb(var(--ramon-atencao-texto))]"
              >
                {{ t(`${K}.PAINEL.PREVIA_ROTULO`) }}
              </span>
              <span class="line-clamp-3">{{ config.texto }}</span>
            </div>
            <div
              aria-hidden="true"
              class="pointer-events-none mb-3 flex justify-end gap-1.5"
            >
              <Button
                outline
                slate
                xs
                tabindex="-1"
                :label="t(`${K}.PAINEL.DESCARTAR`)"
              />
              <Button
                xs
                tabindex="-1"
                icon="i-lucide-text-cursor-input"
                :title="t(`${K}.PAINEL.COLOCAR_DICA`)"
                :label="t(`${K}.PAINEL.COLOCAR_RESPOSTA`)"
              />
            </div>
          </div>
        </div>
      </template>

      <template v-else-if="tipo === 'registrar_atividade'">
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.TIPO_ATIVIDADE`) }}
          <select
            data-testid="atividade-tipo"
            :class="SELECT"
            :value="config.tipo || 'fluxo'"
            @change="muda('tipo', $event.target.value)"
          >
            <option v-for="k in TIPOS_ATIVIDADE" :key="k" :value="k">
              {{ t(`${K}.TIPOS_ATIVIDADE.${k}`) }}
            </option>
          </select>
        </label>
        <CampoTexto
          v-if="config.tipo === 'meeting_rescheduled'"
          :rotulo="t(`${K}.PAINEL.DE`)"
          :linhas="2"
          :model-value="config.de || ''"
          @update:model-value="v => muda('de', v)"
        />
        <CampoTexto
          :invalido="invalido('texto')"
          :id-ajuda="idAjuda('texto')"
          :rotulo="t(`${K}.PAINEL.TEXTO`)"
          :model-value="config.texto || ''"
          @update:model-value="v => muda('texto', v)"
        />
        <p
          v-if="invalido('texto')"
          :id="idAjuda('texto')"
          :class="[AJUDA_ERRO, TEXTO_META]"
        >
          <i class="i-lucide-circle-alert size-3" />
          {{
            t(`${K}.PAINEL.AJUDA_PREENCHA`, {
              campo: t(`${K}.CAMPOS_OBRIGATORIOS.texto`),
            })
          }}
        </p>
      </template>

      <template v-else-if="tipo === 'mover_etapa'">
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.ETAPA`) }}
          <select
            :class="[SELECT, invalido('etapa_id') ? ERRO_CAMPO : '']"
            :aria-invalid="invalido('etapa_id') || undefined"
            :aria-describedby="
              invalido('etapa_id') ? idAjuda('etapa_id') : undefined
            "
            :value="config.etapa_id ?? ''"
            @change="muda('etapa_id', Number($event.target.value))"
          >
            <option value="" disabled>
              {{ t(`${K}.PAINEL.ESCOLHA_ETAPA`) }}
            </option>
            <option v-for="e in etapas" :key="e.id" :value="e.id">
              {{ e.name }}
            </option>
          </select>
          <p
            v-if="invalido('etapa_id')"
            :id="idAjuda('etapa_id')"
            :class="[AJUDA_ERRO, TEXTO_META]"
          >
            <i class="i-lucide-circle-alert size-3" />
            {{
              t(`${K}.PAINEL.AJUDA_ESCOLHA`, {
                campo: t(`${K}.CAMPOS_OBRIGATORIOS.etapa_id`),
              })
            }}
          </p>
        </label>
        <template v-if="etapaPerda">
          <label :class="ROTULO_CAMPO">
            {{ t(`${K}.PAINEL.MOTIVO_PERDA`) }}
            <select
              data-testid="motivo-perda"
              :class="SELECT"
              :value="motivoEscolhido"
              @change="escolheMotivo($event.target.value)"
            >
              <option value="">{{ t(`${K}.PAINEL.MOTIVO_AUTOMATICO`) }}</option>
              <option v-for="m in motivosPerda" :key="m.id" :value="m.name">
                {{ m.name }}
              </option>
              <option :value="OUTRO">
                {{ t(`${K}.PAINEL.MOTIVO_OUTRO`) }}
              </option>
            </select>
          </label>
          <input
            v-if="motivoEscolhido === OUTRO"
            data-testid="motivo-outro"
            :class="CAMPO"
            :placeholder="t(`${K}.PAINEL.MOTIVO_OUTRO_PLACEHOLDER`)"
            :value="config.motivo || ''"
            @input="muda('motivo', $event.target.value)"
          />
        </template>
        <label class="flex items-center gap-2 text-[13px] text-n-slate-12">
          <input
            data-testid="so-para-frente"
            type="checkbox"
            class="reset-base"
            :checked="!!config.so_para_frente"
            @change="marca('so_para_frente', $event.target.checked)"
          />
          {{ t(`${K}.PAINEL.SO_PARA_FRENTE`) }}
        </label>
      </template>

      <template v-else-if="tipo === 'criar_tarefa'">
        <CampoTexto
          :invalido="invalido('titulo')"
          :id-ajuda="idAjuda('titulo')"
          :rotulo="t(`${K}.PAINEL.TITULO_TAREFA`)"
          :linhas="2"
          :model-value="config.titulo || ''"
          @update:model-value="v => muda('titulo', v)"
        />
        <p
          v-if="invalido('titulo')"
          :id="idAjuda('titulo')"
          :class="[AJUDA_ERRO, TEXTO_META]"
        >
          <i class="i-lucide-circle-alert size-3" />
          {{
            t(`${K}.PAINEL.AJUDA_PREENCHA`, {
              campo: t(`${K}.CAMPOS_OBRIGATORIOS.titulo`),
            })
          }}
        </p>
        <label class="flex items-center gap-2 text-[13px] text-n-slate-12">
          <input
            data-testid="tarefa-da-reuniao"
            type="checkbox"
            class="reset-base"
            :checked="config.prazo === 'reuniao'"
            @change="marca('prazo', $event.target.checked, 'reuniao')"
          />
          {{ t(`${K}.PAINEL.TAREFA_DA_REUNIAO`) }}
        </label>
        <div class="grid grid-cols-2 gap-2">
          <label :class="ROTULO_CAMPO">
            {{ t(`${K}.PAINEL.TIPO_TAREFA`) }}
            <select
              :class="SELECT"
              :value="config.tipo || 'other'"
              @change="muda('tipo', $event.target.value)"
            >
              <option v-for="k in TIPOS_TAREFA" :key="k" :value="k">
                {{ t(`${K}.TIPOS_TAREFA.${k}`) }}
              </option>
            </select>
          </label>
          <label v-if="config.prazo !== 'reuniao'" :class="ROTULO_CAMPO">
            {{ t(`${K}.PAINEL.PRAZO`) }}
            <input
              :class="CAMPO"
              type="number"
              min="0"
              :value="config.prazo_dias ?? 1"
              @change="muda('prazo_dias', Number($event.target.value))"
            />
          </label>
        </div>
        <label v-if="config.prazo !== 'reuniao'" :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.RESPONSAVEL`) }}
          <select
            :class="SELECT"
            :value="config.responsavel_id ?? ''"
            @change="muda('responsavel_id', numeroOuNada($event.target.value))"
          >
            <option value="">{{ t(`${K}.PAINEL.RESPONSAVEL_DO_LEAD`) }}</option>
            <option v-for="p in pessoas" :key="p.id" :value="p.id">
              {{ p.name }}
            </option>
          </select>
        </label>
      </template>

      <template v-else-if="tipo === 'avisar_sino'">
        <CampoTexto
          :invalido="invalido('texto')"
          :id-ajuda="idAjuda('texto')"
          :rotulo="t(`${K}.PAINEL.TEXTO`)"
          :linhas="2"
          :model-value="config.texto || ''"
          @update:model-value="v => muda('texto', v)"
        />
        <p
          v-if="invalido('texto')"
          :id="idAjuda('texto')"
          :class="[AJUDA_ERRO, TEXTO_META]"
        >
          <i class="i-lucide-circle-alert size-3" />
          {{
            t(`${K}.PAINEL.AJUDA_PREENCHA`, {
              campo: t(`${K}.CAMPOS_OBRIGATORIOS.texto`),
            })
          }}
        </p>
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.QUEM_RECEBE`) }}
          <select
            data-testid="sino-para"
            :class="SELECT"
            :value="config.para || ''"
            @change="muda('para', $event.target.value || undefined)"
          >
            <option v-for="o in PARA_SINO" :key="o.valor" :value="o.valor">
              {{ t(`${K}.PAINEL.${o.rotulo}`) }}
            </option>
          </select>
        </label>
        <div v-if="!config.para" :class="ROTULO_CAMPO">
          <ListaMarcar
            :opcoes="opcoesPessoas"
            :model-value="config.user_ids || []"
            @update:model-value="v => muda('user_ids', v)"
          />
          <span :class="AJUDA_CAMPO">{{
            t(`${K}.PAINEL.QUEM_RECEBE_AJUDA`)
          }}</span>
        </div>
      </template>

      <template v-else-if="tipo === 'avisar_push'">
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.TITULO_PUSH`) }}
          <input
            :class="CAMPO"
            :value="config.titulo || ''"
            @input="muda('titulo', $event.target.value)"
          />
        </label>
        <CampoTexto
          :invalido="invalido('texto')"
          :id-ajuda="idAjuda('texto')"
          :rotulo="t(`${K}.PAINEL.TEXTO`)"
          :linhas="2"
          :model-value="config.texto || ''"
          @update:model-value="v => muda('texto', v)"
        />
        <p
          v-if="invalido('texto')"
          :id="idAjuda('texto')"
          :class="[AJUDA_ERRO, TEXTO_META]"
        >
          <i class="i-lucide-circle-alert size-3" />
          {{
            t(`${K}.PAINEL.AJUDA_PREENCHA`, {
              campo: t(`${K}.CAMPOS_OBRIGATORIOS.texto`),
            })
          }}
        </p>
        <label class="flex items-center gap-2 text-[13px] text-n-slate-12">
          <input
            data-testid="push-uma-vez"
            type="checkbox"
            class="reset-base"
            :checked="!!config.uma_vez_por_dia"
            @change="marca('uma_vez_por_dia', $event.target.checked)"
          />
          {{ t(`${K}.PAINEL.UMA_VEZ_POR_DIA`) }}
        </label>
      </template>

      <template v-else-if="tipo === 'webhook'">
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.WEBHOOK_URL`) }}
          <input
            data-testid="webhook-url"
            :class="CAMPO"
            type="url"
            :value="config.url || ''"
            @input="muda('url', $event.target.value)"
          />
        </label>
        <p class="text-xs text-n-slate-10">
          {{ t(`${K}.PAINEL.WEBHOOK_AJUDA`) }}
        </p>
      </template>

      <template v-else-if="tipo === 'trocar_responsavel'">
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.PAPEL`) }}
          <select
            data-testid="papel"
            :class="[SELECT, invalido('papel') ? ERRO_CAMPO : '']"
            :aria-invalid="invalido('papel') || undefined"
            :aria-describedby="invalido('papel') ? idAjuda('papel') : undefined"
            :value="config.papel || ''"
            @change="muda('papel', $event.target.value)"
          >
            <option value="" disabled>{{ t(`${K}.PAINEL.ESCOLHA`) }}</option>
            <option v-for="p in PAPEIS" :key="p" :value="p">
              {{ t(`${K}.PAPEIS.${p}`) }}
            </option>
          </select>
          <p
            v-if="invalido('papel')"
            :id="idAjuda('papel')"
            :class="[AJUDA_ERRO, TEXTO_META]"
          >
            <i class="i-lucide-circle-alert size-3" />
            {{
              t(`${K}.PAINEL.AJUDA_ESCOLHA`, {
                campo: t(`${K}.CAMPOS_OBRIGATORIOS.papel`),
              })
            }}
          </p>
        </label>
        <label class="flex items-center gap-2 text-[13px] text-n-slate-12">
          <input
            data-testid="so-se-vazio"
            type="checkbox"
            class="reset-base"
            :checked="!!config.so_se_vazio"
            @change="marca('so_se_vazio', $event.target.checked)"
          />
          {{ t(`${K}.PAINEL.SO_SE_VAZIO`) }}
        </label>
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.PESSOA`) }}
          <select
            :class="SELECT"
            :value="config.user_id ?? ''"
            @change="muda('user_id', numeroOuNada($event.target.value))"
          >
            <option value="">{{ t(`${K}.PAINEL.DISTRIBUIR_NO_TIME`) }}</option>
            <option v-for="p in pessoas" :key="p.id" :value="p.id">
              {{ p.name }}
            </option>
          </select>
        </label>
      </template>

      <template v-else-if="tipo === 'preencher_campo'">
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.CHAVE_CAMPO`) }}
          <input
            data-testid="campo-chave"
            :class="CAMPO"
            :value="config.chave || ''"
            @input="muda('chave', $event.target.value)"
          />
          <span :class="AJUDA_CAMPO">{{
            t(`${K}.PAINEL.CHAVE_CAMPO_AJUDA`)
          }}</span>
        </label>
        <CampoTexto
          :rotulo="t(`${K}.PAINEL.VALOR`)"
          :linhas="2"
          :model-value="config.valor || ''"
          @update:model-value="v => muda('valor', v)"
        />
      </template>

      <template v-else-if="tipo === 'esperar'">
        <div class="flex flex-col gap-1.5 text-[13px] text-n-slate-12">
          <label
            v-for="o in OPCOES_ESPERA"
            :key="o.modo"
            class="flex items-center gap-2"
          >
            <input
              type="radio"
              class="reset-base"
              :data-testid="`espera-${o.modo}`"
              :checked="modoEspera === o.modo"
              @change="trocaEspera(o.modo)"
            />
            {{ t(`${K}.PAINEL.${o.rotulo}`) }}
          </label>
        </div>
        <div v-if="pedeTempo" class="grid grid-cols-2 gap-2">
          <label :class="ROTULO_CAMPO">
            {{ t(`${K}.PAINEL.QUANTIDADE`) }}
            <input
              :class="CAMPO"
              type="number"
              min="1"
              :value="config.quantidade ?? 1"
              @change="muda('quantidade', Number($event.target.value))"
            />
          </label>
          <label :class="ROTULO_CAMPO">
            {{ t(`${K}.PAINEL.UNIDADE`) }}
            <select
              :class="SELECT"
              :value="config.unidade || 'dias'"
              @change="muda('unidade', $event.target.value)"
            >
              <option v-for="u in UNIDADES" :key="u" :value="u">
                {{ t(`${K}.UNIDADES.${u}`) }}
              </option>
            </select>
          </label>
        </div>
        <JanelaHorario
          v-if="modoEspera === 'horario'"
          :config="config"
          @update:config="c => emit('update:config', c)"
        />
        <p class="text-xs text-n-slate-10">
          {{ t(`${K}.PAINEL.${ajudaEspera}`) }}
        </p>
      </template>

      <template v-else-if="tipo === 'rotina'">
        <label :class="ROTULO_CAMPO">
          {{ t(`${K}.PAINEL.ROTINA`) }}
          <select
            data-testid="rotina"
            :class="[SELECT, invalido('rotina') ? ERRO_CAMPO : '']"
            :aria-invalid="invalido('rotina') || undefined"
            :aria-describedby="
              invalido('rotina') ? idAjuda('rotina') : undefined
            "
            :value="config.rotina || ''"
            @change="muda('rotina', $event.target.value)"
          >
            <option value="" disabled>{{ t(`${K}.PAINEL.ESCOLHA`) }}</option>
            <option v-for="r in rotinas" :key="r" :value="r">
              {{ t(`${K}.ROTINAS.${r}`) }}
            </option>
          </select>
          <p
            v-if="invalido('rotina')"
            :id="idAjuda('rotina')"
            :class="[AJUDA_ERRO, TEXTO_META]"
          >
            <i class="i-lucide-circle-alert size-3" />
            {{
              t(`${K}.PAINEL.AJUDA_ESCOLHA`, {
                campo: t(`${K}.CAMPOS_OBRIGATORIOS.rotina`),
              })
            }}
          </p>
        </label>
        <p
          v-if="config.rotina"
          data-testid="rotina-ajuda"
          class="text-xs text-n-slate-10"
        >
          {{ t(`${K}.ROTINAS_AJUDA.${config.rotina}`) }}
        </p>
      </template>

      <p v-else-if="tipo === 'apagar_reuniao'" class="text-xs text-n-slate-10">
        {{ t(`${K}.PAINEL.APAGAR_REUNIAO_AJUDA`) }}
      </p>

      <p
        v-else-if="tipo === 'registrar_retomada'"
        class="text-xs text-n-slate-10"
      >
        {{ t(`${K}.PAINEL.REGISTRAR_RETOMADA_AJUDA`) }}
      </p>

      <p v-else-if="tipo === 'parar'" class="text-xs text-n-slate-10">
        {{ t(`${K}.PAINEL.PARAR_AJUDA`) }}
      </p>
    </div>

    <div
      v-if="!gatilho"
      class="flex items-center gap-1 border-t border-n-weak px-3 py-2"
    >
      <Button
        ghost
        slate
        xs
        icon="i-lucide-copy"
        :label="t(`${K}.PAINEL.DUPLICAR`)"
        @click="emit('duplicar')"
      />
      <span class="grow" />
      <Button
        data-testid="painel-excluir"
        ghost
        ruby
        xs
        icon="i-lucide-trash-2"
        :label="t(`${K}.PAINEL.EXCLUIR`)"
        @click="emit('excluir')"
      />
    </div>
  </div>
</template>
