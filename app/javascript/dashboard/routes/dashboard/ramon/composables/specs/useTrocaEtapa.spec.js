import LeadsAPI from 'dashboard/api/leads';
import { useAlert } from 'dashboard/composables';
import {
  useTrocaEtapa,
  useSalvarCampoLead,
  useSalvarUmLead,
} from '../useTrocaEtapa';

const getters = {};
const dispatch = vi.fn();
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: key => ({
    get value() {
      return getters[key];
    },
  }),
  useStore: () => ({ dispatch }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k) }),
}));
vi.mock('dashboard/api/leads', () => ({ default: { createNote: vi.fn() } }));

const novo = { id: 1, label: 'fase-novo', position: 1 };
const qualif = { id: 2, label: 'fase-qualificacao', position: 2 };
const assinatura = { id: 4, label: 'fase-assinatura', position: 4 };
const fechado = { id: 7, label: 'fase-fechado', position: 7, is_won: true };
const documentos = {
  id: 8,
  label: 'fase-documentos',
  position: 8,
  is_won: true,
};
const juridico = { id: 9, label: 'fase-juridico', position: 9, is_won: true };
const perdido = { id: 10, label: 'fase-perdido', position: 10, is_lost: true };

const pulador = {
  id: 5,
  lead_stage_id: 1,
  thesis_passa_documentos: true,
  docs_total: 2,
};
const comum = { id: 6, lead_stage_id: 1 };

describe('useTrocaEtapa', () => {
  let salvar;
  let salvarDireto;
  let t;

  beforeEach(() => {
    getters['leadConfig/getStages'] = [
      novo,
      qualif,
      assinatura,
      fechado,
      documentos,
      juridico,
      perdido,
    ];
    getters['leadConfig/getEtapaDocumentos'] = true;
    salvar = vi.fn(async () => true);
    salvarDireto = vi.fn(async () => true);
    LeadsAPI.createNote.mockReset();
    LeadsAPI.createNote.mockResolvedValue({});
    t = useTrocaEtapa({ salvar, salvarDireto });
  });

  it('aberta → aberta grava direto pelo salvarDireto, sem pedido', async () => {
    expect(await t.trocar([{ id: 5, lead_stage_id: 1 }], qualif)).toBe(
      'direto'
    );
    expect(salvarDireto).toHaveBeenCalledWith({
      ids: null,
      destino: qualif,
      extra: {},
    });
    expect(salvar).not.toHaveBeenCalled();
    expect(t.pedido.value).toBeNull();
  });

  it('sem salvarDireto, o direto usa o salvar', async () => {
    const so = useTrocaEtapa({ salvar });
    await so.trocar([comum], qualif);
    expect(salvar).toHaveBeenCalledTimes(1);
  });

  it('entrar no Perdido segura num pedido de perda e só grava no confirmar, com o motivo', async () => {
    await t.trocar([comum], perdido);
    expect(t.pedido.value).toMatchObject({ tipo: 'perda' });
    expect(salvar).not.toHaveBeenCalled();
    expect(await t.confirmarPerda({ lostReason: 'Preço' })).toBe(true);
    expect(salvar).toHaveBeenCalledWith({
      ids: null,
      destino: perdido,
      extra: { lost_reason: 'Preço' },
    });
    expect(t.pedido.value).toBeNull();
  });

  it('aberta → ganho abre o pedido com o valor do lead; confirmar grava o valor num lote só', async () => {
    await t.trocar([{ id: 5, lead_stage_id: 1, value: '7200' }], fechado);
    expect(t.pedido.value).toMatchObject({
      tipo: 'ganho',
      valorInicial: '7200',
      pedeMotivo: false,
    });
    await t.confirmarGanho({ value: 7200 });
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(salvar).toHaveBeenCalledWith({
      ids: null,
      destino: fechado,
      extra: { value: 7200 },
    });
  });

  it('lote não tem valor inicial; lead sem etapa conta como entrar no ganho', async () => {
    await t.trocar([{ id: 1, value: 10 }, { id: 2 }], fechado);
    expect(t.pedido.value).toMatchObject({ tipo: 'ganho', valorInicial: null });
  });

  it('Pular (value null) não manda value', async () => {
    await t.trocar([comum], fechado);
    await t.confirmarGanho({ value: null });
    expect(salvar).toHaveBeenCalledWith({
      ids: null,
      destino: fechado,
      extra: {},
    });
  });

  it('ganho → ganho vai direto, sem pedido', async () => {
    await t.trocar([{ id: 5, lead_stage_id: fechado.id }], juridico);
    expect(salvarDireto).toHaveBeenCalledWith({
      ids: null,
      destino: juridico,
      extra: {},
    });
    expect(t.pedido.value).toBeNull();
  });

  it('aoAnotar só roda quando a nota de pular Documentos grava', async () => {
    const aoAnotar = vi.fn();
    const comAviso = useTrocaEtapa({ salvar, aoAnotar });
    await comAviso.trocar([pulador], fechado);
    await comAviso.confirmarGanho({ motivo: 'Pasta pronta' });
    expect(aoAnotar).toHaveBeenCalledTimes(1);

    aoAnotar.mockClear();
    LeadsAPI.createNote.mockRejectedValue(new Error('500'));
    await comAviso.trocar([pulador], fechado);
    expect(await comAviso.confirmarGanho({ motivo: 'Pasta pronta' })).toBe(
      true
    );
    expect(aoAnotar).not.toHaveBeenCalled();
  });

  it('pula Documentos e fica no Fechado: grava na coluna escolhida e anota cada lead que pulou', async () => {
    await t.trocar([pulador, comum], fechado);
    expect(t.pedido.value).toMatchObject({
      pedeMotivo: true,
      pulando: [pulador.id],
    });
    await t.confirmarGanho({ motivo: 'Pasta pronta' });
    expect(salvar).toHaveBeenCalledWith({
      ids: null,
      destino: fechado,
      extra: {},
    });
    expect(LeadsAPI.createNote).toHaveBeenCalledTimes(1);
    expect(LeadsAPI.createNote).toHaveBeenCalledWith(
      pulador.id,
      expect.stringContaining('Pasta pronta')
    );
  });

  it('"Ir para Documentos": quem pula vai para Documentos, o resto para a escolhida, sem nota', async () => {
    await t.trocar([pulador, comum], fechado);
    await t.confirmarGanho({ paraDocumentos: true });
    expect(salvar).toHaveBeenCalledWith({
      ids: [comum.id],
      destino: fechado,
      extra: {},
    });
    expect(salvar).toHaveBeenCalledWith({
      ids: [pulador.id],
      destino: documentos,
      extra: {},
    });
    expect(LeadsAPI.createNote).not.toHaveBeenCalled();
  });

  it('"Ir para Documentos" usa a etapa lida na escolha, mesmo se o funil mudar antes de confirmar', async () => {
    await t.trocar([pulador], fechado);
    const antes = getters['leadConfig/getStages'];
    getters['leadConfig/getStages'] = [novo, fechado];
    await t.confirmarGanho({ paraDocumentos: true });
    getters['leadConfig/getStages'] = antes;
    expect(salvar).toHaveBeenCalledWith({
      ids: [pulador.id],
      destino: documentos,
      extra: {},
    });
  });

  it('lote de um lead só que pula: "Ir para Documentos" grava um lote só, em Documentos', async () => {
    await t.trocar([pulador], fechado);
    await t.confirmarGanho({ paraDocumentos: true, value: 100 });
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(salvar).toHaveBeenCalledWith({
      ids: [pulador.id],
      destino: documentos,
      extra: { value: 100 },
    });
  });

  it('falha ao gravar mantém o pedido aberto (retry) e não anota', async () => {
    salvar.mockResolvedValueOnce(false);
    await t.trocar([pulador], fechado);
    expect(await t.confirmarGanho({ motivo: 'x' })).toBe(false);
    expect(t.pedido.value).not.toBeNull();
    expect(LeadsAPI.createNote).not.toHaveBeenCalled();
    expect(await t.confirmarGanho({ motivo: 'x' })).toBe(true);
    expect(t.pedido.value).toBeNull();
  });

  it.each([[''], ['   '], [undefined]])(
    'pula Documentos e fica: motivo vazio (%j) não grava e o pedido continua aberto',
    async motivo => {
      await t.trocar([pulador], fechado);
      expect(await t.confirmarGanho({ motivo })).toBe(false);
      expect(salvar).not.toHaveBeenCalled();
      expect(t.pedido.value).not.toBeNull();
    }
  );

  it('cancelar limpa o pedido sem gravar', async () => {
    await t.trocar([comum], perdido);
    t.cancelar();
    expect(t.pedido.value).toBeNull();
    expect(salvar).not.toHaveBeenCalled();
  });

  it('confirmar sem pedido não grava', async () => {
    expect(await t.confirmarPerda({ lostReason: 'x' })).toBe(false);
    expect(await t.confirmarGanho({})).toBe(false);
    expect(salvar).not.toHaveBeenCalled();
  });

  it('proxima(lead) usa as etapas e a chave do store', () => {
    expect(t.proxima({ lead_stage_id: 9 })).toBeNull();
    expect(
      t.proxima({
        lead_stage_id: 4,
        thesis_passa_documentos: true,
        docs_total: 2,
      })
    ).toEqual(documentos);
    expect(t.proxima({ lead_stage_id: 999 })).toBeNull();
  });
});

