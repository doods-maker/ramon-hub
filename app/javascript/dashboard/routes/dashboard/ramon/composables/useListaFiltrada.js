import { computed, ref } from 'vue';

// Lista que busca no servidor com filtros e "carregar mais" (Execuções, Agente Claude, Histórico das automações).
// filtros: { nomeDoParametro: ref } — vai na API só o que está preenchido; antes_de = id da última linha.
// buscar(params) → Promise<{ data }>; itensDe(data) → as linhas (padrão data.items).
// Erro não apaga a lista que já estava na tela (Padrões Astryx: recarregar mantém a lista).
export function useListaFiltrada({
  filtros,
  buscar,
  itensDe = data => data.items,
}) {
  const dados = ref(null);
  const linhas = ref([]);
  const carregando = ref(false);
  const carregandoMais = ref(false);
  const carregado = ref(false);
  const erro = ref(false);

  const params = antesDe => {
    const saida = {};
    Object.entries(filtros).forEach(([chave, valor]) => {
      if (valor.value) saida[chave] = valor.value;
    });
    if (antesDe) saida.antes_de = antesDe;
    return saida;
  };

  const carregar = async () => {
    carregando.value = true;
    erro.value = false;
    try {
      const { data } = await buscar(params());
      dados.value = data;
      linhas.value = itensDe(data);
      carregado.value = true;
    } catch (e) {
      erro.value = true;
    } finally {
      carregando.value = false;
    }
  };

  const carregarMais = async () => {
    carregandoMais.value = true;
    try {
      const { data } = await buscar(
        params(linhas.value[linhas.value.length - 1].id)
      );
      linhas.value = [...linhas.value, ...itensDe(data)];
      dados.value = { ...dados.value, mais: data.mais };
    } catch (e) {
      erro.value = true;
    } finally {
      carregandoMais.value = false;
    }
  };

  const temFiltro = computed(() =>
    Object.values(filtros).some(valor => !!valor.value)
  );
  const limparFiltros = () => {
    Object.values(filtros).forEach(valor => {
      valor.value = '';
    });
    return carregar();
  };
  // ✕ de uma etiqueta de filtro ligado (FiltrosAtivos): zera só aquele e busca de novo.
  const tirarFiltro = chave => {
    filtros[chave].value = '';
    return carregar();
  };

  return {
    dados,
    linhas,
    carregando,
    carregandoMais,
    carregado,
    erro,
    mais: computed(() => !!dados.value?.mais),
    temFiltro,
    carregar,
    carregarMais,
    limparFiltros,
    tirarFiltro,
  };
}
