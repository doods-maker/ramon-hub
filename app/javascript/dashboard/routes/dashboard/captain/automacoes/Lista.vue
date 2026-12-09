<script setup>
// Automações (mockup tela 1). Aba "Meus fluxos": 4 números, a lista com
// liga/desliga e o que rodou hoje. Aba "Do sistema" (B3, spec §7/§8): o
// desenho só-leitura das 29 automações que ainda rodam no código, em grupos —
// sem chave liga/desliga, selo em quem sai para fora sem uma pessoa no meio e
// "Hoje" só onde o código tem contador barato (senão "—").
// 08/10: 22 com o selo "regra fixa (fica no código)"; as 7 do fluxo, "roda no fluxo". Clique = a ficha.
import { computed, onMounted, ref, watch } from 'vue';
import { onClickOutside, useEventListener } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import ConfirmModal from 'dashboard/routes/dashboard/ramon/components/ConfirmModal.vue';
import AvisoFalha from 'dashboard/routes/dashboard/ramon/components/AvisoFalha.vue';
import RamonFluxosAPI from 'dashboard/api/ramonFluxos';
import {
  ABA_PAGINA,
  ABA_PAGINA_ATIVA,
  ABA_PAGINA_INATIVA,
  AVISO,
  CAMPO,
  CHIP_20,
  CHIP_NEUTRO,
  ESQUELETO,
  FOCO_ANEL,
  ITEM_MENU,
  ITEM_PERIGO,
  MENU,
  SOBRESCRITO,
  SOMBRA_XS,
  TABELA_TH,
  TEXTO_META,
  TEXTO_TITULO,
  TEXTO_UI,
  TOM,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { formatoUltima, GRUPOS_SISTEMA, statusDoFluxo } from './fluxo';
import Chave from './Chave.vue';
import GatilhoCelula from './GatilhoCelula.vue';
import NovoFluxo from './NovoFluxo.vue';

defineOptions({ name: 'CaptainAutomacoes' });

const K = 'CAPTAIN_RAMON.FLUXOS';
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const { accountScopedRoute } = useAccount();

const fluxos = ref([]);
const resumo = ref({});
const erro = ref(false);
// "nenhum fluxo" e os números só depois da 1ª resposta; recarregar (após ligar) não apaga a lista.
const carregado = ref(false);
const novo = ref(false);
const criando = ref(false);
// ?aba=sistema: o "Voltar" do desenho do sistema cai de novo nesta aba
const abaDaUrl = () => (route.query.aba === 'sistema' ? 'sistema' : 'meus');
const aba = ref(abaDaUrl());
// a aba segue o endereço (ex.: clicar "Automações" na lateral estando em ?aba=sistema)
watch(
  () => route.query.aba,
  () => {
    aba.value = abaDaUrl();
  }
);
// busca por nome, sem acento nem caixa
const busca = ref('');
const limpo = txt =>
  String(txt).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const achados = origem =>
  fluxos.value.filter(
    f =>
      (f.origem === 'sistema') === (origem === 'sistema') &&
      limpo(f.nome).includes(limpo(busca.value.trim()))
  );
const totalMeus = computed(
  () => fluxos.value.filter(f => f.origem !== 'sistema').length
);
const meus = computed(() => achados('meus'));
const doSistema = computed(() => achados('sistema'));
// "Do sistema" em grupos (GRUPOS_SISTEMA = ordem da tela); grupo vazio não aparece
const gruposSistema = computed(() =>
  GRUPOS_SISTEMA.map(chave => ({
    chave,
    fluxos: doSistema.value.filter(f => f.grupo === chave),
  })).filter(g => g.fluxos.length)
);

const carregar = async () => {
  erro.value = false;
  try {
    const { data } = await RamonFluxosAPI.get();
    fluxos.value = data.payload;
    resumo.value = data.resumo;
    carregado.value = true;
  } catch (e) {
    erro.value = true;
  }
};
onMounted(carregar);

const abrirEditor = id =>
  router.push(accountScopedRoute('captain_automacoes_editor', { fluxoId: id }));

// fluxo com falha nas 24 h abre a última execução que falhou (real, não ensaio); sem ela, o editor
const abrir = async f => {
  if (f.falharam_24h) {
    try {
      const { data } = await RamonFluxosAPI.execucoes(f.id, {
        status: 'falhou',
      });
      const exec = data.payload.find(e => !e.ensaio);
      if (exec) {
        router.push(
          accountScopedRoute('captain_automacoes_execucao', {
            fluxoId: f.id,
            execId: exec.id,
          })
        );
        return;
      }
    } catch (e) {
      // sem a execução, cai no editor
    }
  }
  abrirEditor(f.id);
};

const ligar = async (fluxo, ativo) => {
  try {
    await RamonFluxosAPI.update(fluxo.id, { ativo });
  } catch (e) {
    useAlert(t(`${K}.EDITOR.ERRO_SALVAR`));
  } finally {
    carregar();
  }
};

// clique duplo no modelo não cria dois fluxos
const criar = async modelo => {
  if (criando.value) return;
  criando.value = true;
  try {
    const { data } = await RamonFluxosAPI.create({
      nome: t(`${K}.MODELOS.${modelo.chave}.NOME`),
      limite_dia: modelo.limite_dia ?? null,
      rascunho: modelo.desenho,
    });
    abrirEditor(data.id);
  } catch (e) {
    useAlert(t(`${K}.ERRO_CRIAR`));
  } finally {
    criando.value = false;
  }
};

const TRACO = '—';
const SELO_STATUS = {
  ligada: { chip: `${CHIP_20} ${TOM.teal}`, chave: 'OK' },
  desligada: { chip: CHIP_NEUTRO, chave: 'DESLIGADO' },
  erro: { chip: `${CHIP_20} ${TOM.ruby}`, chave: 'ERRO' },
  sombra: { chip: `${CHIP_20} ${TOM.amber}`, chave: 'SOMBRA' },
};
const selo = f => SELO_STATUS[statusDoFluxo(f)];
const subtitulo = f =>
  f.versao
    ? t(`${K}.VERSAO_EDITADO`, {
        versao: f.versao,
        data: new Date(f.editado_em).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
        }),
      })
    : t(`${K}.NUNCA_PUBLICADO`);
