<script setup>
// Teses: a galeria e, com ?tese=<id>, a tese aberta. ?aba= escolhe o roteiro da IA (padrão), os textos da equipe ou os
// dados e honorários. A tese aberta mora no endereço: voltar do navegador volta à galeria.
import { ref, computed, watch, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import { useStore, useStoreGetters } from 'dashboard/composables/store';
import RoteiroPassosAPI from 'dashboard/api/roteiroPassos';
import Button from 'dashboard/components-next/button/Button.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import ConfirmModal from '../components/ConfirmModal.vue';
import EsqueletoLinhas from '../components/EsqueletoLinhas.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import NamePromptModal from '../components/NamePromptModal.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import RoteiroDaTese from '../components/roteiro/RoteiroDaTese.vue';
import GaleriaTeses from '../components/teses/GaleriaTeses.vue';
import IconeCheio from '../components/IconeCheio.vue';
import TeseDados from '../components/teses/TeseDados.vue';
import TeseTextos from '../components/teses/TeseTextos.vue';
import { mensagemErro } from '../helpers/erro';
import {
  estaAtiva,
  nomeCurto,
  resumoDaTese,
  visualDaTese,
} from '../helpers/teses';
import { CAMPO, DIVISOR_MENU, ITEM_MENU, ITEM_PERIGO } from '../helpers/ui';

const ABAS = ['roteiro', 'textos', 'dados'];

const store = useStore();
const getters = useStoreGetters();
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const falhou = e => useAlert(mensagemErro(e, t('RAMON.FUNIL.SAVE_ERROR')));

const teses = computed(() => getters['theses/getTheses'].value);
const tese = computed(() =>
  teses.value.find(x => String(x.id) === String(route.query.tese))
);
const aba = computed(() =>
  ABAS.includes(route.query.aba) ? route.query.aba : ABAS[0]
);
const visual = computed(() => visualDaTese(tese.value));
const resumo = computed(() => resumoDaTese(tese.value, t));
const abrir = (id, outra) =>
  router.push({ query: { tese: id, ...(outra ? { aba: outra } : {}) } });
const fechar = () => router.push({ query: {} });

const carregando = ref(true);
const erroTeses = ref(false);
const carregarTeses = async () => {
  carregando.value = true;
  erroTeses.value = false;
  try {
    await store.dispatch('theses/get');
  } catch {
    erroTeses.value = true;
  } finally {
    carregando.value = false;
  }
};

// Roteiro: todos os passos da conta numa busca só; null = ainda não chegou.
const roteiro = ref(null);
const erroRoteiro = ref(false);
const carregarRoteiro = async () => {
  erroRoteiro.value = false;
  try {
    const { data } = await RoteiroPassosAPI.get();
    roteiro.value = {
      passos: data.payload || [],
      calculadoras: data.calculadoras || {},
      paradas: data.paradas || {},
    };
  } catch {
    erroRoteiro.value = true;
  }
};

// A lista não traz os itens; os textos e os dados esperam a tese inteira.
const erroTese = ref(null); // id da tese que não carregou
const carregarTese = async () => {
  if (!tese.value || tese.value.items) return;
  const { id } = tese.value;
  erroTese.value = null;
  try {
    await store.dispatch('theses/show', id);
  } catch {
    if (tese.value?.id === id) erroTese.value = id;
  }
};
watch(() => tese.value?.id, carregarTese);

const busca = ref('');
const criando = ref(false);
const criar = async nome => {
  criando.value = false;
  try {
    const criada = await store.dispatch('theses/create', { name: nome });
    if (criada?.id) abrir(criada.id);
  } catch (e) {
    falhou(e);
  }
};

const posicao = computed(() =>
  teses.value.findIndex(x => x.id === tese.value?.id)
);
const movendo = ref(false);
const mover = async direcao => {
  if (movendo.value) return;
  const ids = teses.value.map(x => x.id);
  const de = posicao.value;
  const para = de + direcao;
  if (para < 0 || para >= ids.length) return;
  [ids[de], ids[para]] = [ids[para], ids[de]];
  movendo.value = true;
  await store.dispatch('theses/reorder', ids).catch(falhou);
  movendo.value = false;
};
const ativar = (id, active) =>
  store.dispatch('theses/update', { id, active }).catch(falhou);

const aExcluir = ref(null);
const emUso = ref(null);
const excluir = async () => {
  const alvo = aExcluir.value;
  // Fecha a janela antes do await: sem espaço para duplo clique despachar 2x.
  aExcluir.value = null;
  try {
    await store.dispatch('theses/delete', alvo.id);
    fechar();
  } catch (e) {
    // tese com leads: o servidor recusa (422 + leads_count) → oferecer desativar
    const count = e?.response?.data?.leads_count;
    if (count) emUso.value = { ...alvo, count };
    else falhou(e);
  }
};
const desativarEmUso = () => {
  const { id } = emUso.value;
  emUso.value = null;
  ativar(id, false);
};

// A tela de FAQs, já filtrada pela tese (o resolvedor escolhe o assistente das FAQs).
const faqs = computed(() => ({
  name: 'captain_assistants_index',
  params: { navigationPath: 'captain_assistants_responses_index' },
  query: { tese: tese.value.id },
}));

onMounted(async () => {
  carregarRoteiro();
  // etapas e motivos de perda das saídas do roteiro
  store.dispatch('leadConfig/get');
  await carregarTeses();
  carregarTese();
});
</script>

<template>
  <PaginaIntranet
    v-if="!tese"
    :titulo="t('RAMON.PLAYBOOKS.TITLE')"
    :subtitulo="t('RAMON.TESES.SUBTITULO')"
  >
    <template #filtros>
      <input
        v-model="busca"
        type="search"
        data-testid="teses-busca"
        class="!w-56"
        :class="CAMPO"
        :aria-label="t('RAMON.TESES.BUSCAR')"
        :placeholder="t('RAMON.TESES.BUSCAR')"
      />
    </template>
    <template #acoes>
      <Button
        data-testid="tese-nova"
        sm
        :label="t('RAMON.TESES.NOVA')"
        @click="criando = true"
      />
    </template>
    <AvisoFalha
      v-if="erroTeses"
      :frase="t('RAMON.TESES.ERRO_CARGA')"
      @tentar="carregarTeses"
    />
    <EsqueletoLinhas v-else-if="carregando && !teses.length" :n="6" />
    <EstadoVazio
      v-else-if="!teses.length"
      icone="i-lucide-scale"
      :titulo="t('RAMON.PLAYBOOKS.EMPTY_LIST')"
    />
    <GaleriaTeses
      v-else
      :teses="teses"
      :passos="roteiro?.passos"
      :busca="busca"
      @abrir="abrir($event.id)"
      @limpar="busca = ''"
    />
  </PaginaIntranet>

  <PaginaIntranet
    v-else
    :key="tese.id"
    :titulo="nomeCurto(tese.name)"
    :subtitulo="resumo"
  >
    <template #antes>
      <Button
        data-testid="teses-voltar"
        sm
        ghost
        slate
        icon="i-lucide-arrow-left"
        class="-ms-3 mb-2"
        :label="
          aba === 'roteiro'
            ? t('RAMON.TESES.TODAS')
            : t('RAMON.TESES.VOLTAR_ROTEIRO')
        "
        @click="aba === 'roteiro' ? fechar() : abrir(tese.id)"
      />
    </template>
    <template #icone>
      <IconeCheio
        grande
        :cor="`ramon-tese-${visual.familia}`"
        :icone="visual.icone"
      />
    </template>
    <template #menu="{ gatilho }">
      <button
        v-for="outra in ABAS.filter(x => x !== aba)"
        :key="outra"
        type="button"
        role="menuitem"
        :data-testid="`tese-aba-${outra}`"
        :class="ITEM_MENU"
        @click="abrir(tese.id, outra)"
      >
        {{ t(`RAMON.TESES.ABA.${outra.toUpperCase()}`) }}
      </button>
      <router-link
        role="menuitem"
        data-testid="tese-faqs"
        :to="faqs"
        :class="ITEM_MENU"
      >
        {{ t('RAMON.TESES.ABA.FAQS') }}
      </router-link>
      <div role="separator" :class="DIVISOR_MENU" />
      <button
        v-if="posicao > 0"
        type="button"
        role="menuitem"
        data-testid="tese-subir"
        :class="ITEM_MENU"
        @click="mover(-1)"
      >
        {{ t('RAMON.PLAYBOOKS.MOVE_UP') }}
      </button>
      <button
        v-if="posicao < teses.length - 1"
        type="button"
        role="menuitem"
        data-testid="tese-descer"
        :class="ITEM_MENU"
        @click="mover(1)"
      >
        {{ t('RAMON.PLAYBOOKS.MOVE_DOWN') }}
      </button>
      <button
        type="button"
        role="menuitem"
        data-testid="tese-ativar"
        :class="ITEM_MENU"
        @click="ativar(tese.id, !estaAtiva(tese))"
      >
        {{
          estaAtiva(tese)
            ? t('RAMON.PLAYBOOKS.DEACTIVATE')
            : t('RAMON.TESES.ATIVAR')
        }}
      </button>
      <button
        type="button"
        role="menuitem"
        data-testid="tese-excluir"
        :class="ITEM_PERIGO"
        @click="aExcluir = { id: tese.id, origem: gatilho }"
      >
        {{ t('RAMON.PLAYBOOKS.DELETE') }}
      </button>
    </template>

    <template v-if="aba === 'roteiro'">
      <AvisoFalha
        v-if="erroRoteiro"
        :frase="t('RAMON.TESES.ERRO_ROTEIRO')"
        @tentar="carregarRoteiro"
      />
      <EsqueletoLinhas v-if="!roteiro && !erroRoteiro" :n="6" />
      <RoteiroDaTese
        v-if="roteiro"
        :thesis-id="tese.id"
        :passos="roteiro.passos"
        :calculadoras="roteiro.calculadoras"
        :paradas="roteiro.paradas[tese.id]"
        @mudou="carregarRoteiro"
      />
    </template>
    <AvisoFalha
      v-else-if="erroTese === tese.id"
      :frase="t('RAMON.TESES.ERRO_CARGA')"
      @tentar="carregarTese"
    />
    <EsqueletoLinhas v-else-if="!tese.items" :n="6" />
    <template v-else>
      <h2 class="sr-only">{{ t(`RAMON.TESES.ABA.${aba.toUpperCase()}`) }}</h2>
      <TeseTextos v-if="aba === 'textos'" :tese="tese" />
      <TeseDados v-else :tese="tese" />
    </template>
  </PaginaIntranet>

  <NamePromptModal
    v-if="criando"
    :title="t('RAMON.TESES.NOVA')"
    :placeholder="t('RAMON.PLAYBOOKS.ADD_PLACEHOLDER')"
    :confirm-label="t('RAMON.TESES.CRIAR')"
    @confirm="criar"
    @cancel="criando = false"
  />
  <ConfirmModal
    v-if="aExcluir"
    :origem="aExcluir.origem"
    :title="t('RAMON.PLAYBOOKS.DELETE_CONFIRM')"
    :confirm-label="t('RAMON.PLAYBOOKS.DELETE')"
    @confirm="excluir"
    @cancel="aExcluir = null"
  />
  <ConfirmModal
    v-if="emUso"
    :origem="emUso.origem"
    data-testid="tese-em-uso"
    :title="
      t('RAMON.PLAYBOOKS.DELETE_IN_USE', { count: emUso.count }, emUso.count)
    "
    :message="t('RAMON.PLAYBOOKS.DELETE_IN_USE_HINT')"
    :confirm-label="t('RAMON.PLAYBOOKS.DEACTIVATE')"
    confirm-color="blue"
    @confirm="desativarEmUso"
    @cancel="emUso = null"
  />
</template>
