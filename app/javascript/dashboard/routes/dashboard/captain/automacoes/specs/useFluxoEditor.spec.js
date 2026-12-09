import { effectScope, nextTick } from 'vue';
import { flushPromises } from '@vue/test-utils';
import RamonFluxosAPI from 'dashboard/api/ramonFluxos';
import { useFluxoEditor } from '../useFluxoEditor';

vi.mock('dashboard/api/ramonFluxos', () => ({
  default: {
    show: vi.fn(),
    update: vi.fn(),
    publicar: vi.fn(),
    ensaio: vi.fn(),
    rodar: vi.fn(),
  },
}));

const RASCUNHO = {
  nos: [
    {
      id: 'n1',
      tipo: 'gatilho',
      config: { tipo: 'manual' },
      posicao: { x: 0, y: 0 },
    },
    {
      id: 'n2',
      tipo: 'nota_privada',
      config: { texto: 'oi' },
      posicao: { x: 0, y: 140 },
    },
  ],
  setas: [{ de: 'n1', saida: 's', para: 'n2' }],
};
const comTexto = (nodes, texto) =>
  nodes.map(n =>
    n.id === 'n2' ? { ...n, data: { ...n.data, config: { texto } } } : n
  );

describe('useFluxoEditor', () => {
  beforeEach(() => {
    // só setTimeout: o flushPromises usa setImmediate
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    RamonFluxosAPI.show.mockResolvedValue({
      data: { id: 7, nome: 'F', versao: null, versoes: [], rascunho: RASCUNHO },
    });
    RamonFluxosAPI.update.mockResolvedValue({ data: { id: 7 } });
    RamonFluxosAPI.publicar.mockResolvedValue({ data: { versao: 1 } });
    RamonFluxosAPI.ensaio.mockResolvedValue({ data: { id: 99 } });
  });
  afterEach(() => vi.useRealTimers());

  it('carrega sem ficar sujo', async () => {
    const ed = useFluxoEditor();
    await ed.carregar(7);
    expect(ed.nodes.value).toHaveLength(2);
    expect(ed.edges.value).toHaveLength(1);
    expect(ed.sujo.value).toBe(false);
  });

  it('fluxo do sistema não fica sujo nem salva sozinho', async () => {
    RamonFluxosAPI.show.mockResolvedValue({
      data: { id: 7, origem: 'sistema', versoes: [], rascunho: RASCUNHO },
    });
    const ed = useFluxoEditor();
    await ed.carregar(7);
    ed.nodes.value = comTexto(ed.nodes.value, 'novo');
    await nextTick();
    vi.advanceTimersByTime(1000);
    await flushPromises();
    expect(ed.sujo.value).toBe(false);
    expect(RamonFluxosAPI.update).not.toHaveBeenCalled();
  });

  it('salva o rascunho 1 s depois da última mudança', async () => {
    const ed = useFluxoEditor();
    await ed.carregar(7);
    ed.nodes.value = comTexto(ed.nodes.value, 'novo');
    await nextTick();
    vi.advanceTimersByTime(999);
    expect(RamonFluxosAPI.update).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    await flushPromises();
    expect(RamonFluxosAPI.update).toHaveBeenCalledTimes(1);
    expect(
      RamonFluxosAPI.update.mock.calls[0][1].rascunho.nos[1].config
    ).toEqual({ texto: 'novo' });
    expect(ed.sujo.value).toBe(false);
  });

  it('sair da tela (fim do escopo) cancela o autosave pendente', async () => {
    const escopo = effectScope();
    const ed = escopo.run(() => useFluxoEditor());
    await ed.carregar(7);
    ed.nodes.value = comTexto(ed.nodes.value, 'novo');
    await nextTick();
    escopo.stop();
    vi.advanceTimersByTime(1000);
    await flushPromises();
    expect(RamonFluxosAPI.update).not.toHaveBeenCalled();
  });

  it('publicar salva a mudança pendente ANTES de publicar', async () => {
    const ed = useFluxoEditor();
    await ed.carregar(7);
    ed.nodes.value = comTexto(ed.nodes.value, 'antes de publicar');
    await nextTick();
    expect(await ed.publicar()).toBe(1);
    expect(RamonFluxosAPI.update.mock.invocationCallOrder[0]).toBeLessThan(
      RamonFluxosAPI.publicar.mock.invocationCallOrder[0]
    );
  });

  it('save em voo não corre contra publicar: um único update, antes do publicar', async () => {
    let solta;
    RamonFluxosAPI.update.mockImplementationOnce(
      () =>
        new Promise(r => {
          solta = () => r({ data: { id: 7 } });
        })
    );
    const ed = useFluxoEditor();
    await ed.carregar(7);
    ed.nodes.value = comTexto(ed.nodes.value, 'em voo');
    await nextTick();
    vi.advanceTimersByTime(1000); // autosave dispara e fica pendente
    await flushPromises();
    expect(RamonFluxosAPI.update).toHaveBeenCalledTimes(1);
    const p = ed.publicar();
    await flushPromises();
    expect(RamonFluxosAPI.publicar).not.toHaveBeenCalled();
    solta();
    expect(await p).toBe(1);
    expect(RamonFluxosAPI.update).toHaveBeenCalledTimes(1);
  });

  it('desenho inválido não chama o back e acende o passo', async () => {
    const ed = useFluxoEditor();
    await ed.carregar(7);
    ed.nodes.value = comTexto(ed.nodes.value, '');
    await nextTick();
    expect(await ed.publicar()).toBeNull();
    expect(RamonFluxosAPI.publicar).not.toHaveBeenCalled();
    expect(ed.mostrarErros.value).toBe(true);
    expect(ed.nosComErro.value.has('n2')).toBe(true);
  });

  it('erro 422 do back: passo apontado acende, o resto vai para a faixa', async () => {
    RamonFluxosAPI.publicar.mockRejectedValue({
      response: {
        status: 422,
        data: {
          erros: [
            'Passo n2: falta texto',
            'O fluxo não pode voltar para um passo anterior',
          ],
        },
      },
    });
    const ed = useFluxoEditor();
    await ed.carregar(7);
    expect(await ed.publicar()).toBeNull();
    expect(ed.errosServidor.value).toHaveLength(2);
    expect(ed.nosComErro.value.has('n2')).toBe(true);
  });

  it('ensaiar salva antes e devolve a execução', async () => {
    const ed = useFluxoEditor();
    await ed.carregar(7);
    ed.nodes.value = comTexto(ed.nodes.value, 'ensaio');
    await nextTick();
    const exec = await ed.ensaiar({ lead_id: 5 });
    expect(exec).toEqual({ id: 99 });
    expect(RamonFluxosAPI.ensaio).toHaveBeenCalledWith(7, {
      lead_id: 5,
      usar: 'rascunho',
    });
    expect(RamonFluxosAPI.update).toHaveBeenCalled();
  });

  const carregado = async () => {
    RamonFluxosAPI.show.mockResolvedValueOnce({
      data: { id: 7, nome: 'F', versao: 1, versoes: [], rascunho: RASCUNHO },
    });
    const ed = useFluxoEditor();
    await ed.carregar(7);
    return ed;
  };

  it('indicador: Salvo → Salvando (até salvar) → Salvo; falha vira "erro" até o próximo save dar certo', async () => {
    const ed = await carregado();
    expect(ed.estadoSalvo.value).toBe('salvo');
    ed.nodes.value = comTexto(ed.nodes.value, 'novo');
    await nextTick();
    expect(ed.estadoSalvo.value).toBe('salvando');
    RamonFluxosAPI.update.mockRejectedValueOnce(new Error('rede'));
    vi.advanceTimersByTime(1000);
    await flushPromises();
    expect(ed.estadoSalvo.value).toBe('erro');
    ed.nodes.value = comTexto(ed.nodes.value, 'outro');
    await nextTick(); // o watch agenda o autosave no flush
    RamonFluxosAPI.update.mockResolvedValueOnce({ data: {} });
    vi.advanceTimersByTime(1000);
    await flushPromises();
    expect(ed.estadoSalvo.value).toBe('salvo');
  });

  it('falha de autosave e depois carregar outro fluxo: o indicador volta a "salvo"', async () => {
    const ed = await carregado();
    ed.nodes.value = comTexto(ed.nodes.value, 'novo');
    await nextTick();
    RamonFluxosAPI.update.mockRejectedValueOnce(new Error('rede'));
    vi.advanceTimersByTime(1000);
    await flushPromises();
    expect(ed.estadoSalvo.value).toBe('erro');
    RamonFluxosAPI.show.mockResolvedValueOnce({
      data: { id: 8, nome: 'G', versao: 1, versoes: [], rascunho: RASCUNHO },
    });
    await ed.carregar(8);
    expect(ed.estadoSalvo.value).toBe('salvo');
  });

  it('falha de autosave e desfazer a edição até o desenho voltar ao salvo: não mostra "erro"', async () => {
    const ed = await carregado();
    const original = ed.nodes.value;
    ed.nodes.value = comTexto(original, 'novo');
    await nextTick();
    RamonFluxosAPI.update.mockRejectedValueOnce(new Error('rede'));
    vi.advanceTimersByTime(1000);
    await flushPromises();
    expect(ed.estadoSalvo.value).toBe('erro');
    ed.nodes.value = original;
    await nextTick();
    expect(ed.estadoSalvo.value).toBe('salvo');
  });

  it('selo: nunca publicado → "nunca"; com versão → "rascunho"; logo após publicar → "publicado"; editar volta a "rascunho"', async () => {
    const nunca = useFluxoEditor();
    await nunca.carregar(7);
    expect(nunca.estadoRascunho.value).toBe('nunca');
    const ed = await carregado();
    expect(ed.estadoRascunho.value).toBe('rascunho');
    RamonFluxosAPI.publicar.mockResolvedValueOnce({ data: { versao: 2 } });
    RamonFluxosAPI.show.mockResolvedValueOnce({
      data: { id: 7, nome: 'F', versao: 2, versoes: [], rascunho: RASCUNHO },
    });
    await ed.publicar();
    expect(ed.estadoRascunho.value).toBe('publicado');
    ed.nodes.value = comTexto(ed.nodes.value, 'mudou');
    await nextTick();
    expect(ed.estadoRascunho.value).toBe('rascunho');
  });

  it('fluxo nunca publicado abre já mostrando os erros do rascunho', async () => {
    RamonFluxosAPI.show.mockResolvedValue({
      data: {
        id: 7,
        nome: 'F',
        versao: null,
        versoes: [],
        rascunho: {
          nos: [
            ...RASCUNHO.nos,
            {
              id: 'n3',
              tipo: 'mover_etapa',
              config: {},
              posicao: { x: 0, y: 280 },
            },
          ],
          setas: [...RASCUNHO.setas, { de: 'n2', saida: 's', para: 'n3' }],
        },
      },
    });
    const ed = useFluxoEditor();
    await ed.carregar(7);
    expect(ed.mostrarErros.value).toBe(true);
    expect(ed.nosComErro.value.has('n3')).toBe(true);
  });

  describe('desfazer (IA-05)', () => {
    const PUBLICADA = {
      nos: [RASCUNHO.nos[0]],
      setas: [],
    };
    const abrir = async (extra = {}) => {
      RamonFluxosAPI.show.mockResolvedValue({
        data: {
          id: 7,
          nome: 'F',
          versao: 3,
          versoes: [],
          rascunho: RASCUNHO,
          ...extra,
        },
      });
      const aoApagar = vi.fn();
      const ed = useFluxoEditor({ aoApagar });
      await ed.carregar(7);
      await nextTick();
      return { ed, aoApagar };
    };

    it('apagar um passo empilha o desenho de antes; desfazer volta passo e seta', async () => {
      const { ed, aoApagar } = await abrir();
      expect(ed.podeDesfazer.value).toBe(false);
      ed.nodes.value = ed.nodes.value.filter(n => n.id !== 'n2');
      ed.edges.value = [];
      await nextTick();
      expect(aoApagar).toHaveBeenCalledWith('passo');
      expect(ed.podeDesfazer.value).toBe(true);

      ed.desfazer();
      await nextTick();
      expect(ed.nodes.value.map(n => n.id)).toEqual(['n1', 'n2']);
      expect(ed.edges.value).toHaveLength(1);
      expect(ed.podeDesfazer.value).toBe(false);
      expect(aoApagar).toHaveBeenCalledTimes(1);
    });

    it('seta apagada também empilha, e o desfazer traz a seta', async () => {
      const { ed, aoApagar } = await abrir();
      ed.edges.value = [];
      await nextTick();
      expect(aoApagar).toHaveBeenCalledWith('seta');
      ed.desfazer();
      await nextTick();
      expect(ed.edges.value).toHaveLength(1);
    });

    it('editar o passo empilha uma vez por sequência de digitação; arrastar não empilha', async () => {
      const { ed, aoApagar } = await abrir();
      ed.nodes.value = ed.nodes.value.map(n => ({
        ...n,
        position: { x: n.position.x + 40, y: n.position.y },
      }));
      await nextTick();
      expect(ed.podeDesfazer.value).toBe(false);

      ed.nodes.value = comTexto(ed.nodes.value, 'o');
      await nextTick();
      ed.nodes.value = comTexto(ed.nodes.value, 'ol');
      await nextTick();
      ed.nodes.value = comTexto(ed.nodes.value, 'olá');
      await nextTick();
      expect(aoApagar).not.toHaveBeenCalled();

      ed.desfazer();
      await nextTick();
      expect(ed.nodes.value[1].data.config).toEqual({ texto: 'oi' });
      expect(ed.podeDesfazer.value).toBe(false);
    });

    it('refazer (Ctrl+Shift+Z) devolve o que o desfazer tirou; mudança nova limpa o refazer', async () => {
      const { ed } = await abrir();
      ed.nodes.value = comTexto(ed.nodes.value, 'novo');
      await nextTick();
      ed.desfazer();
      await nextTick();
      expect(ed.podeRefazer.value).toBe(true);
      ed.refazer();
      await nextTick();
      expect(ed.nodes.value[1].data.config).toEqual({ texto: 'novo' });
      expect(ed.podeRefazer.value).toBe(false);

      ed.desfazer();
      await nextTick();
      ed.nodes.value = comTexto(ed.nodes.value, 'outro');
      await nextTick();
      expect(ed.podeRefazer.value).toBe(false);
    });

    it('voltar à versão publicada troca o desenho, e o desfazer traz o rascunho de volta', async () => {
      const { ed, aoApagar } = await abrir({ publicada: PUBLICADA });
      expect(ed.estadoRascunho.value).toBe('rascunho');
      ed.voltarPublicada();
      await nextTick();
      expect(ed.nodes.value.map(n => n.id)).toEqual(['n1']);
      expect(ed.estadoRascunho.value).toBe('publicado');
      expect(aoApagar).not.toHaveBeenCalled();

      ed.desfazer();
      await nextTick();
      expect(ed.nodes.value.map(n => n.id)).toEqual(['n1', 'n2']);
    });
  });
});