// "Última execução": a hora do "· falhou" é a da última execução (o hub não guarda a da falha)
const ultima = f => {
  const u = formatoUltima(f.ultima_em);
  if (u.tipo === 'nunca') return t(`${K}.ULTIMA.NUNCA`);
  if (f.falharam_24h)
    return t(`${K}.ULTIMA.FALHOU`, {
      hora: u.hora,
    });
  if (u.tipo === 'relativo')
    return t(`${K}.ULTIMA.HA_${u.unidade.toUpperCase()}`, { n: u.n });
  if (u.tipo === 'ontem') return t(`${K}.ULTIMA.ONTEM`, { hora: u.hora });
  return `${u.data} ${u.hora}`;
};
// "Hoje / limite" do sistema; sem contador barato o back manda hoje = null
const hojeLimite = f => {
  if (f.hoje == null) return TRACO;
  return f.limite_dia ? `${f.hoje} / ${f.limite_dia}` : String(f.hoje);
};
// a aba vai para o endereço (recarregar e link compartilhado mantêm a aba)
const trocarAba = nova => {
  aba.value = nova;
  const { aba: _, ...resto } = route.query;
  router.replace({
    query: nova === 'sistema' ? { ...resto, aba: nova } : resto,
  });
};
// o que o número do sistema conta (cada um conta uma coisa diferente)
const hojeTitulo = f =>
  f.hoje == null
    ? t(`${K}.SISTEMA.SEM_CONTADOR`)
    : t(`${K}.SISTEMA.HOJE_DE.${f.sistema_chave}`);

