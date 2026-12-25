import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import RamonEsteiraAPI from 'dashboard/api/ramonEsteira';
import { oferecerDesfazerNaEsteira } from '../helpers/desfazerEsteira';
import { manterNaFrente } from '../helpers/esteira';

// A fila do dia da tela Hoje: um lead por vez, filtrada por grupo. Feito e lembrete tiram o lead da frente e têm
// "Desfazer" no aviso (HJ-12). `atual` é o 1º do grupo escolhido; "Próxima" manda ele para o fim.
export function useFilaDoDia() {
  const { t } = useI18n();
  const store = useStore();

  const itens = ref([]);
  const carregando = ref(true);
  const erro = ref(false);
  const agindo = ref(false);
  const fila = ref(null); // 'minha' | 'time': sem escolha, a que o servidor dá pelo papel
  const escolhida = ref(undefined);
  const grupo = ref(null);

  const visiveis = computed(() =>
    grupo.value ? itens.value.filter(i => i.grupo === grupo.value) : itens.value
  );
  const atual = computed(() => visiveis.value[0] || null);
  const depois = computed(() => visiveis.value.slice(1));
  const contar = nome => itens.value.filter(i => i.grupo === nome).length;

  // Só a resposta do último pedido vale: trocar de fila e recarregar podem se cruzar.
  let pedido = 0;
  const buscar = async () => {
    pedido += 1;
    const este = pedido;
    carregando.value = true;
    try {
      const { data } = await RamonEsteiraAPI.get(escolhida.value);
      if (este !== pedido) return;
      erro.value = false;
      itens.value = manterNaFrente(data.items || [], atual.value?.lead_id);
      fila.value = data.board?.fila || null;
    } catch (e) {
      // Erro de API não pode virar "tudo em dia".
      if (este === pedido) erro.value = true;
    } finally {
      if (este === pedido) carregando.value = false;
    }
  };

  const trocarFila = nova => {
    escolhida.value = nova;
    return buscar();
  };

  // Pelo lead, não pelo objeto: recarregar troca os objetos da fila.
  const tirar = item => {
    itens.value = itens.value.filter(i => i.lead_id !== item.lead_id);
  };
  const proxima = () => {
    const item = atual.value;
    if (!item || !depois.value.length) return;
    tirar(item);
    itens.value.push(item);
  };
  const paraFrente = item => {
    tirar(item);
    itens.value.unshift(item);
  };

  // `pedir` chama a API; `aviso` é a frase do "Desfazer"; `meta` = conta nos follow-ups do dia.
  const resolver = async (pedir, aviso, { meta = false } = {}) => {
    const item = atual.value;
    if (!item || agindo.value) return;
    const relerMeta = () => meta && store.dispatch('ramonDashboard/fetch');
    agindo.value = true;
    try {
      const { data } = await pedir(item);
      tirar(item);
      relerMeta();
      // uma leitura pedida antes da ação ainda traria este lead: pede outra
      if (carregando.value) buscar();
      oferecerDesfazerNaEsteira(aviso(item), data?.atividade_id, () => {
        paraFrente(item);
        relerMeta();
      });
    } catch (e) {
      useAlert(t('RAMON.HOJE.ERRO_ACAO'));
    } finally {
      agindo.value = false;
    }
  };

  const feito = () =>
    resolver(
      item => RamonEsteiraAPI.done(item.lead_id),
      item => t('RAMON.HOJE.FEITO_AVISO', { nome: item.name }),
      { meta: true }
    );
  const lembrar = ({ ate, rotulo }) =>
    resolver(
      item => RamonEsteiraAPI.snooze(item.lead_id, item.task_id, ate),
      item => t('RAMON.HOJE.LEMBRETE_AVISO', { nome: item.name, dia: rotulo })
    );

  return {
    itens,
    carregando,
    erro,
    agindo,
    fila,
    grupo,
    atual,
    depois,
    contar,
    buscar,
    trocarFila,
    proxima,
    paraFrente,
    feito,
    lembrar,
  };
}
