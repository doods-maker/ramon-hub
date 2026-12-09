import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import MarketingComentarios from '../MarketingComentarios.vue';
import RamonIgComentariosAPI from 'dashboard/api/ramonIgComentarios';

vi.mock('dashboard/api/ramonIgComentarios', () => ({
  default: {
    listar: vi.fn(),
    responder: vi.fn(),
    direct: vi.fn(),
    esconder: vi.fn(),
    criarRegra: vi.fn(),
    atualizarRegra: vi.fn(),
    apagarRegra: vi.fn(),
  },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (key, p) => (p ? `${key} ${p.n}` : key) }),
}));

const comentario = (extra = {}) => ({
  id: 1,
  autor: 'joao',
  texto: 'Quero saber mais',
  comentado_em: '2026-12-08T15:00:00Z',
  media_permalink: 'https://www.instagram.com/p/x/',
  media_capa: 'https://cdn/x.jpg',
  escondido: false,
  resposta: null,
  respondido_em: null,
  dm_texto: null,
  dm_enviada_em: null,
  pode_dm: true,
  ...extra,
});
const resposta = (extra = {}) => ({
  data: {
    comentarios: [comentario(), comentario({ id: 2, autor: 'maria' })],
    sem_resposta: 2,
    dm_auto: true,
    conectado: true,
    regras: [],
    ...extra,
  },
});
const montar = async extra => {
  RamonIgComentariosAPI.listar.mockResolvedValue(resposta(extra));
  const w = mount(MarketingComentarios, {
    global: { stubs: { RamonPageHeader: true }, mocks: { $t: k => k } },
    attachTo: document.body,
  });
  await flushPromises();
  return w;
};

