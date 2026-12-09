import { onBeforeUnmount } from 'vue';

// Acompanhamento periódico de algo que anda no servidor (rodada dos Casos de teste, execução de fluxo):
// uma volta agendada por vez, nada agendado depois que a tela sai, e um teto de falhas seguidas.
// seguir(volta): a volta deu certo; agenda a próxima e zera as falhas.
// tentarDeNovo(volta): a volta falhou; agenda outra e devolve true, ou, na falha nº `teto`, desiste
// (não agenda, zera a contagem) e devolve false para a tela avisar.
// parar(): cancela a volta agendada e zera as falhas.
export function useAcompanhamento({ intervalo, teto = Infinity }) {
  let timer = null;
  let montado = true;
  let falhas = 0;

  const agendar = volta => {
    clearTimeout(timer);
    timer = montado ? setTimeout(volta, intervalo) : null;
  };
  const parar = () => {
    clearTimeout(timer);
    timer = null;
    falhas = 0;
  };
  const seguir = volta => {
    falhas = 0;
    agendar(volta);
  };
  const tentarDeNovo = volta => {
    falhas += 1;
    if (falhas >= teto) {
      parar();
      return false;
    }
    agendar(volta);
    return true;
  };

  onBeforeUnmount(() => {
    montado = false;
    parar();
  });

  return { seguir, tentarDeNovo, parar };
}
