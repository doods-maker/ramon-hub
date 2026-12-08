import { onScopeDispose, ref, watch } from 'vue';
import AndamentoAPI from 'dashboard/api/ramonAndamento';

export const BUSCA_MIN = 3;
export const BUSCA_ESPERA_MS = 400;

// Busca de cliente no ADVBOX enquanto digita: espera a pessoa parar e só a partir de 3
// caracteres; resposta atrasada de busca velha é descartada. Falha (ADVBOX fora ou erro de
// rede) vai para `aoFalhar`: cada tela decide o aviso.
export function useBuscaClienteAdvbox(conversaId, { aoFalhar }) {
  const termo = ref('');
  const clientes = ref([]);
  const buscou = ref(false);

  let espera = null;
  let ultima = '';

  const limpar = () => {
    clearTimeout(espera);
    termo.value = '';
    clientes.value = [];
    buscou.value = false;
  };

  watch(termo, valor => {
    clearTimeout(espera);
    const q = valor.trim();
    if (q.length < BUSCA_MIN) {
      ultima = '';
      clientes.value = [];
      buscou.value = false;
      return;
    }
    espera = setTimeout(async () => {
      ultima = q;
      try {
        const { data } = await AndamentoAPI.clientes(conversaId(), q);
        if (ultima !== q) return;
        if (data.situacao === 'advbox_fora') {
          aoFalhar('advbox_fora');
          return;
        }
        clientes.value = data.clientes;
        buscou.value = true;
      } catch {
        if (ultima === q) aoFalhar('erro');
      }
    }, BUSCA_ESPERA_MS);
  });

  // Desmontou: a busca pendente não gasta cota do ADVBOX e a que está em voo é ignorada
  // (ultima = null descarta a resposta e o erro), sem aviso numa tela que já saiu.
  onScopeDispose(() => {
    clearTimeout(espera);
    ultima = null;
  });

  return { termo, clientes, buscou, limpar };
}
