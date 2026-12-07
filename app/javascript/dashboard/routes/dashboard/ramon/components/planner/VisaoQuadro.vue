<script setup>
// Quadro do Planner (veio do Conteúdo): 5 colunas da produção; aprovar no cartão chama as mesmas rotas
// do painel. "Aprovar e agendar" só agenda depois do clique em confirmar na janela com o horário sugerido.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';
import ConfirmModal from '../ConfirmModal.vue';
import { indiceDe } from './useConteudoIndice';
import { useLinkRevisao } from './useLinkRevisao';
import { rotuloFormato } from '../../helpers/calendario';
import { mensagemErro } from '../../helpers/erro';
import { TOM_FORMATO, formatarQuando } from '../../helpers/planner';
import { AVISO, CAMPO, CARTAO, CHIP, TOM } from '../../helpers/ui';

const props = defineProps({ podeEditar: { type: Boolean, default: false } });
// `carregado`: token do IG e status de cada peça, para a gaveta (que o Planner abre) ficar em dia com a recarga.
const emit = defineEmits(['abrir', 'carregado']);

const { t } = useI18n();

const COLUNAS = [
  { key: 'pauta', status: ['rascunho'] },
  { key: 'montando', status: ['aprovado', 'montando'] },
  { key: 'prontas', status: ['montado'] },
  { key: 'agendadas', status: ['agendado', 'publicando', 'falhou'] },
  { key: 'publicadas', status: ['publicado'] },
];

const pecas = ref([]);
const hasError = ref(false);
// Token do IG ausente: aviso no topo e sem botão de agendar.
const tokenIg = ref(true);
// Advogada (só leitura): o backend manda pode_editar=false.
const editaApi = ref(true);
const confirmacao = ref(null); // { id, iso, quando }
const ocupado = ref(false);
const edita = computed(() => props.podeEditar && editaApi.value);

const porColuna = computed(() =>
  COLUNAS.map(coluna => ({
    ...coluna,
    pecas: pecas.value.filter(p => coluna.status.includes(p.status)),
  }))
);

const carregar = async () => {
  hasError.value = false;
  try {
    const { data } = await RamonConteudoAPI.get();
    pecas.value = data.payload;
    tokenIg.value = data.token_ig !== false;
    editaApi.value = data.pode_editar !== false;
    emit('carregado', indiceDe(data));
  } catch {
    hasError.value = true;
  }
};

const formatoDe = peca => (peca.trial ? 'trial_reel' : peca.tipo);

const agir = async acao => {
  if (ocupado.value) return;
  ocupado.value = true;
  try {
    await acao();
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.CONTEUDO.ACAO_ERRO')));
  } finally {
    ocupado.value = false;
    carregar();
  }
};

const aprovarPauta = peca => agir(() => RamonConteudoAPI.aprovar(peca.id));

const pedirAgendar = async peca => {
  if (ocupado.value) return;
  ocupado.value = true;
  try {
    const { data } = await RamonConteudoAPI.show(peca.id);
    if (!data.sugestao_horario) {
      useAlert(t('RAMON.PLANNER.QUADRO.SEM_SUGESTAO'));
      return;
    }
    confirmacao.value = {
      id: peca.id,
      iso: data.sugestao_horario,
      quando: formatarQuando(data.sugestao_horario),
    };
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.CONTEUDO.ACAO_ERRO')));
  } finally {
    ocupado.value = false;
  }
};
const confirmarAgendar = () => {
  const { id, iso } = confirmacao.value;
  confirmacao.value = null;
  return agir(() => RamonConteudoAPI.agendar(id, iso));
};

const link = useLinkRevisao();
const copiarLink = peca => link.gerar(RamonConteudoAPI, peca.id);

// Tela sempre atual: com peça agendada ou publicando, recarrega a cada 30s; sem nenhuma, o timer para.
const RECARGA_MS = 30 * 1000;
const emAndamento = computed(() =>
  pecas.value.some(p => ['agendado', 'publicando'].includes(p.status))
);
let recarga = null;
watch(emAndamento, ativo => {
  clearInterval(recarga);
  recarga = ativo ? setInterval(carregar, RECARGA_MS) : null;
});

onMounted(carregar);
onUnmounted(() => clearInterval(recarga));
defineExpose({ carregar });
</script>

