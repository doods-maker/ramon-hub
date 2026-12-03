<script setup>
// Calendário editorial: grade seg–sex do mês com os horários planejados (slots) e as
// peças agendadas/publicadas de cada dia. O plano sobe por .json (só o editor).
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonCalendarioAPI from 'dashboard/api/ramonCalendario';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import SlotPainel from '../components/conteudo/SlotPainel.vue';
import ConfirmModal from '../components/ConfirmModal.vue';
import { ARQUIVO, AVISO, CHIP, TOM } from '../helpers/ui';
import { mensagemErro } from '../helpers/erro';
import { rotuloFormato } from '../helpers/calendario';

defineOptions({ name: 'RamonCalendario' });

const { t, te } = useI18n();
const TZ = 'America/Sao_Paulo';
const diaBr = valor =>
  new Date(valor).toLocaleDateString('en-CA', { timeZone: TZ }); // AAAA-MM-DD
const mesAtual = () => diaBr(new Date()).slice(0, 7);

const mes = ref(mesAtual());
const slots = ref([]);
const pecas = ref([]);
const podeEditar = ref(false);
const formatos = ref([]);
const hasError = ref(false);
const aberto = ref(null); // id do slot aberto

const anoMes = computed(() => mes.value.split('-').map(Number));
const titulo = computed(() => {
  const [a, m] = anoMes.value;
  return new Date(Date.UTC(a, m - 1, 15, 12)).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: TZ,
  });
});

// Semanas do mês: 5 células (seg–sex) por linha; dia de fora do mês = null.
const semanas = computed(() => {
  const [a, m] = anoMes.value;
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const linhas = [];
  for (let d = 1; d <= ultimo; d += 1) {
    const dow = new Date(Date.UTC(a, m - 1, d)).getUTCDay(); // 0 = dom
    if (dow !== 0 && dow !== 6) {
      if (dow === 1 || !linhas.length) linhas.push(Array(5).fill(null));
      const chave = `${mes.value}-${String(d).padStart(2, '0')}`;
      linhas[linhas.length - 1][dow - 1] = { dia: d, chave };
    }
  }
  return linhas;
});

const slotsDo = chave => slots.value.filter(s => diaBr(s.inicio) === chave);
// `quando` = agendamento ou, sem ele, a última mudança (publicada fora do hub).
const pecasDo = chave => pecas.value.filter(p => diaBr(p.quando) === chave);
const slotAberto = computed(() => slots.value.find(s => s.id === aberto.value));
const formato = f => rotuloFormato(t, f);
// Status novo no backend sem tradução ainda: mostra o texto cru.
const statusPeca = s => {
  const chave = `RAMON.CALENDARIO.STATUS.${s.toUpperCase()}`;
  return te(chave) ? t(chave) : s;
};

// Trocar de mês rápido: a resposta de um mês que já não está na tela é descartada.
const carregar = async () => {
  const pedido = mes.value;
  hasError.value = false;
  try {
    const { data } = await RamonCalendarioAPI.mes(pedido);
    if (pedido !== mes.value) return;
    slots.value = data.slots;
    pecas.value = data.pecas;
    podeEditar.value = !!data.pode_editar;
    formatos.value = data.formatos || [];
  } catch {
    if (pedido !== mes.value) return;
    slots.value = [];
    pecas.value = [];
    hasError.value = true;
  }
};
const mudarMes = delta => {
  const [a, m] = anoMes.value;
  const d = new Date(Date.UTC(a, m - 1 + delta, 1));
  mes.value = d.toISOString().slice(0, 7);
  aberto.value = null;
  carregar();
};

// Subir por cima de horário futuro editado à mão: o backend responde 409 e a tela pergunta.
const pendente = ref(null);
const enviar = async (texto, confirmar = false) => {
  try {
    const { data } = await RamonCalendarioAPI.importar(texto, confirmar);
    useAlert(t('RAMON.CALENDARIO.OK', data));
    carregar();
  } catch (e) {
    if (e?.response?.status === 409) {
      pendente.value = { texto, editados: e.response.data.editados };
      return;
    }
    useAlert(mensagemErro(e, t('RAMON.CALENDARIO.ERRO')));
  }
};
const subir = async evento => {
  const arquivo = evento.target.files?.[0];
  evento.target.value = '';
  if (arquivo) await enviar(await arquivo.text());
};
const sobrescrever = () => {
  const { texto } = pendente.value;
  pendente.value = null;
  enviar(texto, true);
};

onMounted(carregar);
</script>