describe('useSalvarCampoLead', () => {
  beforeEach(() => {
    dispatch.mockReset();
    useAlert.mockClear();
  });

  it('grava leads/update com o id do lead e o payload; devolve true', async () => {
    dispatch.mockResolvedValue({});
    const salvar = useSalvarCampoLead(() => ({ id: 7 }));
    expect(await salvar({ priority: 'high' })).toBe(true);
    expect(dispatch).toHaveBeenCalledWith('leads/update', {
      id: 7,
      priority: 'high',
    });
    expect(useAlert).not.toHaveBeenCalled();
  });

  it('erro: avisa SAVE_ERROR e devolve false', async () => {
    dispatch.mockRejectedValue(new Error('x'));
    const salvar = useSalvarCampoLead(() => ({ id: 7 }));
    expect(await salvar({ sdr_id: 2 })).toBe(false);
    expect(useAlert).toHaveBeenCalledWith('RAMON.FUNIL.SAVE_ERROR');
  });

  it('useSalvarUmLead grava a etapa pelo mesmo caminho', async () => {
    dispatch.mockResolvedValue({});
    const salvar = useSalvarUmLead(() => ({ id: 7 }));
    expect(await salvar({ destino: { id: 4 }, extra: { value: 10 } })).toBe(
      true
    );
    expect(dispatch).toHaveBeenCalledWith('leads/update', {
      id: 7,
      lead_stage_id: 4,
      value: 10,
    });
  });
});