// ⋯ da linha: menu fixo (a caixa da tabela corta o que passa dela)
const menu = ref(null);
const menuEl = ref(null);
const fecharMenu = () => {
  menu.value = null;
};
// o botão ⋯ fica de fora: clicar de novo nele fecha pelo abrirMenu
onClickOutside(menuEl, fecharMenu, {
  ignore: ['[data-testid="fluxo-opcoes"]'],
});
useEventListener(window, 'scroll', fecharMenu, true);
useEventListener(window, 'resize', fecharMenu);
useEventListener(window, 'keydown', e => e.key === 'Escape' && fecharMenu());
watch([aba, busca], fecharMenu);
const abrirMenu = (f, ev) => {
  const r = ev.currentTarget.getBoundingClientRect();
  menu.value =
    menu.value?.f.id === f.id
      ? null
      : { f, top: r.bottom + 4, right: window.innerWidth - r.right };
};
const excluindo = ref(null);
const pedirExclusao = f => {
  menu.value = null;
  excluindo.value = f;
};
const excluir = async () => {
  const f = excluindo.value;
  excluindo.value = null;
  try {
    await RamonFluxosAPI.delete(f.id);
  } catch (e) {
    useAlert(t(`${K}.EDITOR.ERRO_SALVAR`));
  } finally {
    carregar();
  }
};
const TD =
  'h-14 overflow-hidden text-ellipsis whitespace-nowrap border-b border-n-weak px-3 group-last:border-b-0';
// cor e tamanho do texto: uma de cada por célula (as que trazem a sua usam TD puro)
const TDC = `${TD} text-[13px] text-n-slate-11`;
const ABAS = [
  ['meus', 'ABA_MEUS', 'aba-meus'],
  ['sistema', 'ABA_SISTEMA', 'aba-sistema'],
];
const linkFalharam = computed(() =>
  accountScopedRoute(
    'captain_execucoes_automacoes',
    {},
    { status: 'falhou', periodo: '24h' }
  )
);
const NUMEROS = [
  ['LIGADOS', 'ligados'],
  ['HOJE', 'hoje'],
  ['ESPERANDO', 'esperando'],
  ['FALHARAM', 'falharam_24h'],
];
</script>