<template>
  <div
    class="flex h-full w-full flex-col gap-4 overflow-y-auto bg-n-background p-4 sm:p-8"
  >
    <RamonPageHeader class="!mb-0" :title="t('RAMON.CALENDARIO.TITLE')" />
    <p v-if="hasError" :class="[AVISO, TOM.ruby]" class="self-start">
      {{ t('RAMON.CALENDARIO.LOAD_ERROR') }}
    </p>

    <div class="flex flex-wrap items-center gap-3">
      <Button
        data-testid="mes-anterior"
        ghost
        slate
        sm
        icon="i-lucide-chevron-left"
        @click="mudarMes(-1)"
      />
      <h2
        class="min-w-40 text-center text-base font-medium capitalize text-n-slate-12"
      >
        {{ titulo }}
      </h2>
      <Button
        data-testid="mes-proximo"
        ghost
        slate
        sm
        icon="i-lucide-chevron-right"
        @click="mudarMes(1)"
      />
      <input
        v-if="podeEditar"
        data-testid="subir-plano"
        type="file"
        accept=".json,application/json"
        :class="ARQUIVO"
        class="ms-auto max-w-xs"
        :aria-label="t('RAMON.CALENDARIO.SUBIR_PLANO')"
        @change="subir"
      />
    </div>

    <p
      v-if="!slots.length && !hasError"
      data-testid="vazio"
      class="text-sm text-n-slate-10"
    >
      {{ t('RAMON.CALENDARIO.VAZIO') }}
    </p>

    <div class="grid grid-cols-5 gap-2">
      <div
        v-for="n in 5"
        :key="`cab-${n}`"
        data-testid="coluna"
        class="px-1 text-xs font-medium text-n-slate-10"
      >
        {{ t(`RAMON.CALENDARIO.DIA_SEMANA.${n}`) }}
      </div>
    </div>
    <div v-for="(semana, i) in semanas" :key="i" class="grid grid-cols-5 gap-2">
      <div
        v-for="(celula, j) in semana"
        :key="j"
        data-testid="dia"
        :data-dia="celula?.chave"
        :class="celula ? 'border-n-weak' : 'border-transparent opacity-40'"
        class="flex min-h-28 flex-col gap-1.5 rounded-xl border p-2"
      >
        <template v-if="celula">
          <span class="font-mono text-xs tabular-nums text-n-slate-10">
            {{ celula.dia }}
          </span>
          <button
            v-for="s in slotsDo(celula.chave)"
            :key="`s${s.id}`"
            type="button"
            data-testid="slot"
            class="flex flex-col items-start gap-1 rounded border border-n-weak bg-n-solid-1 p-2 text-left hover:border-n-strong"
            @click="aberto = s.id"
          >
            <span :class="[CHIP, TOM.blue]">{{ formato(s.formato) }}</span>
            <span class="text-xs text-n-slate-12">{{ s.tema }}</span>
            <span class="flex flex-wrap gap-1">
              <span v-if="s.roteiro_aprovado" :class="[CHIP, TOM.teal]">
                {{ t('RAMON.CALENDARIO.ROTEIRO_APROVADO') }}
              </span>
              <span v-if="s.gravado" :class="[CHIP, TOM.slate]">
                {{ t('RAMON.CALENDARIO.GRAVADO') }}
              </span>
              <span v-if="s.novidade" :class="[CHIP, TOM.amber]">
                {{ t('RAMON.CALENDARIO.NOVIDADE') }}
              </span>
              <span
                v-if="s.editado"
                data-testid="editado"
                :class="[CHIP, TOM.amber]"
              >
                {{ t('RAMON.CALENDARIO.EDITADO') }}
              </span>
            </span>
          </button>
          <div
            v-for="p in pecasDo(celula.chave)"
            :key="`p${p.id}`"
            data-testid="peca-dia"
            class="flex gap-2 rounded bg-n-alpha-black2 p-2 text-xs"
          >
            <img
              v-if="p.capa"
              data-testid="capa"
              :src="p.capa"
              alt=""
              :class="p.tipo === 'reel' ? 'aspect-[9/16]' : 'aspect-[4/5]'"
              class="w-8 shrink-0 rounded-sm object-cover"
            />
            <div class="flex min-w-0 flex-col gap-1">
              <span class="text-n-slate-12">{{ p.gancho }}</span>
              <span class="text-n-slate-10">{{ statusPeca(p.status) }}</span>
              <a
                v-if="p.permalink"
                :href="p.permalink"
                target="_blank"
                rel="noopener noreferrer"
                class="text-n-blue-11 underline"
              >
                {{ t('RAMON.CALENDARIO.VER_NO_INSTAGRAM') }}
              </a>
            </div>
          </div>
        </template>
      </div>
    </div>

    <SlotPainel
      v-if="slotAberto"
      :horario="slotAberto"
      :formatos="formatos"
      :pode-editar="podeEditar"
      @changed="carregar"
      @close="aberto = null"
    />
    <ConfirmModal
      v-if="pendente"
      :title="t('RAMON.CALENDARIO.SOBRESCREVER_TITULO')"
      :message="
        t('RAMON.CALENDARIO.SOBRESCREVER_MSG', { n: pendente.editados })
      "
      :confirm-label="t('RAMON.CALENDARIO.SOBRESCREVER')"
      @confirm="sobrescrever"
      @cancel="pendente = null"
    />
  </div>
</template>
