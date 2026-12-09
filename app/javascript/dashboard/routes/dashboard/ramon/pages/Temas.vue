<script setup>
// Memória de temas: o que já foi entregue (para não repetir) e a fila de sugestões.
// O editor mexe na fila; a advogada só lê.
import { computed, onMounted, ref, watch } from 'vue';
import { useUltimoPedido } from '../composables/useUltimoPedido';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonTemasAPI from 'dashboard/api/ramonTemas';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import ConfirmModal from '../components/ConfirmModal.vue';
import TesesConteudo from '../components/temas/TesesConteudo.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import {
  CAMPO,
  CARTAO,
  CHIP,
  ESQUELETO,
  RECARREGANDO,
  ROTULO,
  SELECT,
  TOM,
} from '../helpers/ui';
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
// CL-14: "nenhum" só depois da 1ª resposta; trocar o período mantém a lista, esmaecida.
const carregado = ref(false);
const carregando = ref(false);
// Último estado salvo de cada linha da fila (id -> linha do servidor): o que difere está "não salvo".
const salvos = ref(new Map());
const naoSalvo = f => {
  const s = salvos.value.get(f.id);
  return (
    !!s &&
    (f.texto !== s.texto ||
      (f.tese || '') !== (s.tese || '') ||
      f.status !== s.status)
  );
};
// Tese = uma das teses do conteúdo (digitada à mão saía "aux. acidente" × "Auxílio-acidente" e a memória
// não batia); a antiga digitada continua como opção da própria linha até alguém trocar.
const teses = ref([]);
const opcoesTese = atual =>
  atual && !teses.value.includes(atual) ? [...teses.value, atual] : teses.value;
const novo = ref({ texto: '', tese: '', status: 'aguardando-fato' });
// Tema antigo sem tese chega com null: vira '' para o select mostrar "Sem tese".
const daFila = f => ({ ...f, tese: f.tese || '' });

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
const pedidos = useUltimoPedido();
const carregar = async () => {
  const vale = pedidos.novo();
  hasError.value = false;
  carregando.value = true;
  try {
    const { data } = await RamonTemasAPI.lista(dias.value);
    if (!vale()) return;
    entregues.value = data.entregues;
    fila.value = data.fila.map(daFila);
    salvos.value = new Map(data.fila.map(f => [f.id, f]));
    podeEditar.value = !!data.pode_editar;
    carregado.value = true;
  } catch {
    if (!vale()) return;
    hasError.value = true;
  } finally {
    if (vale()) carregando.value = false;
  }
};

// Depois de salvar/remover/adicionar só a fila volta do servidor, e por id: a linha
// que acabou de mudar vem nova; as outras mantêm o que está sendo digitado.
const recarregarFila = async idNovo => {
  const { data } = await RamonTemasAPI.lista(dias.value);
  const locais = new Map(fila.value.map(f => [f.id, f]));
  salvos.value = new Map(data.fila.map(f => [f.id, f]));
  fila.value = data.fila.map(f =>
    f.id !== idNovo && locais.has(f.id) ? locais.get(f.id) : daFila(f)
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
    <AvisoFalha
      v-if="hasError"
      class="self-start"
      :frase="t('RAMON.TEMAS.LOAD_ERROR')"
      @tentar="carregar"
    />

    <TesesConteudo @carregou="nomes => (teses = nomes)" />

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
              <select
                v-model="novo.tese"
                data-testid="novo-tese"
                :class="SELECT"
              >
                <option value="">{{ t('RAMON.TEMAS.SEM_TESE') }}</option>
                <option v-for="nome in teses" :key="nome" :value="nome">
                  {{ nome }}
                </option>
              </select>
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

        <template v-if="!carregado">
          <span
            v-if="!hasError"
            data-testid="temas-carregando"
            aria-busy="true"
            class="h-24"
            :class="ESQUELETO"
          />
        </template>
        <p v-else-if="!fila.length" class="text-sm text-n-slate-10">
          {{ t('RAMON.TEMAS.VAZIO_FILA') }}
        </p>
        <div
          v-for="f in fila"
          :key="f.id"
          data-testid="fila-item"
          class="flex flex-col gap-2 rounded-md border border-n-weak p-3"
        >
          <span class="flex items-center gap-2">
            <span
              data-testid="status-chip"
              :class="[CHIP, STATUS[f.status]?.tom || TOM.slate]"
            >
              {{
                STATUS[f.status]
                  ? t(`RAMON.TEMAS.STATUS_ROTULO.${STATUS[f.status].rotulo}`)
                  : f.status
              }}
            </span>
            <span
              v-if="podeEditar && naoSalvo(f)"
              data-testid="fila-nao-salvo"
              :class="[CHIP, TOM.amber]"
            >
              {{ t('RAMON.TEMAS.NAO_SALVO') }}
            </span>
          </span>
          <template v-if="podeEditar">
            <input
              v-model="f.texto"
              data-testid="fila-texto"
              :aria-label="t('RAMON.TEMAS.TEXTO')"
              :class="CAMPO"
            />
            <div class="flex flex-wrap items-center gap-2">
              <select
                v-model="f.tese"
                data-testid="fila-tese"
                :aria-label="t('RAMON.TEMAS.TESE')"
                :class="SELECT"
                class="flex-1"
              >
                <option value="">{{ t('RAMON.TEMAS.SEM_TESE') }}</option>
                <option
                  v-for="nome in opcoesTese(f.tese)"
                  :key="nome"
                  :value="nome"
                >
                  {{ nome }}
                </option>
              </select>
              <select
                v-model="f.status"
                data-testid="fila-status"
                :aria-label="t('RAMON.TEMAS.STATUS')"
                :class="SELECT"
              >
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
        <template v-if="!carregado">
          <span
            v-if="!hasError"
            data-testid="temas-carregando"
            aria-busy="true"
            class="h-24"
            :class="ESQUELETO"
          />
        </template>
        <p v-else-if="!filtrados.length" class="text-sm text-n-slate-10">
          {{ t('RAMON.TEMAS.VAZIO_ENTREGUES') }}
        </p>
        <div
          v-else
          data-testid="entregues-lista"
          class="flex flex-col gap-3"
          :class="carregando && RECARREGANDO"
          :aria-busy="carregando"
        >
          <div
            v-for="e in filtrados"
            :key="e.id"
            data-testid="entregue"
            class="flex flex-col gap-1 rounded-md border border-n-weak p-3 text-sm"
          >
            <span class="text-xs text-n-slate-10">
              <span class="font-mono tabular-nums">{{ dataBr(e.data) }}</span>
              <template v-if="e.formato"> · {{ e.formato }}</template>
              <template v-if="e.tese"> · {{ e.tese }}</template>
            </span>
            <span class="text-n-slate-12">{{ e.texto }}</span>
          </div>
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
