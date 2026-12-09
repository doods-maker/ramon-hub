<script setup>
// Configurações → Motivos de perda (FU-11, só admin). O catálogo que a janela "Motivo da perda" oferece e que
// agrupa o relatório de perdas. Renomear leva o nome novo aos leads já perdidos (decisão do Eduardo, 09/12); renomear
// para um nome que já existe funde os dois. Excluir só sem uso — com uso, o backend arquiva (some da escolha, os leads
// continuam com ele). Arquivados ficam numa seção recolhida, abaixo dos ativos.
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore } from 'vuex';
import { onClickOutside } from '@vueuse/core';
import { useAlert } from 'dashboard/composables';
import LostReasonsAPI from 'dashboard/api/lostReasons';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import Janela from '../components/Janela.vue';
import ConfirmModal from '../components/ConfirmModal.vue';
import NamePromptModal from '../components/NamePromptModal.vue';
import { oferecerDesfazer } from '../components/AvisoDesfazer.vue';
import { semAcento } from '../helpers/texto';
import {
  AVISO,
  BOTAO_ICONE,
  BOTAO_PERIGO,
  CAMPO,
  CARTAO,
  CHIP_NEUTRO,
  ESQUELETO,
  FOCO_ANEL,
  ITEM_MENU,
  ITEM_PERIGO,
  MENU_FLUTUANTE,
  RECARREGANDO,
  RODAPE_JANELA,
  ROTULO,
  TEXTO_UI,
  TITULO,
  TOM,
} from '../helpers/ui';

defineOptions({ name: 'RamonMotivosPerda' });

const { t } = useI18n();
const store = useStore();
const P = 'RAMON.MOTIVOS_PERDA';

const motivos = ref([]);
const carregando = ref(true);
const erro = ref(false);

const carregar = async () => {
  carregando.value = true;
  erro.value = false;
  try {
    const { data } = await LostReasonsAPI.get();
    motivos.value = data;
  } catch {
    erro.value = true;
  } finally {
    carregando.value = false;
  }
};

const ativos = computed(() => motivos.value.filter(m => !m.archived));
const arquivados = computed(() => motivos.value.filter(m => m.archived));

// Filtro pelo nome (sem acento); com filtro, os arquivados que batem aparecem sem precisar abrir a seção.
const busca = ref('');
const abertos = ref(false);
const bate = m => semAcento(m.name).includes(semAcento(busca.value.trim()));
const ativosVistos = computed(() => ativos.value.filter(bate));
const arquivadosVistos = computed(() => arquivados.value.filter(bate));
const mostraArquivados = computed(() => abertos.value || !!busca.value.trim());
// Uma lista só para a tabela: ativos, a linha "Arquivados (N)" e, aberta, os arquivados.
const linhas = computed(() => [
  ...ativosVistos.value,
  ...(arquivadosVistos.value.length
    ? [{ id: 'arquivados', divisor: true }]
    : []),
  ...(mostraArquivados.value ? arquivadosVistos.value : []),
]);

// Toda mudança: recarrega a lista e a lista de escolha da janela de perda (leadConfig).
const gravar = async (acao, { recarregar = true } = {}) => {
  try {
    const resposta = await acao();
    store.dispatch('leadConfig/get');
    return resposta;
  } catch (e) {
    useAlert(e?.response?.data?.message || t(`${P}.ERRO_SALVAR`));
    return null;
  } finally {
    if (recarregar) carregar();
  }
};

// ⋯ da linha: Arquivar/Reativar e Excluir (este só sem uso).
const menuDe = ref(null);
const menuEl = ref(null);
onClickOutside(
  menuEl,
  () => {
    menuDe.value = null;
  },
  { ignore: ['[data-testid="motivo-opcoes"]'] }
);
const alternarMenu = id => {
  menuDe.value = menuDe.value === id ? null : id;
};

const criando = ref(false);
const criar = async name => {
  criando.value = false;
  await gravar(() => LostReasonsAPI.create({ name }));
};