<template>
  <section class="flex h-full w-full flex-col overflow-hidden bg-n-canvas">
    <div
      class="flex h-[52px] shrink-0 items-center gap-2 border-b border-n-weak px-4"
    >
      <h1 :class="TEXTO_TITULO" class="shrink-0 text-n-slate-12">
        {{ t(`${K}.TITULO`) }}
      </h1>
      <span class="min-w-0 truncate text-[13px] text-n-slate-10">
        {{ t(`${K}.DICA`) }}
      </span>
      <span class="grow" />
      <label class="relative w-56 shrink">
        <i
          class="i-lucide-search absolute left-[11px] top-1/2 size-4 -translate-y-1/2 text-n-slate-10"
        />
        <input
          v-model="busca"
          data-testid="busca-fluxos"
          type="search"
          :class="CAMPO"
          class="!pl-[34px]"
          :aria-label="t(`${K}.BUSCAR`)"
          :placeholder="t(`${K}.BUSCAR`)"
        />
      </label>
      <Button
        sm
        trailing-icon
        icon="i-lucide-plus"
        :label="t(`${K}.NOVO`)"
        @click="novo = true"
      />
    </div>
    <div
      class="flex h-11 shrink-0 items-stretch gap-1 border-b border-n-weak px-4"
    >
      <button
        v-for="[chave, rotulo, testid] in ABAS"
        :key="chave"
        type="button"
        :data-testid="testid"
        :class="[
          ABA_PAGINA,
          aba === chave ? ABA_PAGINA_ATIVA : ABA_PAGINA_INATIVA,
        ]"
        @click="trocarAba(chave)"
      >
        {{ t(`${K}.${rotulo}`) }}
        <span
          v-if="carregado"
          class="font-mono text-xs tabular-nums text-n-slate-10"
        >
          {{ chave === 'meus' ? meus.length : doSistema.length }}
        </span>
      </button>
    </div>

    <div class="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
      <AvisoFalha
        v-if="erro"
        :frase="t('CAPTAIN_RAMON.LOAD_ERROR')"
        @tentar="carregar"
      />

      <template v-if="erro && !carregado" />

      <template v-else-if="aba === 'meus'">
        <div data-testid="fluxos-resumo" class="grid grid-cols-4 gap-3">
          <!-- IA-10: "Falharam 24h" leva ao Histórico → Automações já filtrado (Astryx "Números") -->
          <component
            :is="campo === 'falharam_24h' ? 'router-link' : 'div'"
            v-for="[rotulo, campo] in NUMEROS"
            :key="campo"
            v-bind="campo === 'falharam_24h' ? { to: linkFalharam } : {}"
            :data-testid="`fluxos-numero-${campo}`"
            :class="[
              SOMBRA_XS,
              campo === 'falharam_24h' && [
                FOCO_ANEL,
                'hover:border-n-strong hover:bg-n-alpha-1',
              ],
            ]"
            class="block rounded-xl border border-n-weak bg-n-solid-1 px-3.5 py-3"
          >
            <span :class="TEXTO_META" class="block text-n-slate-10">
              {{ t(`${K}.RESUMO.${rotulo}`) }}
            </span>
            <span
              v-if="!carregado"
              data-testid="fluxos-numero-carregando"
              class="mt-1 h-7 w-10"
              :class="ESQUELETO"
            />
            <span
              v-else
              class="mt-1 block font-mono text-xl font-medium leading-7 tabular-nums"
              :class="
                campo === 'falharam_24h' && resumo[campo]
                  ? 'text-[rgb(var(--ramon-perigo-texto))]'
                  : 'text-n-slate-12'
              "
            >
              {{ resumo[campo] ?? 0 }}
              <small
                v-if="campo === 'ligados'"
                class="font-sans text-xs font-normal text-n-slate-10"
              >
                {{ t(`${K}.RESUMO.DE`, { total: totalMeus }) }}
              </small>
            </span>
          </component>
        </div>

        <div
          v-if="!carregado"
          data-testid="fluxos-carregando"
          aria-busy="true"
          class="overflow-hidden rounded-xl border border-n-weak bg-n-solid-1"
        >
          <div
            v-for="n in 3"
            :key="n"
            class="flex h-14 items-center gap-3 border-b border-n-weak px-4 last:border-b-0"
          >
            <span class="h-4 w-8 shrink-0" :class="ESQUELETO" />
            <span class="h-3 w-1/3" :class="ESQUELETO" />
            <span class="ml-auto h-3 w-16" :class="ESQUELETO" />
          </div>
        </div>

        <p
          v-else-if="!meus.length"
          data-testid="fluxos-vazio"
          :class="TEXTO_UI"
          class="text-n-slate-10"
        >
          {{ t(`${K}.VAZIO`) }}
        </p>

        <div
          v-else
          class="overflow-hidden rounded-xl border border-n-weak bg-n-solid-1"
        >
          <table class="w-full table-fixed border-separate border-spacing-0">
            <colgroup>
              <col class="w-16" />
              <col />
              <col class="w-[250px]" />
              <col class="w-[132px]" />
              <col class="w-[150px]" />
              <col class="w-24" />
              <col class="w-11" />
            </colgroup>
            <thead>
              <tr class="ramon-column">
                <th :class="TABELA_TH">
                  <span class="sr-only">{{ t(`${K}.TABELA.LIGADA`) }}</span>
                </th>
                <th :class="TABELA_TH">{{ t(`${K}.TABELA.FLUXO`) }}</th>
                <th :class="TABELA_TH">{{ t(`${K}.TABELA.GATILHO`) }}</th>
                <th :class="TABELA_TH">{{ t(`${K}.TABELA.STATUS`) }}</th>
                <th :class="TABELA_TH">{{ t(`${K}.TABELA.ULTIMA`) }}</th>
                <th :class="TABELA_TH" class="text-right">
                  {{ t(`${K}.TABELA.HOJE`) }}
                </th>
                <th :class="TABELA_TH">
                  <span class="sr-only">{{ t(`${K}.TABELA.ACOES`) }}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="f in meus"
                :key="f.id"
                data-testid="fluxo-linha"
                class="group cursor-pointer hover:bg-n-hover"
                @click="abrir(f)"
              >
                <td :class="TDC" class="pl-4" @click.stop>
                  <Chave
                    :model-value="f.ativo"
                    :disabled="!f.versao"
                    :title="f.versao ? '' : t(`${K}.PUBLIQUE_ANTES`)"
                    :rotulo="t(`${K}.LINHA.LIGAR`, { nome: f.nome })"
                    @update:model-value="v => ligar(f, v)"
                  />
                </td>
                <td :class="TDC">
                  <span class="block truncate font-medium text-n-slate-12">
                    {{ f.nome }}
                  </span>
                  <span
                    :class="TEXTO_META"
                    class="block truncate text-n-slate-10"
                  >
                    {{ subtitulo(f) }}
                  </span>
                </td>
                <td :class="TDC">
                  <GatilhoCelula :fluxo="f" />
                </td>
                <td :class="TDC">
                  <span
                    data-testid="fluxo-status"
                    :class="selo(f).chip"
                    :title="
                      f.falharam_24h
                        ? t(`${K}.SELO.FALHOU`, { n: f.falharam_24h })
                        : undefined
                    "
                  >
                    <i class="size-1.5 rounded-full bg-current" />
                    {{ t(`${K}.SELO.${selo(f).chave}`) }}
                  </span>
                </td>
                <td :class="TDC">
                  <span
                    data-testid="fluxo-ultima"
                    class="text-xs"
                    :class="[
                      f.ultima_em
                        ? 'font-mono tabular-nums'
                        : 'font-sans text-n-slate-10',
                      f.ultima_em && !f.falharam_24h && 'text-n-slate-11',
                      f.ultima_em &&
                        f.falharam_24h &&
                        'text-[rgb(var(--ramon-perigo-texto))]',
                    ]"
                  >
                    {{ ultima(f) }}
                  </span>
                </td>
                <td
                  data-testid="fluxo-hoje"
                  :class="[
                    TD,
                    f.hoje
                      ? 'font-medium text-n-slate-12'
                      : 'font-normal text-n-slate-10',
                  ]"
                  class="text-right font-mono text-[13px] tabular-nums"
                  :title="
                    f.limite_dia
                      ? t(`${K}.TABELA.HOJE_TITULO`, {
                          hoje: f.hoje,
                          limite: f.limite_dia,
                        })
                      : undefined
                  "
                >
                  {{ f.hoje }}
                </td>
                <td :class="TDC" class="px-2" @click.stop>
                  <button
                    type="button"
                    data-testid="fluxo-opcoes"
                    :aria-label="t(`${K}.LINHA.OPCOES`, { nome: f.nome })"
                    :class="[
                      FOCO_ANEL,
                      menu?.f.id === f.id
                        ? 'visible'
                        : 'invisible group-hover:visible group-focus-within:visible',
                    ]"
                    class="grid size-6 place-items-center rounded-md text-n-slate-10 hover:bg-n-hover focus-visible:visible"
                    @click="abrirMenu(f, $event)"
                  >
                    <i class="i-lucide-ellipsis size-4" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <template v-else>
        <p
          data-testid="sistema-explica"
          :class="[AVISO, TOM.blue]"
          class="leading-relaxed"
        >
          {{ t(`${K}.SISTEMA.EXPLICA`) }}
        </p>
        <div
          class="overflow-hidden rounded-xl border border-n-weak bg-n-solid-1"
        >
          <table class="w-full table-fixed border-separate border-spacing-0">
            <colgroup>
              <col />
              <col class="w-[250px]" />
              <col class="w-[132px]" />
              <col class="w-[220px]" />
            </colgroup>
            <thead>
              <tr class="ramon-column">
                <th :class="TABELA_TH">{{ t(`${K}.TABELA.FLUXO`) }}</th>
                <th :class="TABELA_TH">{{ t(`${K}.TABELA.GATILHO`) }}</th>
                <th :class="TABELA_TH">{{ t(`${K}.TABELA.HOJE_LIMITE`) }}</th>
                <th :class="TABELA_TH" />
              </tr>
            </thead>
            <tbody
              v-for="g in gruposSistema"
              :key="g.chave"
              :data-testid="`sistema-grupo-${g.chave}`"
            >
              <tr>
                <td
                  colspan="4"
                  :class="SOBRESCRITO"
                  class="px-3 pb-1.5 pt-5 text-n-slate-10"
                >
                  {{ t(`${K}.SISTEMA.GRUPOS.${g.chave}`) }}
                </td>
              </tr>
              <tr
                v-for="f in g.fluxos"
                :key="f.id"
                data-testid="sistema-linha"
                class="group cursor-pointer hover:bg-n-hover"
                @click="abrirEditor(f.id)"
              >
                <td :class="TDC">
                  <span class="block truncate font-medium text-n-slate-12">
                    {{ f.nome }}
                    <span
                      v-if="f.alcance"
                      data-testid="sistema-alcance"
                      :class="[CHIP_20, TOM.amber]"
                      class="ml-2 whitespace-nowrap align-middle"
                    >
                      <i class="i-lucide-triangle-alert size-3" />
                      {{ t(`${K}.SISTEMA.ALCANCE.${f.alcance}`) }}
                    </span>
                  </span>
                  <span
                    :class="TEXTO_META"
                    class="block truncate text-n-slate-10"
                  >
                    {{ f.resumo }}
                  </span>
                </td>
                <td :class="TDC">
                  <GatilhoCelula :fluxo="f" />
                </td>
                <td
                  :class="TD"
                  class="font-mono text-xs tabular-nums text-n-slate-11"
                  :title="hojeTitulo(f)"
                >
                  {{ hojeLimite(f) }}
                </td>
                <td :class="TDC">
                  <span
                    v-if="f.fixa"
                    data-testid="sistema-fixa"
                    :class="CHIP_NEUTRO"
                    class="whitespace-nowrap"
                    :title="t(`${K}.SISTEMA.FIXA_DICA`)"
                  >
                    {{ t(`${K}.SELO.REGRA_FIXA`) }}
                  </span>
                  <span
                    v-else
                    data-testid="sistema-no-fluxo"
                    :class="[CHIP_20, TOM.teal]"
                    class="whitespace-nowrap"
                  >
                    {{ t(`${K}.SELO.NO_FLUXO`) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>

    <div
      v-if="menu"
      ref="menuEl"
      data-testid="fluxo-menu"
      class="fixed z-20 w-48"
      :class="MENU"
      :style="{ top: `${menu.top}px`, right: `${menu.right}px` }"
    >
      <button type="button" :class="ITEM_MENU" @click="abrirEditor(menu.f.id)">
        {{ t(`${K}.LINHA.ABRIR`) }}
      </button>
      <button type="button" :class="ITEM_PERIGO" @click="pedirExclusao(menu.f)">
        {{ t(`${K}.EDITOR.EXCLUIR_FLUXO`) }}
      </button>
    </div>

    <ConfirmModal
      v-if="excluindo"
      :title="t(`${K}.EDITOR.EXCLUIR_TITULO`)"
      :message="t(`${K}.EDITOR.EXCLUIR_MSG`)"
      :confirm-label="t(`${K}.EDITOR.EXCLUIR_FLUXO`)"
      @confirm="excluir"
      @cancel="excluindo = null"
    />

    <NovoFluxo
      v-if="novo"
      :ocupado="criando"
      @criar="criar"
      @fechar="novo = false"
    />
  </section>
</template>