<template>
  <div class="flex flex-col gap-3">
    <p v-if="hasError" :class="[AVISO, TOM.ruby]" class="self-start">
      {{ t('RAMON.CONTEUDO.LOAD_ERROR') }}
    </p>
    <p
      v-if="!tokenIg"
      data-testid="sem-token"
      :class="[AVISO, TOM.amber]"
      class="self-start"
    >
      {{ t('RAMON.CONTEUDO.SEM_TOKEN') }}
    </p>
    <div
      v-if="link.url.value && !link.copiado.value"
      class="flex flex-wrap items-center gap-2"
    >
      <p :class="[AVISO, TOM.amber]">
        {{ t('RAMON.PLANNER.REVISAO.LINK_FALHOU') }}
      </p>
      <input
        data-testid="link-url"
        readonly
        :value="link.url.value"
        :class="CAMPO"
        class="min-w-0 flex-1"
        @focus="$event.target.select()"
      />
      <Button
        data-testid="link-fechar"
        ghost
        slate
        sm
        :label="t('RAMON.PLANNER.REVISAO.LINK_FECHAR')"
        @click="link.limpar"
      />
    </div>
    <div class="flex gap-4 overflow-x-auto pb-2">
      <section
        v-for="coluna in porColuna"
        :key="coluna.key"
        :data-testid="`coluna-${coluna.key}`"
        class="ramon-column flex w-64 shrink-0 flex-col gap-2 rounded-xl border border-n-weak p-2.5"
      >
        <h2
          class="flex items-baseline gap-2 px-1 pb-1 text-sm font-medium text-n-slate-12"
        >
          {{ t(`RAMON.CONTEUDO.COLUNA.${coluna.key.toUpperCase()}`) }}
          <span class="font-mono text-xs tabular-nums text-n-slate-10">
            {{ coluna.pecas.length }}
          </span>
        </h2>
        <div
          v-for="peca in coluna.pecas"
          :key="peca.id"
          role="button"
          tabindex="0"
          data-testid="peca-card"
          :class="CARTAO"
          class="flex cursor-pointer flex-col gap-1.5 border-solid text-left hover:border-n-strong"
          @click="emit('abrir', { tipo: 'peca', id: peca.id })"
          @keydown.enter.self="emit('abrir', { tipo: 'peca', id: peca.id })"
          @keydown.space.self.prevent="
            emit('abrir', { tipo: 'peca', id: peca.id })
          "
        >
          <img
            v-if="peca.capa"
            :src="peca.capa"
            alt=""
            :class="peca.tipo === 'reel' ? 'aspect-[9/16]' : 'aspect-[4/5]'"
            class="w-full rounded-lg object-cover"
          />
          <span class="text-sm text-n-slate-12">{{ peca.gancho }}</span>
          <span class="text-xs text-n-slate-10">{{ peca.tese }}</span>
          <div class="flex flex-wrap items-center gap-1.5">
            <span
              data-testid="cartao-formato"
              :class="[CHIP, TOM_FORMATO[formatoDe(peca)]?.cheio]"
            >
              {{ rotuloFormato(t, formatoDe(peca)) }}
            </span>
            <span
              v-if="peca.notas"
              data-testid="cartao-notas"
              :class="[CHIP, TOM.slate]"
            >
              <span class="i-lucide-message-circle size-3" />
              {{ peca.notas }}
            </span>
            <span
              v-if="peca.notas_novas"
              data-testid="cartao-nota-nova"
              :class="[CHIP, TOM.blue]"
            >
              {{ t('RAMON.PLANNER.QUADRO.NOTA_NOVA') }}
            </span>
            <span v-if="peca.publicado_fora" :class="[CHIP, TOM.slate]">
              {{ t('RAMON.CONTEUDO.PUBLICADA_FORA') }}
            </span>
            <span v-if="peca.status === 'publicando'" :class="[CHIP, TOM.blue]">
              <span class="i-lucide-loader-circle size-3 animate-spin" />
              {{ t('RAMON.CONTEUDO.PUBLICANDO') }}
            </span>
            <span
              v-if="peca.status === 'falhou' || peca.erro"
              :class="[CHIP, TOM.ruby]"
            >
              {{
                peca.status === 'falhou'
                  ? t('RAMON.CONTEUDO.FALHOU')
                  : t('RAMON.CONTEUDO.COM_ERRO')
              }}
            </span>
          </div>
          <span
            v-if="peca.travada"
            data-testid="peca-travada"
            :class="[AVISO, TOM.amber]"
            class="!px-2 !py-1"
          >
            {{ t('RAMON.CONTEUDO.TRAVADA') }}
          </span>
          <div v-if="edita" class="flex items-center gap-1.5">
            <Button
              v-if="coluna.key === 'pauta'"
              data-testid="aprovar-pauta"
              sm
              class="max-sm:!h-11"
              :disabled="ocupado"
              :label="t('RAMON.PLANNER.QUADRO.APROVAR_PAUTA')"
              @click.stop="aprovarPauta(peca)"
            />
            <Button
              v-if="coluna.key === 'prontas' && tokenIg"
              data-testid="aprovar-agendar"
              sm
              class="max-sm:!h-11"
              :disabled="ocupado"
              :label="t('RAMON.PLANNER.QUADRO.APROVAR_AGENDAR')"
              @click.stop="pedirAgendar(peca)"
            />
            <Button
              data-testid="cartao-link"
              ghost
              slate
              sm
              class="ms-auto max-sm:!size-11"
              icon="i-lucide-link"
              :title="t('RAMON.PLANNER.REVISAO.LINK_GERAR')"
              @click.stop="copiarLink(peca)"
            />
          </div>
        </div>
      </section>
    </div>
    <ConfirmModal
      v-if="confirmacao"
      :title="t('RAMON.PLANNER.QUADRO.CONFIRMAR_TITULO')"
      :message="
        t('RAMON.PLANNER.QUADRO.CONFIRMAR_MSG', { quando: confirmacao.quando })
      "
      :confirm-label="t('RAMON.PLANNER.QUADRO.APROVAR_AGENDAR')"
      confirm-color="blue"
      @confirm="confirmarAgendar"
      @cancel="confirmacao = null"
    />
  </div>
</template>