const renomeando = ref(null);
const nomeNovo = ref('');
const salvando = ref(false);
const abrirRenomear = m => {
  renomeando.value = m;
  nomeNovo.value = m.name;
};
const podeRenomear = computed(() => {
  const nome = nomeNovo.value.trim();
  return !!nome && nome !== renomeando.value?.name && !salvando.value;
});
// Nome que já existe (o mesmo critério do backend: igual, sem espaços em volta) = fundir nele.
const destinoDaFusao = computed(() =>
  motivos.value.find(
    m => m.id !== renomeando.value?.id && m.name === nomeNovo.value.trim()
  )
);
const renomear = async () => {
  if (!podeRenomear.value) return;
  salvando.value = true;
  const { id } = renomeando.value;
  const destino = destinoDaFusao.value;
  await gravar(() =>
    destino
      ? LostReasonsAPI.fundir(id, destino.id)
      : LostReasonsAPI.update(id, { name: nomeNovo.value.trim() })
  );
  salvando.value = false;
  renomeando.value = null;
};

const arquivar = async (m, archived) => {
  menuDe.value = null;
  const ok = await gravar(() => LostReasonsAPI.update(m.id, { archived }));
  if (ok && archived) {
    oferecerDesfazer(t(`${P}.ARQUIVADO`, { nome: m.name }), () =>
      gravar(() => LostReasonsAPI.update(m.id, { archived: false }))
    );
  }
};

const excluindo = ref(null);
const pedirExclusao = m => {
  menuDe.value = null;
  excluindo.value = m;
};
const excluir = async () => {
  const { id } = excluindo.value;
  excluindo.value = null;
  const resposta = await gravar(() => LostReasonsAPI.delete(id));
  // passou a ter uso entre abrir a tela e excluir: o backend arquivou
  if (resposta?.data?.resultado === 'arquivado') {
    useAlert(t(`${P}.ARQUIVADO_EM_USO`));
  }
};

// Subir/descer entre os ativos (sem filtro): troca na hora e grava a ordem inteira, arquivados no fim.
const mover = async (m, passo) => {
  const lista = [...ativos.value];
  const indice = lista.indexOf(m);
  const alvo = indice + passo;
  if (alvo < 0 || alvo >= lista.length) return;
  [lista[indice], lista[alvo]] = [lista[alvo], lista[indice]];
  motivos.value = [...lista, ...arquivados.value];
  await gravar(() => LostReasonsAPI.reorder(motivos.value.map(x => x.id)), {
    recarregar: false,
  });
};
const podeMover = (m, passo) => {
  if (m.archived || busca.value.trim()) return false;
  const alvo = ativos.value.indexOf(m) + passo;
  return alvo >= 0 && alvo < ativos.value.length;
};

const avisoRenomear = m => {
  const destino = destinoDaFusao.value;
  if (destino) {
    return t(
      `${P}.FUNDIR.AVISO`,
      { n: m.leads_count, origem: m.name, destino: destino.name },
      m.leads_count
    );
  }
  return m.leads_count
    ? t(`${P}.RENOMEAR.AVISO`, { n: m.leads_count }, m.leads_count)
    : t(`${P}.RENOMEAR.AVISO_NENHUM`);
};

onMounted(carregar);
</script>

