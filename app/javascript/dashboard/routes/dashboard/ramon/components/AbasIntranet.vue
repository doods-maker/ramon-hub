<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAdmin } from 'dashboard/composables/useAdmin';
import { grupoDaRota, abaBate, linkDaAba } from '../helpers/navIntranet';
import { usePainelAgentes } from '../composables/usePainelAgentes';
import { useJuridico } from '../composables/useJuridico';
import { abasNaPagina } from '../composables/useAbasNaPagina';
import {
  ABA_PAGINA,
  ABA_PAGINA_ATIVA,
  ABA_PAGINA_INATIVA,
} from '../helpers/ui';

// naPagina: as abas dentro do cabeçalho da PaginaIntranet, logo abaixo do título e alinhadas
// com ele (7.1). Sem ele, é a faixa do topo (Dashboard), que só aparece nas telas sem a peça.
const props = defineProps({ naPagina: { type: Boolean, default: false } });

const { t } = useI18n();
const route = useRoute();
const { accountScopedRoute } = useAccount();
const { isAdmin } = useAdmin();
const { url: painelAgentes } = usePainelAgentes();
const juridico = useJuridico();

// Faixa de abas do item do menu: só quando o grupo tem 2+ abas visíveis.
const abas = computed(() => {
  const lista =
    grupoDaRota(
      route.name,
      isAdmin.value,
      !!painelAgentes.value,
      route.query,
      juridico.value
    )?.abas || [];
  if (!props.naPagina && abasNaPagina.value) return [];
  return lista.length > 1 ? lista : [];
});

// Cada aba já com `ativa` (abaBate roda 1x por aba, não 2x por render).
const abasComEstado = computed(() =>
  abas.value.map(aba => ({
    aba,
    ativa: abaBate(aba, route.name, route.query),
  }))
);

const destino = aba => {
  const { name, params, query } = linkDaAba(aba);
  return accountScopedRoute(name, params, query);
};
</script>

<template>
  <!-- Faixa do topo: fundo sólido + borda, navegação da página, não se confunde com as abas
       internas das telas (Agenda, simulador), que ficam no fundo da página.
       Na página: sem recuo, o texto da 1ª aba cai na linha do título. -->
  <nav
    v-if="abasComEstado.length"
    class="flex shrink-0 items-stretch overflow-x-auto border-b border-n-weak"
    :class="naPagina ? 'gap-5' : 'h-11 gap-1 bg-n-background px-4'"
  >
    <router-link
      v-for="{ aba, ativa } in abasComEstado"
      :key="aba.name"
      :to="destino(aba)"
      :class="[
        ABA_PAGINA,
        ativa ? ABA_PAGINA_ATIVA : ABA_PAGINA_INATIVA,
        naPagina && 'h-9 !px-0',
      ]"
      :aria-current="ativa ? 'page' : undefined"
    >
      {{ t(aba.label) }}
    </router-link>
  </nav>
</template>
