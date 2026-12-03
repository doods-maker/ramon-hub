<script setup>
// Memória de temas: o que já foi entregue (para não repetir) e a fila de sugestões.
// O editor mexe na fila; a advogada só lê.
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonTemasAPI from 'dashboard/api/ramonTemas';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import ConfirmModal from '../components/ConfirmModal.vue';
import { AVISO, CAMPO, CARTAO, CHIP, ROTULO, SELECT, TOM } from '../helpers/ui';
import { mensagemErro } from '../helpers/erro';

defineOptions({ name: 'RamonTemas' });

const { t } = useI18n();
const PERIODOS = [60, 120, 365];
const STATUS = {
  'aguardando-fato': { tom: TOM.amber, rotulo: 'AGUARDANDO_FATO' },
  'pronto-para-pauta': { tom: TOM.teal, rotulo: 'PRONTO_PARA_PAUTA' },
};

const dias = ref(120);
const busca = ref('');
const entregues = ref([]);
const fila = ref([]);
const podeEditar = ref(false);
const hasError = ref(false);
const novo = ref({ texto: '', tese: '', status: 'aguardando-fato' });

// 'AAAA-MM-DD' -> dd/mm/aaaa sem passar por Date (sem deslocar o dia pelo fuso).
const dataBr = d => (d ? d.split('-').reverse().join('/') : '');

const filtrados = computed(() => {
  const q = busca.value.trim().toLowerCase();
  if (!q) return entregues.value;
  return entregues.value.filter(e =>
    `${e.texto || ''} ${e.tese || ''}`.toLowerCase().includes(q)
  );
});

// Trocar o período rápido: resposta de um período que já saiu da tela é descartada.
const carregar = async () => {
  const pedido = dias.value;
  hasError.value = false;
  try {
    const { data } = await RamonTemasAPI.lista(pedido);
    if (pedido !== dias.value) return;
    entregues.value = data.entregues;
    fila.value = data.fila.map(f => ({ ...f }));
    podeEditar.value = !!data.pode_editar;
  } catch {
    if (pedido !== dias.value) return;
    hasError.value = true;
  }
};

// Depois de salvar/remover/adicionar só a fila volta do servidor, e por id: a linha
// que acabou de mudar vem nova; as outras mantêm o que está sendo digitado.
const recarregarFila = async idNovo => {
  const { data } = await RamonTemasAPI.lista(dias.value);
  const locais = new Map(fila.value.map(f => [f.id, f]));
  fila.value = data.fila.map(f =>
    f.id !== idNovo && locais.has(f.id) ? locais.get(f.id) : { ...f }
  );
};
const rodar = async (acao, depois, idNovo) => {
  try {
    await acao();
    depois?.();
    await recarregarFila(idNovo);
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.TEMAS.ERRO')));
  }
};
const adicionar = () =>
  rodar(
    () => RamonTemasAPI.criar({ ...novo.value }),
    () => {
      novo.value = { texto: '', tese: '', status: 'aguardando-fato' };
    }
  );
const salvar = f =>
  rodar(
    () =>
      RamonTemasAPI.atualizar(f.id, {
        texto: f.texto,
        tese: f.tese || '',
        status: f.status,
      }),
    null,
    f.id
  );
const removendo = ref(null); // item da fila esperando confirmação
const confirmarRemocao = () => {
  const f = removendo.value;
  removendo.value = null;
  rodar(() => RamonTemasAPI.remover(f.id));
};

watch(dias, carregar);
onMounted(carregar);
</script>

