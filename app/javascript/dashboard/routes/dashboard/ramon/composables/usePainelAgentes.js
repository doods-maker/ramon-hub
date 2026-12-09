// Onde está o painel dos agentes para esta pessoa (ADR 0013). Menu, abas e tela
// dividem o mesmo pedido; `url` vazio = sem acesso. Falha de rede não é "sem
// acesso": marca `erro` e zera o pedido, para o próximo a montar perguntar de novo.
import { ref } from 'vue';
import RamonPainelAgentesAPI from 'dashboard/api/ramonPainelAgentes';

const url = ref('');
const carregado = ref(false);
const erro = ref(false);
let pedido = null;

const tentar = () => {
  carregado.value = false;
  erro.value = false;
  pedido = RamonPainelAgentesAPI.get()
    .then(({ data }) => {
      url.value = data.url || '';
    })
    .catch(() => {
      erro.value = true;
      pedido = null;
    })
    .finally(() => {
      carregado.value = true;
    });
};

export const usePainelAgentes = () => {
  if (!pedido) tentar();
  return { url, carregado, erro, tentar };
};
