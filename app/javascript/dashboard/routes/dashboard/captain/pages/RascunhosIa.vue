<script setup>
// IA-08: os rascunhos da IA que a equipe editou ou descartou, numa tabela densa (Astryx table-inbox):
// quando, contato, o que a IA escreveu e o que foi enviado. "Abrir conversa" leva ao atendimento;
// "Virar caso de teste" (admin, como os Casos) abre o formulário dos Casos já preenchido.
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAdmin } from 'dashboard/composables/useAdmin';
import RamonIaRascunhosAPI from 'dashboard/api/ramonIaRascunhos';
import AvisoFalha from 'dashboard/routes/dashboard/ramon/components/AvisoFalha.vue';
import EstadoVazio from 'dashboard/routes/dashboard/ramon/components/EstadoVazio.vue';
import { useAbrirNoFunil } from 'dashboard/routes/dashboard/ramon/composables/useAbrirNoFunil';
import {
  ESQUELETO,
  LINK,
  RECARREGANDO,
  TABELA,
  TABELA_NUMERO,
  TABELA_TD,
  TABELA_TH,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { casoDoRascunho } from './rascunhos';
import { fmtHora } from './execucoes';

const props = defineProps({
  desfecho: { type: String, required: true },
  periodo: { type: String, required: true },
});

const { t } = useI18n();
const router = useRouter();
const { accountScopedRoute } = useAccount();
const { isAdmin } = useAdmin();
const { abrirNaCaixa } = useAbrirNoFunil();

const items = ref(null);
// linha aberta mostra o texto inteiro (fechada, 3 linhas)
const aberto = ref(null);
const alternar = id => {
  aberto.value = aberto.value === id ? null : id;
};
const texto = id =>
  aberto.value === id ? 'whitespace-pre-line' : 'line-clamp-3';
const carregando = ref(false);
const erro = ref(false);

const carregar = async () => {
  carregando.value = true;
  erro.value = false;
  try {
    const { data } = await RamonIaRascunhosAPI.list({
      desfecho: props.desfecho,
      periodo: props.periodo,
    });
    items.value = data.items;
  } catch (e) {
    erro.value = true;
  } finally {
    carregando.value = false;
  }
};
watch(() => [props.desfecho, props.periodo], carregar, { immediate: true });

const virarCaso = item =>
  router.push({
    ...accountScopedRoute('captain_assistants_casos_teste_index', {
      assistantId: item.assistant_id,
    }),
    state: { casoRascunho: casoDoRascunho(item, t) },
  });
</script>

<template>
  <div class="flex flex-col gap-3">
    <AvisoFalha
      v-if="erro"
      :frase="t('INTEL.RASCUNHOS.ERRO')"
      @tentar="carregar"
    />

    <div
      v-if="items === null && !erro"
      aria-busy="true"
      data-testid="rascunhos-carregando"
      class="flex flex-col gap-2"
    >
      <span v-for="n in 3" :key="n" class="h-8 w-full" :class="ESQUELETO" />
    </div>

    <EstadoVazio
      v-else-if="items && !items.length"
      data-testid="rascunhos-vazio"
      icone="i-lucide-inbox"
      :titulo="t(`INTEL.RASCUNHOS.VAZIO_TITULO.${desfecho}`)"
      :texto="t('INTEL.RASCUNHOS.VAZIO_TEXTO')"
    />

    <div
      v-else-if="items"
      class="overflow-x-auto"
      :class="{ [RECARREGANDO]: carregando }"
    >
      <table :class="TABELA">
        <thead>
          <tr>
            <th :class="[TABELA_TH, TABELA_NUMERO]">
              {{ t('INTEL.RASCUNHOS.QUANDO') }}
            </th>
            <th :class="TABELA_TH">{{ t('INTEL.RASCUNHOS.CONTATO') }}</th>
            <th :class="TABELA_TH">{{ t('INTEL.RASCUNHOS.RASCUNHO') }}</th>
            <th :class="TABELA_TH">{{ t('INTEL.RASCUNHOS.ENVIADA') }}</th>
            <th :class="TABELA_TH">
              <span class="sr-only">{{ t('INTEL.RASCUNHOS.ACOES') }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in items"
            :key="item.nota_id"
            data-testid="rascunho-linha"
            class="group align-top cursor-pointer hover:bg-n-alpha-1"
            @click="alternar(item.nota_id)"
          >
            <td
              :class="[TABELA_TD, TABELA_NUMERO]"
              class="whitespace-nowrap py-2"
            >
              {{ fmtHora(item.criado_em * 1000) }}
            </td>
            <td :class="TABELA_TD" class="py-2 text-n-slate-12">
              {{ item.contato_nome || t('INTEL.RASCUNHOS.SEM_CONTATO') }}
            </td>
            <td :class="TABELA_TD" class="max-w-xs py-2">
              <p :class="texto(item.nota_id)">{{ item.rascunho }}</p>
            </td>
            <td :class="TABELA_TD" class="max-w-xs py-2 text-n-slate-12">
              <p :class="texto(item.nota_id)">
                {{ item.enviada || t('INTEL.RASCUNHOS.NADA_ENVIADO') }}
              </p>
            </td>
            <td :class="TABELA_TD" class="whitespace-nowrap py-2" @click.stop>
              <div class="flex flex-col items-start gap-1">
                <button
                  type="button"
                  data-testid="rascunho-expandir"
                  :class="LINK"
                  :aria-expanded="aberto === item.nota_id"
                  @click="alternar(item.nota_id)"
                >
                  {{
                    aberto === item.nota_id
                      ? t('INTEL.RASCUNHOS.RECOLHER')
                      : t('INTEL.RASCUNHOS.VER_INTEIRO')
                  }}
                </button>
                <button
                  type="button"
                  data-testid="rascunho-abrir"
                  :class="LINK"
                  @click="abrirNaCaixa(item.conversa_display_id)"
                >
                  {{ t('INTEL.RASCUNHOS.ABRIR_CONVERSA') }}
                </button>
                <button
                  v-if="isAdmin && item.assistant_id"
                  type="button"
                  data-testid="rascunho-virar-caso"
                  :class="LINK"
                  @click="virarCaso(item)"
                >
                  {{ t('INTEL.RASCUNHOS.VIRAR_CASO') }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