<template>
  <div
    class="flex h-full w-full flex-col gap-4 overflow-y-auto bg-n-background p-4 sm:p-8"
  >
    <RamonPageHeader class="!mb-0" :title="t('RAMON.TEMAS.TITLE')" />
    <p v-if="hasError" :class="[AVISO, TOM.ruby]" class="self-start">
      {{ t('RAMON.TEMAS.LOAD_ERROR') }}
    </p>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section :class="CARTAO" class="flex flex-col gap-3">
        <h2 class="text-base font-medium text-n-slate-12">
          {{ t('RAMON.TEMAS.FILA') }}
        </h2>

        <div v-if="podeEditar" class="flex flex-col gap-2">
          <label :class="ROTULO">
            {{ t('RAMON.TEMAS.NOVO') }}
            <input
              v-model="novo.texto"
              data-testid="novo-texto"
              :class="CAMPO"
            />
          </label>
          <div class="flex flex-wrap items-end gap-2">
            <label :class="ROTULO" class="flex-1">
              {{ t('RAMON.TEMAS.TESE') }}
              <input
                v-model="novo.tese"
                data-testid="novo-tese"
                :class="CAMPO"
              />
            </label>
            <label :class="ROTULO">
              {{ t('RAMON.TEMAS.STATUS') }}
              <select
                v-model="novo.status"
                data-testid="novo-status"
                :class="SELECT"
              >
                <option v-for="(v, k) in STATUS" :key="k" :value="k">
                  {{ t(`RAMON.TEMAS.STATUS_ROTULO.${v.rotulo}`) }}
                </option>
              </select>
            </label>
            <Button
              data-testid="adicionar"
              blue
              :disabled="!novo.texto.trim()"
              :label="t('RAMON.TEMAS.ADICIONAR')"
              @click="adicionar"
            />
          </div>
        </div>

        <p v-if="!fila.length" class="text-sm text-n-slate-10">
          {{ t('RAMON.TEMAS.VAZIO_FILA') }}
        </p>
        <div
          v-for="f in fila"
          :key="f.id"
          data-testid="fila-item"
          class="flex flex-col gap-2 rounded-lg border border-n-weak p-3"
        >
          <span
            data-testid="status-chip"
            :class="[CHIP, STATUS[f.status]?.tom || TOM.slate]"
            class="self-start"
          >
            {{
              STATUS[f.status]
                ? t(`RAMON.TEMAS.STATUS_ROTULO.${STATUS[f.status].rotulo}`)
                : f.status
            }}
          </span>
          <template v-if="podeEditar">
            <input
              v-model="f.texto"
              data-testid="fila-texto"
              :aria-label="t('RAMON.TEMAS.TEXTO')"
              :class="CAMPO"
            />
            <div class="flex flex-wrap items-center gap-2">
              <input
                v-model="f.tese"
                data-testid="fila-tese"
                :aria-label="t('RAMON.TEMAS.TESE')"
                :class="CAMPO"
                class="flex-1"
              />
              <select
                v-model="f.status"
                data-testid="fila-status"
                :aria-label="t('RAMON.TEMAS.STATUS')"
                :class="SELECT"
              >
                <option v-if="!STATUS[f.status]" :value="f.status">
                  {{ f.status }}
                </option>
                <option v-for="(v, k) in STATUS" :key="k" :value="k">
                  {{ t(`RAMON.TEMAS.STATUS_ROTULO.${v.rotulo}`) }}
                </option>
              </select>
              <Button
                data-testid="salvar-item"
                ghost
                blue
                sm
                :label="t('RAMON.TEMAS.SALVAR')"
                @click="salvar(f)"
              />
              <Button
                data-testid="remover-item"
                ghost
                ruby
                sm
                :label="t('RAMON.TEMAS.REMOVER')"
                @click="removendo = f"
              />
            </div>
          </template>
          <template v-else>
            <span class="text-sm text-n-slate-12">{{ f.texto }}</span>
            <span v-if="f.tese" class="text-xs text-n-slate-10">
              {{ f.tese }}
            </span>
          </template>
        </div>
      </section>

      <section :class="CARTAO" class="flex flex-col gap-3">
        <h2 class="text-base font-medium text-n-slate-12">
          {{ t('RAMON.TEMAS.ENTREGUES') }}
        </h2>
        <div class="flex flex-wrap items-end gap-2">
          <label :class="ROTULO" class="flex-1">
            {{ t('RAMON.TEMAS.BUSCA') }}
            <input v-model="busca" data-testid="busca" :class="CAMPO" />
          </label>
          <label :class="ROTULO">
            {{ t('RAMON.TEMAS.PERIODO') }}
            <select v-model.number="dias" data-testid="periodo" :class="SELECT">
              <option v-for="p in PERIODOS" :key="p" :value="p">
                {{ t('RAMON.TEMAS.DIAS', { n: p }) }}
              </option>
            </select>
          </label>
        </div>
        <p v-if="!filtrados.length" class="text-sm text-n-slate-10">
          {{ t('RAMON.TEMAS.VAZIO_ENTREGUES') }}
        </p>
        <div
          v-for="e in filtrados"
          :key="e.id"
          data-testid="entregue"
          class="flex flex-col gap-1 rounded-lg border border-n-weak p-3 text-sm"
        >
          <span class="text-xs text-n-slate-10">
            <span class="font-mono tabular-nums">{{ dataBr(e.data) }}</span>
            <template v-if="e.formato"> · {{ e.formato }}</template>
            <template v-if="e.tese"> · {{ e.tese }}</template>
          </span>
          <span class="text-n-slate-12">{{ e.texto }}</span>
        </div>
      </section>
    </div>
    <ConfirmModal
      v-if="removendo"
      :title="t('RAMON.TEMAS.REMOVER_TITULO')"
      :message="t('RAMON.TEMAS.REMOVER_MSG')"
      :confirm-label="t('RAMON.TEMAS.REMOVER')"
      @confirm="confirmarRemocao"
      @cancel="removendo = null"
    />
  </div>
</template>
