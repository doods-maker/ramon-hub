// Gera o link de revisão e copia; sem clipboard, `url` fica visível (sem `copiado`) para copiar à mão.
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';

export const useLinkRevisao = () => {
  const { t } = useI18n();
  const url = ref('');
  const copiado = ref(false);
  const limpar = () => {
    url.value = '';
    copiado.value = false;
  };
  const gerar = async (api, id) => {
    limpar();
    try {
      const { data } = await api.revisaoLink(id);
      url.value = data.url;
      await navigator.clipboard.writeText(data.url);
      copiado.value = true;
      useAlert(t('RAMON.PLANNER.REVISAO.LINK_COPIADO'));
    } catch {
      useAlert(t('RAMON.PLANNER.REVISAO.LINK_FALHOU'));
    }
  };
  return { url, copiado, gerar, limpar };
};