describe('MarketingComentarios', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('lista os comentários e o contador', async () => {
    const w = await montar();
    expect(RamonIgComentariosAPI.listar).toHaveBeenCalledWith('sem_resposta');
    expect(w.findAll('[data-testid="comentario"]')).toHaveLength(2);
    expect(w.find('[data-testid="comentario"]').text()).toContain('@joao');
    expect(w.find('[data-testid="contador"]').text()).toContain('2');
  });

  const C = 'RAMON.MARKETING.COMENTARIOS';
  const primeiro = w => w.find('[data-testid="comentario"]');
  const confirmar = w => w.find('[data-testid="confirm-modal-confirm"]');

  it('a caixa começa fechada: "Resposta pública" abre o campo com o destino no rótulo', async () => {
    const w = await montar();
    expect(primeiro(w).find('[data-testid="texto"]').exists()).toBe(false);
    expect(primeiro(w).find('[data-testid="abrir-publica"]').text()).toBe(
      `${C}.RESPOSTA_PUBLICA`
    );
    expect(primeiro(w).find('[data-testid="abrir-direct"]').text()).toBe(
      `${C}.MENSAGEM_DIRECT`
    );
    await primeiro(w).find('[data-testid="abrir-publica"]').trigger('click');
    expect(primeiro(w).find('[data-testid="rotulo-texto"]').text()).toContain(
      `${C}.RESPOSTA_PUBLICA`
    );
    expect(primeiro(w).find('[data-testid="enviar"]').text()).toBe(
      `${C}.PUBLICAR`
    );
  });

  it('resposta pública só sai depois da confirmação que mostra o texto e o destino', async () => {
    const w = await montar();
    RamonIgComentariosAPI.responder.mockResolvedValue({
      data: comentario({ resposta: 'Já te chamo!' }),
    });
    await primeiro(w).find('[data-testid="abrir-publica"]').trigger('click');
    const enviar = () => primeiro(w).find('[data-testid="enviar"]');
    expect(enviar().attributes('disabled')).toBeDefined();
    await primeiro(w).find('[data-testid="texto"]').setValue('Já te chamo!');
    await enviar().trigger('click');
    expect(RamonIgComentariosAPI.responder).not.toHaveBeenCalled();
    const janela = w.find('dialog');
    expect(janela.text()).toContain('Já te chamo!');
    expect(janela.text()).toContain(`${C}.CONFIRMA_PUBLICA_TEXTO`);
    expect(confirmar(w).text()).toBe(`${C}.PUBLICAR`);
    await confirmar(w).trigger('click');
    await flushPromises();
    expect(RamonIgComentariosAPI.responder).toHaveBeenCalledWith(
      1,
      'Já te chamo!'
    );
    expect(w.find('dialog').exists()).toBe(false);
    expect(w.find('[data-testid="resposta"]').text()).toBe('Já te chamo!');
    // a caixa fechou: o foco volta às ações do comentário, não cai no body
    expect(document.activeElement).toBe(
      primeiro(w).find('[data-testid="abrir-direct"]').element
    );
  });

  it('Direct: confirmação diz o destino; Cancelar não manda nada e mantém o texto', async () => {
    const w = await montar();
    await primeiro(w).find('[data-testid="abrir-direct"]').trigger('click');
    await primeiro(w).find('[data-testid="texto"]').setValue('Oi, te chamei');
    await primeiro(w).find('[data-testid="enviar"]').trigger('click');
    expect(w.find('dialog').text()).toContain(`${C}.CONFIRMA_DIRECT_TEXTO`);
    expect(confirmar(w).text()).toBe(`${C}.ENVIAR_DIRECT`);
    const cancelar = w.find('[data-testid="confirm-modal-cancel"]');
    expect(document.activeElement).toBe(cancelar.element);
    await cancelar.trigger('click');
    await flushPromises();
    expect(RamonIgComentariosAPI.direct).not.toHaveBeenCalled();
    expect(primeiro(w).find('[data-testid="texto"]').element.value).toBe(
      'Oi, te chamei'
    );
  });

  it('antes da resposta não diz "Nenhum comentário" nem "0 sem resposta"', async () => {
    let soltar;
    RamonIgComentariosAPI.listar.mockReturnValue(
      new Promise(r => {
        soltar = r;
      })
    );
    const w = mount(MarketingComentarios, {
      global: { stubs: { RamonPageHeader: true }, mocks: { $t: k => k } },
    });
    await flushPromises();
    expect(w.text()).not.toContain(`${C}.VAZIO`);
    expect(w.find('[data-testid="contador"]').exists()).toBe(false);
    soltar(resposta({ comentarios: [], sem_resposta: 0 }));
    await flushPromises();
    expect(w.text()).toContain(`${C}.VAZIO`);
    expect(w.find('[data-testid="contador"]').exists()).toBe(true);
  });

  it('apagar regra pede confirmação antes', async () => {
    const regra = { id: 9, palavra: 'auxilio', texto: 'Oi!', ativa: true };
    const w = await montar({ regras: [regra] });
    RamonIgComentariosAPI.apagarRegra.mockResolvedValue({});
    await w.find('[data-testid="regra-apagar"]').trigger('click');
    expect(RamonIgComentariosAPI.apagarRegra).not.toHaveBeenCalled();
    expect(confirmar(w).text()).toBe(`${C}.REGRAS.APAGAR`);
    await confirmar(w).trigger('click');
    await flushPromises();
    expect(RamonIgComentariosAPI.apagarRegra).toHaveBeenCalledWith(9);
    expect(w.findAll('[data-testid="regra"]')).toHaveLength(0);
  });

  it('"Ativa" recusada pelo servidor volta ao estado real', async () => {
    const regra = { id: 9, palavra: 'auxilio', texto: 'Oi!', ativa: false };
    const w = await montar({ regras: [regra] });
    RamonIgComentariosAPI.atualizarRegra.mockRejectedValue(new Error('x'));
    const caixa = w.find('[data-testid="regra-ativa"]');
    await caixa.setValue(true);
    await flushPromises();
    expect(RamonIgComentariosAPI.atualizarRegra).toHaveBeenCalledWith(9, {
      ativa: true,
    });
    expect(caixa.element.checked).toBe(false);
  });

  it('esconde o botão de Direct quando pode_dm é falso', async () => {
    const w = await montar({ comentarios: [comentario({ pode_dm: false })] });
    expect(w.find('[data-testid="abrir-direct"]').exists()).toBe(false);
  });

  it('avisa quando o Direct automático está desligado', async () => {
    const w = await montar({ dm_auto: false });
    expect(w.find('[data-testid="aviso-dm-auto"]').exists()).toBe(true);
  });

  it('criar regra chama criarRegra', async () => {
    const w = await montar();
    RamonIgComentariosAPI.criarRegra.mockResolvedValue({
      data: { id: 9, palavra: 'auxilio', texto: 'Oi!', ativa: false },
    });
    await w.find('[data-testid="nova-palavra"]').setValue('auxilio');
    await w.find('[data-testid="nova-texto"]').setValue('Oi!');
    await w.find('[data-testid="nova-regra"]').trigger('click');
    await flushPromises();
    expect(RamonIgComentariosAPI.criarRegra).toHaveBeenCalledWith({
      palavra: 'auxilio',
      texto: 'Oi!',
    });
    expect(w.findAll('[data-testid="regra"]')).toHaveLength(1);
  });
});
