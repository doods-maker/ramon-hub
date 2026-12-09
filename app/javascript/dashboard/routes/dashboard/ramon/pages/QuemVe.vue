<script setup>
// Quem vê o quê (Configurações, só leitura, só admin). Nenhuma regra nova: o backend manda os
// fatos (papel, times, caixas de que é membro, painel dos agentes) e a tela descreve as regras de
// hoje — telas pelo mesmo filtro do menu (telasDaPessoa) e conversas pela regra do
// Conversations::PermissionFilterService (admin vê tudo; agente vê as caixas de que é membro,
// o que é dele e a fila dos times; na Equipe só o que participa).
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import RamonQuemVeAPI from 'dashboard/api/ramonQuemVe';
import { useAccount } from 'dashboard/composables/useAccount';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import EstadoVazio from '../components/EstadoVazio.vue';
import { telasDaPessoa } from '../helpers/navIntranet';
import {
  AVISO,
  CARTAO,
  ESQUELETO,
  FOCO_ANEL,
  LINK,
  TEXTO_META,
  TEXTO_NOME,
  TEXTO_UI,
  TITULO,
  TOM,
} from '../helpers/ui';

defineOptions({ name: 'RamonQuemVe' });

const { t } = useI18n();
const { accountScopedRoute } = useAccount();

const pessoas = ref([]);
const carregando = ref(true);
const erro = ref(false);

const carregar = async () => {
  carregando.value = true;
  erro.value = false;
  try {
    const { data } = await RamonQuemVeAPI.carregar();
    pessoas.value = data.pessoas;
  } catch {
    erro.value = true;
  } finally {
    carregando.value = false;
  }
};

const nomesDasCaixas = caixas =>
  caixas
    .map(c =>
      c.escritorio
        ? `${c.nome} (${t('RAMON.QUEM_VE.CAIXA_ESCRITORIO')})`
        : c.nome
    )
    .join(', ');

// As telas de cada pessoa saem uma vez por linha (o mesmo filtro do menu).
const linhas = computed(() =>
  pessoas.value.map(pessoa => {
    const grupos = telasDaPessoa(pessoa);
    return {
      ...pessoa,
      grupos,
      resumo: t('RAMON.QUEM_VE.TELAS_RESUMO', {
        telas: grupos.reduce((n, g) => n + g.abas.length, 0),
        areas: grupos.length,
      }),
    };
  })
);

onMounted(carregar);
</script>

<template>
  <div class="h-full w-full overflow-y-auto bg-n-background p-4 sm:p-8">
    <div class="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <RamonPageHeader
        class="!mb-0"
        :title="t('RAMON.QUEM_VE.TITLE')"
        :subtitle="t('RAMON.QUEM_VE.SUBTITLE')"
        compact
      />

      <p
        data-testid="quem-ve-cobertura"
        class="m-0 max-w-3xl text-n-slate-11"
        :class="TEXTO_UI"
      >
        {{ t('RAMON.QUEM_VE.COBERTURA') }}
      </p>

      <div
        v-if="carregando && !pessoas.length"
        data-testid="quem-ve-carregando"
        :class="CARTAO"
        class="flex flex-col gap-3"
      >
        <span v-for="n in 4" :key="n" :class="ESQUELETO" class="h-10" />
      </div>
      <div
        v-else-if="erro"
        :class="[AVISO, TOM.ruby]"
        class="flex items-center gap-2 self-start"
      >
        <span>{{ t('RAMON.QUEM_VE.ERRO') }}</span>
        <Button
          link
          xs
          data-testid="quem-ve-tentar"
          :label="t('RAMON.QUEM_VE.TENTAR')"
          @click="carregar"
        />
      </div>
      <EstadoVazio
        v-else-if="!pessoas.length"
        :class="CARTAO"
        icone="i-lucide-users"
        :titulo="t('RAMON.QUEM_VE.VAZIO_TITULO')"
        :texto="t('RAMON.QUEM_VE.VAZIO_TEXTO')"
      >
        <router-link
          :to="accountScopedRoute('agent_list')"
          class="mt-3"
          :class="[LINK, TEXTO_UI]"
        >
          {{ t('RAMON.QUEM_VE.VAZIO_ACAO') }}
        </router-link>
      </EstadoVazio>
      <section v-else :class="CARTAO" class="!p-0 overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-n-weak" :class="TITULO">
              <th scope="col" class="px-4 py-2.5 font-semibold">
                {{ t('RAMON.QUEM_VE.COL.PESSOA') }}
              </th>
              <th scope="col" class="px-4 py-2.5 font-semibold">
                {{ t('RAMON.QUEM_VE.COL.CONVERSAS') }}
              </th>
              <th scope="col" class="px-4 py-2.5 font-semibold">
                {{ t('RAMON.QUEM_VE.COL.TELAS') }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-n-weak">
            <tr
              v-for="pessoa in linhas"
              :key="pessoa.id"
              data-testid="quem-ve-linha"
              class="align-top"
              :class="TEXTO_UI"
            >
              <th scope="row" class="px-4 py-3 text-left font-normal">
                <span
                  class="block font-medium text-n-slate-12"
                  :class="TEXTO_NOME"
                >
                  {{ pessoa.nome }}
                </span>
                <span class="block text-n-slate-11">
                  {{
                    pessoa.admin
                      ? t('RAMON.QUEM_VE.ADMIN')
                      : t('RAMON.QUEM_VE.AGENTE')
                  }}
                </span>
                <span class="block text-n-slate-11" :class="TEXTO_META">
                  {{
                    pessoa.times.length
                      ? t('RAMON.QUEM_VE.TIMES', {
                          times: pessoa.times.join(', '),
                        })
                      : t('RAMON.QUEM_VE.SEM_TIME')
                  }}
                </span>
              </th>
              <td class="px-4 py-3 text-n-slate-12">
                <p v-if="pessoa.admin" class="m-0">
                  {{ t('RAMON.QUEM_VE.CONVERSAS.TODAS') }}
                </p>
                <ul v-else class="m-0 flex list-none flex-col gap-1 p-0">
                  <li>
                    {{
                      pessoa.caixas.length
                        ? t('RAMON.QUEM_VE.CONVERSAS.CAIXAS', {
                            caixas: nomesDasCaixas(pessoa.caixas),
                          })
                        : t('RAMON.QUEM_VE.CONVERSAS.SEM_CAIXA')
                    }}
                  </li>
                  <li v-if="pessoa.times.length">
                    {{
                      t('RAMON.QUEM_VE.CONVERSAS.TIMES', {
                        times: pessoa.times.join(', '),
                      })
                    }}
                  </li>
                  <li>{{ t('RAMON.QUEM_VE.CONVERSAS.ATRIBUIDAS') }}</li>
                  <li class="text-n-slate-11">
                    {{ t('RAMON.QUEM_VE.CONVERSAS.EQUIPE') }}
                  </li>
                </ul>
              </td>
              <td class="px-4 py-3 text-n-slate-12">
                <details>
                  <summary
                    class="cursor-pointer rounded-sm text-n-slate-12"
                    :class="FOCO_ANEL"
                  >
                    {{ pessoa.resumo }}
                  </summary>
                  <ul class="m-0 mt-2 flex list-none flex-col gap-1 p-0">
                    <li v-for="grupo in pessoa.grupos" :key="grupo.key">
                      <span class="font-medium">{{
                        `${t(grupo.label)}:`
                      }}</span>
                      <span class="text-n-slate-11">
                        {{ grupo.abas.map(a => t(a.label)).join(', ') }}
                      </span>
                    </li>
                  </ul>
                </details>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  </div>
</template>
