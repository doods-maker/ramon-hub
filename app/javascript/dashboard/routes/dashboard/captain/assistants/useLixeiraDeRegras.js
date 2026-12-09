// IA-02: a lixeira das regras do assistente (Diretrizes e Limites). Apaga na
// hora e o aviso oferece "Desfazer", que devolve cada regra ao lugar em que
// estava (na lista de agora). Em lote, quem confirma antes é a página.
// regras: ref com a lista salva; salvar(lista): grava a lista inteira;
// tipo: 'DIRETRIZ' | 'LIMITE' (textos em RAMON.DESFAZER); erro: chave do aviso de falha.
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { oferecerDesfazer } from 'dashboard/routes/dashboard/ramon/components/AvisoDesfazer.vue';

export const useLixeiraDeRegras = ({ regras, salvar, tipo, erro }) => {
  const { t } = useI18n();

  // true = apagou (a página limpa a seleção)
  const apagar = async indices => {
    const antes = [...regras.value];
    try {
      await salvar(antes.filter((_, idx) => !indices.includes(idx)));
    } catch {
      useAlert(t(erro));
      return false;
    }
    oferecerDesfazer(
      t(`RAMON.DESFAZER.${tipo}.APAGADA`, indices.length),
      () => {
        const lista = [...regras.value];
        [...indices]
          .sort((a, b) => a - b)
          .forEach(idx => lista.splice(idx, 0, antes[idx]));
        return salvar(lista);
      }
    );
    return true;
  };

  return { apagar };
};
