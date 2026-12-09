// Estado do editor de um fluxo (B2). O quadro (Vue Flow) é dono de nodes/edges;
// o rascunho salva sozinho 1 s depois da última mudança (só se o desenho mudou
// de fato — mexer em seleção/medidas do Vue Flow não salva). Publicar e ensaiar
// sempre salvam antes: o que vale é o que está na tela.
import { computed, getCurrentScope, onScopeDispose, ref, watch } from 'vue';
import RamonFluxosAPI from 'dashboard/api/ramonFluxos';
import { deVueFlow, idDoErro, paraVueFlow } from './fluxo';
import { validar } from './validar';

// aoApagar('passo' | 'seta'): um passo ou uma seta saiu do desenho (Delete, menu do passo) — o Editor oferece o "Desfazer".
export const useFluxoEditor = ({ aoApagar } = {}) => {
  const fluxo = ref(null);
  const nodes = ref([]);
  const edges = ref([]);
  const salvo = ref('');
  const salvando = ref(false);
  const errosServidor = ref([]);
  const mostrarErros = ref(false);
  const erroAutosave = ref(false);
  const jsonPublicado = ref(null); // desenho no instante da última publicação desta sessão
  let fila = Promise.resolve();
  let timer = null;
  // IA-05: desenhos de antes (JSON) de cada mudança — passo ou seta apagada ou criada, edição de passo, "Voltar à
  // versão publicada". Arrastar não empilha; digitar no mesmo passo empilha uma vez só (a sequência vira um passo
  // do desfazer). refeitos = o que o desfazer tirou (Ctrl+Shift+Z); mudança nova limpa. ponytail: pilha da sessão.
  const pilha = ref([]);
  const refeitos = ref([]);
  let anterior = null; // { json, forma, desenho, tipo } do último desenho visto

  const desenho = computed(() => deVueFlow(nodes.value, edges.value));
  const json = computed(() => JSON.stringify(desenho.value));
  // fluxo do sistema (D7) é só leitura: nunca fica sujo, então nada salva sozinho nem prende a saída
  const sujo = computed(
    () =>
      Boolean(fluxo.value) &&
      fluxo.value.origem !== 'sistema' &&
      json.value !== salvo.value
  );
  const errosFront = computed(() => validar(desenho.value));
  const nosComErro = computed(
    () =>
      new Set(
        [
          ...(mostrarErros.value ? errosFront.value.map(e => e.no) : []),
          ...errosServidor.value.map(idDoErro),
        ].filter(Boolean)
      )
  );

  // Indicador do cabeçalho: falha do autosave vira 'erro' até um save dar certo (nunca "Salvo" mentiroso).
  const estadoSalvo = computed(() => {
    if (salvando.value) return 'salvando';
    if (erroAutosave.value && sujo.value) return 'erro';
    return sujo.value ? 'salvando' : 'salvo';
  });
  const estadoRascunho = computed(() => {
    if (!fluxo.value?.versao) return 'nunca';
    return jsonPublicado.value === json.value ? 'publicado' : 'rascunho';
  });

  const comoJson = grafo => {
    const vf = paraVueFlow(grafo);
    return JSON.stringify(deVueFlow(vf.nodes, vf.edges));
  };
  // o desenho sem as posições: arrastar não muda a forma
  const formaDe = d =>
    JSON.stringify({ ...d, nos: d.nos.map(({ posicao, ...no }) => no) });
  const tipoDaMudanca = (antes, depois) => {
    if (depois.nos.length < antes.nos.length) return 'passo';
    if (depois.setas.length < antes.setas.length) return 'seta';
    const editados = depois.nos.filter(
      (no, i) =>
        no.id === antes.nos[i]?.id &&
        JSON.stringify(no.config) !== JSON.stringify(antes.nos[i].config)
    );
    const soConfig =
      depois.nos.length === antes.nos.length &&
      depois.setas.length === antes.setas.length &&
      editados.length === 1;
    return soConfig ? `config:${editados[0].id}` : 'outra';
  };
  const trocarDesenho = grafo => {
    const vf = paraVueFlow(grafo);
    anterior = null;
    nodes.value = vf.nodes;
    edges.value = vf.edges;
  };

  const carregar = async id => {
    const { data } = await RamonFluxosAPI.show(id);
    fluxo.value = data;
    pilha.value = [];
    refeitos.value = [];
    trocarDesenho(data.rascunho);
    salvo.value = comoJson(data.rascunho);
    // o selo "Publicado" vale também ao reabrir, quando o rascunho é igual ao que está no ar
    jsonPublicado.value = data.publicada ? comoJson(data.publicada) : null;
    erroAutosave.value = false;
    // nunca publicado: o erro é o motivo de não poder ligar, então já aparece
    mostrarErros.value = !data.versao;
  };

  const recarregarMeta = async () => {
    const { data } = await RamonFluxosAPI.show(fluxo.value.id);
    fluxo.value = data;
  };

  const salvarAgora = async () => {
    if (!sujo.value) return;
    const enviado = json.value;
    salvando.value = true;
    try {
      await RamonFluxosAPI.update(fluxo.value.id, {
        rascunho: JSON.parse(enviado),
      });
      salvo.value = enviado;
      erroAutosave.value = false;
    } finally {
      salvando.value = false;
    }
  };
  // Saves em série: um autosave em voo termina antes de publicar/ensaiar
  // salvar de novo (sem corrida nem update fora de ordem).
  const salvar = () => {
    fila = fila.catch(() => {}).then(salvarAgora);
    return fila;
  };
  // ponytail: debounce na mão (o @vueuse/core 12 resolve outra cópia do vue e o watch dele não dispara);
  // falha do autosave só acende o indicador (sujo continua true) — publicar/ensaiar salvam de novo e mostram o erro
  watch(json, () => {
    errosServidor.value = [];
    clearTimeout(timer);
    timer = setTimeout(
      () =>
        salvar().catch(() => {
          erroAutosave.value = true;
        }),
      1000
    );
  });
  watch(json, novo => {
    const atual = desenho.value;
    const forma = formaDe(atual);
    let { tipo } = anterior || {};
    if (anterior && forma !== anterior.forma) {
      tipo = tipoDaMudanca(anterior.desenho, atual);
      const continuaDigitando =
        tipo.startsWith('config:') && tipo === anterior.tipo;
      if (!continuaDigitando) pilha.value.push(anterior.json);
      refeitos.value = [];
      if (tipo === 'passo' || tipo === 'seta') aoApagar?.(tipo);
    }
    anterior = { json: novo, forma, desenho: JSON.parse(novo), tipo };
  });
  const podeDesfazer = computed(() => pilha.value.length > 0);
  const podeRefazer = computed(() => refeitos.value.length > 0);
  const desfazer = () => {
    const antes = pilha.value.pop();
    if (!antes) return;
    refeitos.value.push(json.value);
    trocarDesenho(JSON.parse(antes));
  };
  const refazer = () => {
    const depois = refeitos.value.pop();
    if (!depois) return;
    pilha.value.push(json.value);
    trocarDesenho(JSON.parse(depois));
  };
  // Descarta o rascunho e põe na tela o desenho que está no ar (o autosave grava; o desfazer traz o rascunho de volta).
  const voltarPublicada = () => {
    if (!fluxo.value?.publicada) return;
    pilha.value.push(json.value);
    refeitos.value = [];
    trocarDesenho(fluxo.value.publicada);
  };
  // saiu da tela: o autosave pendente morre aqui (o Editor salva na saída se ainda estiver sujo)
  if (getCurrentScope()) onScopeDispose(() => clearTimeout(timer));

  const atualizar = async attrs => {
    const { data } = await RamonFluxosAPI.update(fluxo.value.id, attrs);
    fluxo.value = { ...fluxo.value, ...data };
  };

  const publicar = async () => {
    mostrarErros.value = true;
    errosServidor.value = [];
    if (errosFront.value.length) return null;
    await salvar();
    try {
      const { data } = await RamonFluxosAPI.publicar(fluxo.value.id);
      jsonPublicado.value = salvo.value;
      await recarregarMeta();
      mostrarErros.value = false;
      return data.versao;
    } catch (e) {
      if (e.response?.status !== 422) throw e;
      errosServidor.value = e.response.data.erros || [];
      return null;
    }
  };

  const ensaiar = async alvo => {
    await salvar();
    const { data } = await RamonFluxosAPI.ensaio(fluxo.value.id, {
      ...alvo,
      usar: 'rascunho',
    });
    return data;
  };

  const rodar = async alvo =>
    (await RamonFluxosAPI.rodar(fluxo.value.id, alvo)).data;

  return {
    fluxo,
    nodes,
    edges,
    desenho,
    sujo,
    salvando,
    estadoSalvo,
    estadoRascunho,
    errosFront,
    errosServidor,
    mostrarErros,
    nosComErro,
    carregar,
    recarregarMeta,
    salvar,
    atualizar,
    publicar,
    ensaiar,
    rodar,
    podeDesfazer,
    desfazer,
    podeRefazer,
    refazer,
    voltarPublicada,
  };
};
