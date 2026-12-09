// GL-03: "Ctrl+K → funil → Enter". Um comando por aba da Intranet, gerado da
// mesma lista do menu (navIntranet.js), então o papel (admin, painel dos
// agentes, jurídico) vale de graça e tela nova entra sozinha.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAdmin } from 'dashboard/composables/useAdmin';
import { useAccount } from 'dashboard/composables/useAccount';
import {
  secoesIntranet,
  linkDaAba,
} from 'dashboard/routes/dashboard/ramon/helpers/navIntranet';
import { usePainelAgentes } from 'dashboard/routes/dashboard/ramon/composables/usePainelAgentes';
import { useJuridico } from 'dashboard/routes/dashboard/ramon/composables/useJuridico';
import { ICON_APPS } from 'dashboard/helper/commandbar/icons';

export function useIntranetHotKeys() {
  const { t } = useI18n();
  const router = useRouter();
  const { isAdmin } = useAdmin();
  const { accountScopedRoute } = useAccount();
  const { url: painelAgentes } = usePainelAgentes();
  const juridico = useJuridico();

  const intranetHotKeys = computed(() => {
    const section = t('RAMON.CMDK.TELAS');
    return secoesIntranet(isAdmin.value, !!painelAgentes.value, juridico.value)
      .flatMap(secao => secao.grupos)
      .flatMap(grupo =>
        grupo.abas.map(aba => {
          const nome = t(aba.label);
          const onde = t(grupo.label);
          const { name, params, query } = linkDaAba(aba);
          return {
            id: `intranet_${grupo.key}_${aba.name}`,
            section,
            title: nome === onde ? nome : `${nome} — ${onde}`,
            keywords: onde,
            icon: ICON_APPS,
            handler: () => router.push(accountScopedRoute(name, params, query)),
          };
        })
      );
  });

  return { intranetHotKeys };
}
