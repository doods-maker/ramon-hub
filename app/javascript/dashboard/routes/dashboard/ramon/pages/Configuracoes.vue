<script setup>
// Intranet → Configurações (GL-17): um cartão por tela de configuração que já existe,
// agrupado. Os cartões saem de helpers/configuracoes; o cartão só aparece se a rota existe e a
// regra nativa (permissão, recurso da conta) deixa abrir — a mesma conta que o menu do Chatwoot faz.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAccount } from 'dashboard/composables/useAccount';
import { usePolicy } from 'dashboard/composables/usePolicy';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import { GRUPOS_CONFIGURACAO } from '../helpers/configuracoes';
import { linkDaAba } from '../helpers/navIntranet';
import { CARTAO_LINK, TEXTO_UI, TITULO, TITULO_CARTAO } from '../helpers/ui';

defineOptions({ name: 'RamonConfiguracoes' });

const { t } = useI18n();
const router = useRouter();
const { accountScopedRoute } = useAccount();
const { shouldShow } = usePolicy();

const P = 'RAMON.CONFIGURACOES';
const metas = Object.fromEntries(router.getRoutes().map(r => [r.name, r.meta]));
const abre = ({ name }) => {
  const meta = metas[name];
  return (
    !!meta &&
    shouldShow(meta.featureFlag, meta.permissions, meta.installationTypes)
  );
};

const grupos = computed(() =>
  GRUPOS_CONFIGURACAO.map(g => ({
    ...g,
    cartoes: g.cartoes.filter(abre),
  })).filter(g => g.cartoes.length)
);

const destino = cartao => {
  const { name, params, query } = linkDaAba(cartao);
  return accountScopedRoute(name, params, query);
};
</script>

<template>
  <div class="h-full w-full overflow-y-auto bg-n-background p-4 sm:p-8">
    <div class="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <RamonPageHeader
        class="!mb-0"
        :title="t('RAMON.CONFIGURACOES.TITLE')"
        :subtitle="t('RAMON.CONFIGURACOES.SUBTITLE')"
        compact
      />
      <section
        v-for="grupo in grupos"
        :key="grupo.chave"
        :aria-labelledby="`config-${grupo.chave}`"
      >
        <h2 :id="`config-${grupo.chave}`" class="mb-3" :class="TITULO">
          {{ t(`${P}.GRUPO.${grupo.chave}`) }}
        </h2>
        <ul class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          <li v-for="cartao in grupo.cartoes" :key="cartao.name">
            <router-link
              :to="destino(cartao)"
              data-testid="config-cartao"
              :class="CARTAO_LINK"
            >
              <span
                class="mt-0.5 size-5 shrink-0 text-n-slate-11"
                :class="cartao.icone"
                aria-hidden="true"
              />
              <span class="flex min-w-0 flex-col gap-1">
                <span :class="TITULO_CARTAO">
                  {{ t(`${P}.CARTAO.${cartao.chave}.TITULO`) }}
                </span>
                <span :class="TEXTO_UI" class="text-n-slate-11">
                  {{ t(`${P}.CARTAO.${cartao.chave}.FRASE`) }}
                </span>
              </span>
            </router-link>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
