<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAccount } from 'dashboard/composables/useAccount';
import { useAdmin } from 'dashboard/composables/useAdmin';
import {
  grupoDaRota,
  abaBate,
  linkDaAba,
  abasNoCabecalho,
} from '../helpers/navIntranet';
import { usePainelAgentes } from '../composables/usePainelAgentes';
import { useJuridico } from '../composables/useJuridico';
import {
  ABA_PAGINA,
  ABA_PAGINA_ALINHADA,
  ABA_PAGINA_ATIVA,
  ABA_PAGINA_INATIVA,
  FILA_ABAS,
} from '../helpers/ui';

// lugar (7.1): faixa = a do topo (Dashboard); pagina = no cabeçalho da PaginaIntranet, abaixo do
// título; linha = na mesma linha do título (PaginaIntranet largura="quadro"). Quem decide se as
// abas do item moram na página ou na faixa é a rota (abasNoCabecalho), não quem montou.
const props = defineProps({
  lugar: {
    type: String,
    default: 'faixa',
    validator: v => ['faixa', 'pagina', 'linha'].includes(v),
  },
});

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
  const naPagina = abasNoCabecalho(route.name, route.query);
  if ((props.lugar === 'faixa') === naPagina) return [];
  return lista.length > 1 ? lista : [];
});

// Cada aba já com `ativa` (abaBate roda 1x por aba, não 2x por render).
const abasComEstado = computed(() =>
  abas.value.map(aba => ({
    aba,
    ativa: abaBate(aba, route.name, route.query),
  }))
);

const FILA = {
  faixa: 'h-11 gap-1 border-b border-n-weak bg-n-background px-4',
  // a mesma fila das abas dentro da tela (uma peça só no kit, 7.4)
  pagina: FILA_ABAS,
  // a borda é a do cabeçalho; o trilho da ativa (-mb-px) assenta nela
  linha: 'gap-5 self-stretch',
};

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
    class="flex shrink-0 items-stretch overflow-x-auto overflow-y-hidden"
    :class="FILA[lugar]"
  >
    <router-link
      v-for="{ aba, ativa } in abasComEstado"
      :key="aba.name"
      :to="destino(aba)"
      :class="[
        lugar === 'faixa' ? ABA_PAGINA : ABA_PAGINA_ALINHADA,
        ativa ? ABA_PAGINA_ATIVA : ABA_PAGINA_INATIVA,
      ]"
      :aria-current="ativa ? 'page' : undefined"
    >
      {{ t(aba.label) }}
    </router-link>
  </nav>
</template>