<template>
  <div class="h-full w-full overflow-y-auto bg-n-background p-4 sm:p-8">
    <div class="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <RamonPageHeader
        class="!mb-0"
        :title="t(`${P}.TITLE`)"
        :subtitle="t(`${P}.SUBTITLE`)"
        compact
      >
        <template #actions>
          <Button
            data-testid="motivos-novo"
            sm
            icon="i-lucide-plus"
            :label="t(`${P}.NOVO`)"
            @click="criando = true"
          />
        </template>
      </RamonPageHeader>

      <div
        v-if="carregando && !motivos.length && !erro"
        data-testid="motivos-carregando"
        :class="CARTAO"
        class="flex flex-col gap-3"
      >
        <span v-for="n in 5" :key="n" :class="ESQUELETO" class="h-8" />
      </div>
      <div
        v-else-if="erro"
        :class="[AVISO, TOM.ruby]"
        class="flex items-center gap-2 self-start"
      >
        <span>{{ t(`${P}.ERRO`) }}</span>
        <Button
          link
          xs
          data-testid="motivos-tentar"
          :label="t(`${P}.TENTAR`)"
          @click="carregar"
        />
      </div>
      <EstadoVazio
        v-else-if="!motivos.length"
        data-testid="motivos-vazio"
        :class="CARTAO"
        icone="i-lucide-circle-x"
        :titulo="t(`${P}.VAZIO_TITULO`)"
        :texto="t(`${P}.VAZIO_TEXTO`)"
      >
        <Button
          class="mt-3"
          sm
          :label="t(`${P}.NOVO`)"
          @click="criando = true"
        />
      </EstadoVazio>
      <label v-if="motivos.length" :class="ROTULO" class="w-full max-w-xs">
        {{ t(`${P}.BUSCA`) }}
        <input
          v-model="busca"
          data-testid="motivos-busca"
          type="search"
          :class="CAMPO"
          :placeholder="t(`${P}.BUSCA_EXEMPLO`)"
        />
      </label>
      <section
        v-if="motivos.length && !erro"
        :class="[CARTAO, carregando ? RECARREGANDO : '']"
        class="!p-0"
      >
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-n-weak" :class="TITULO">
              <th scope="col" class="px-4 py-2.5 font-semibold">
                {{ t(`${P}.COL.MOTIVO`) }}
              </th>
              <th scope="col" class="px-4 py-2.5 text-right font-semibold">
                {{ t(`${P}.COL.LEADS`) }}
              </th>
              <th scope="col" class="w-px px-4 py-2.5">
                <span class="sr-only">{{ t(`${P}.COL.ACOES`) }}</span>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-n-weak">
            <template v-for="m in linhas" :key="m.id">
              <tr v-if="m.divisor" :class="TEXTO_UI">
                <th
                  scope="rowgroup"
                  colspan="3"
                  class="px-4 py-2 text-left font-normal"
                >
                  <button
                    type="button"
                    data-testid="motivos-arquivados"
                    class="flex items-center gap-1.5 rounded-md font-medium text-n-slate-11 hover:text-n-slate-12"
                    :class="FOCO_ANEL"
                    :aria-expanded="mostraArquivados"
                    @click="abertos = !abertos"
                  >
                    <span
                      class="size-4"
                      :class="
                        mostraArquivados
                          ? 'i-lucide-chevron-down'
                          : 'i-lucide-chevron-right'
                      "
                      aria-hidden="true"
                    />
                    {{ t(`${P}.ARQUIVADOS`, { n: arquivadosVistos.length }) }}
                  </button>
                </th>
              </tr>
              <tr v-else data-testid="motivo-linha" :class="TEXTO_UI">
                <th scope="row" class="px-4 py-3 text-left font-normal">
                  <span class="flex flex-wrap items-center gap-2">
                    <span
                      :class="
                        m.archived ? 'text-n-slate-11' : 'text-n-slate-12'
                      "
                    >
                      {{ m.name }}
                    </span>
                    <span v-if="m.archived" :class="CHIP_NEUTRO">
                      {{ t(`${P}.ARQUIVADO_CHIP`) }}
                    </span>
                    <span
                      v-if="m.do_sistema"
                      :class="CHIP_NEUTRO"
                      :title="t(`${P}.SISTEMA_DICA`)"
                    >
                      {{ t(`${P}.SISTEMA_CHIP`) }}
                    </span>
                  </span>
                </th>
                <td
                  class="px-4 py-3 text-right font-mono tabular-nums text-n-slate-12"
                >
                  {{ m.leads_count }}
                </td>
                <td class="px-4 py-3">
                  <div class="relative flex items-center justify-end gap-1">
                    <button
                      type="button"
                      data-testid="motivo-subir"
                      :class="BOTAO_ICONE"
                      :disabled="!podeMover(m, -1)"
                      :aria-label="t(`${P}.SUBIR`, { nome: m.name })"
                      :title="t(`${P}.SUBIR`, { nome: m.name })"
                      @click="mover(m, -1)"
                    >
                      <span
                        class="i-lucide-arrow-up size-4"
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      data-testid="motivo-descer"
                      :class="BOTAO_ICONE"
                      :disabled="!podeMover(m, 1)"
                      :aria-label="t(`${P}.DESCER`, { nome: m.name })"
                      :title="t(`${P}.DESCER`, { nome: m.name })"
                      @click="mover(m, 1)"
                    >
                      <span
                        class="i-lucide-arrow-down size-4"
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      data-testid="motivo-renomear"
                      :class="BOTAO_ICONE"
                      :disabled="m.do_sistema"
                      :aria-label="t(`${P}.RENOMEAR.BOTAO`, { nome: m.name })"
                      :title="
                        m.do_sistema
                          ? t(`${P}.SISTEMA_DICA`)
                          : t(`${P}.RENOMEAR.BOTAO`, { nome: m.name })
                      "
                      @click="abrirRenomear(m)"
                    >
                      <span class="i-lucide-pencil size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      data-testid="motivo-opcoes"
                      :class="BOTAO_ICONE"
                      :aria-label="t(`${P}.OPCOES`, { nome: m.name })"
                      :title="t(`${P}.OPCOES`, { nome: m.name })"
                      :aria-expanded="menuDe === m.id"
                      @click.stop="alternarMenu(m.id)"
                    >
                      <span
                        class="i-lucide-ellipsis size-4"
                        aria-hidden="true"
                      />
                    </button>
                    <div
                      v-if="menuDe === m.id"
                      :ref="el => (menuEl = el)"
                      role="menu"
                      :class="MENU_FLUTUANTE"
                      class="absolute right-0 top-full mt-1 w-48"
                      @keydown.esc="menuDe = null"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        :data-testid="
                          m.archived ? 'motivo-reativar' : 'motivo-arquivar'
                        "
                        :class="ITEM_MENU"
                        @click="arquivar(m, !m.archived)"
                      >
                        {{
                          m.archived ? t(`${P}.REATIVAR`) : t(`${P}.ARQUIVAR`)
                        }}
                      </button>
                      <button
                        v-if="!m.em_uso"
                        type="button"
                        role="menuitem"
                        data-testid="motivo-excluir"
                        :class="ITEM_PERIGO"
                        @click="pedirExclusao(m)"
                      >
                        {{ t(`${P}.EXCLUIR`) }}
                      </button>
                    </div>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </section>
    </div>

    <NamePromptModal
      v-if="criando"
      :title="t(`${P}.NOVO`)"
      :placeholder="t(`${P}.NOVO_EXEMPLO`)"
      :confirm-label="t(`${P}.CRIAR`)"
      @confirm="criar"
      @cancel="criando = false"
    />

    <Janela
      v-if="renomeando"
      :titulo="t(`${P}.RENOMEAR.TITULO`)"
      @cancel="renomeando = null"
    >
      <label :class="ROTULO">
        {{ t(`${P}.RENOMEAR.ROTULO`) }}
        <input
          v-model="nomeNovo"
          data-testid="renomear-campo"
          maxlength="255"
          :class="CAMPO"
        />
      </label>
      <p
        data-testid="renomear-aviso"
        class="mt-3 text-n-slate-11"
        :class="TEXTO_UI"
      >
        {{ avisoRenomear(renomeando) }}
      </p>
      <div :class="RODAPE_JANELA">
        <Button
          sm
          faded
          slate
          :label="t('RAMON.MODAL.CANCEL')"
          @click="renomeando = null"
        />
        <Button
          data-testid="renomear-confirmar"
          sm
          :label="
            destinoDaFusao
              ? t(`${P}.FUNDIR.BOTAO`, { destino: destinoDaFusao.name })
              : t(`${P}.RENOMEAR.CONFIRMAR`)
          "
          :color="destinoDaFusao ? 'ruby' : 'blue'"
          :class="destinoDaFusao ? BOTAO_PERIGO : ''"
          :disabled="!podeRenomear"
          :is-loading="salvando"
          @click="renomear"
        />
      </div>
    </Janela>

    <ConfirmModal
      v-if="excluindo"
      :title="t(`${P}.EXCLUIR_TITULO`)"
      :message="t(`${P}.EXCLUIR_TEXTO`, { nome: excluindo.name })"
      :confirm-label="t(`${P}.EXCLUIR`)"
      @confirm="excluir"
      @cancel="excluindo = null"
    />
  </div>
</template>
