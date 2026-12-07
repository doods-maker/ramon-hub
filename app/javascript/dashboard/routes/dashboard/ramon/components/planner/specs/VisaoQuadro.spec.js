import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import VisaoQuadro from '../VisaoQuadro.vue';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';
import { routes } from '../../../ramon.routes';

vi.mock('dashboard/api/ramonConteudo', () => ({
  default: {
    get: vi.fn(),
    show: vi.fn(),
    aprovar: vi.fn(),
    agendar: vi.fn(),
    revisaoLink: vi.fn(),
  },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('@vueuse/core', () => ({ onKeyStroke: vi.fn() }));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key, args) => (args ? `${key} ${JSON.stringify(args)}` : key),
  }),
}));

const SUGESTAO = '2026-12-10T15:00:00Z';
const peca = (id, status, extra = {}) => ({
  id,
  status,
  gancho: `Peça ${id}`,
  tipo: 'carrossel',
  tese: 'bpc',
  capa: null,
  travada: false,
  notas: 0,
  notas_novas: 0,
  ...extra,
});
const indice = (payload, extra = {}) => ({
  data: { payload, token_ig: true, pode_editar: true, ...extra },
});

const montar = async (payload, extra) => {
  RamonConteudoAPI.get.mockResolvedValue(indice(payload, extra));
  const w = mount(VisaoQuadro, { props: { podeEditar: true } });
  await flushPromises();
  return w;
};
const botao = (w, teste) => w.find(`[data-testid="${teste}"]`);

describe('VisaoQuadro', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    RamonConteudoAPI.show.mockResolvedValue({
      data: peca(2, 'montado', { sugestao_horario: SUGESTAO }),
    });
  });

  it('distribui as peças nas 5 colunas, com contador e aviso de token', async () => {
    const w = await montar(
      [
        peca(1, 'rascunho'),
        peca(2, 'montando'),
        peca(3, 'montado'),
        peca(4, 'falhou'),
        peca(5, 'publicado'),
      ],
      { token_ig: false }
    );
    const n = col =>
      w.findAll(`[data-testid="coluna-${col}"] [data-testid="peca-card"]`)
        .length;
    expect(
      ['pauta', 'montando', 'prontas', 'agendadas', 'publicadas'].map(n)
    ).toEqual([1, 1, 1, 1, 1]);
    expect(w.find('[data-testid="coluna-pauta"] h2').text()).toContain('1');
    expect(w.find('[data-testid="sem-token"]').exists()).toBe(true);
  });

  it('cartão mostra chip de formato e notas com selo "nova"', async () => {
    const w = await montar([
      peca(1, 'montado', { notas: 3, notas_novas: 1 }),
      peca(2, 'montado', { notas: 2 }),
    ]);
    const [a, b] = w.findAll('[data-testid="peca-card"]');
    expect(a.find('[data-testid="cartao-formato"]').exists()).toBe(true);
    expect(a.find('[data-testid="cartao-notas"]').text()).toContain('3');
    expect(a.find('[data-testid="cartao-nota-nova"]').exists()).toBe(true);
    expect(b.find('[data-testid="cartao-nota-nova"]').exists()).toBe(false);
  });

  it('cartão com várias opções mostra o selo; sem opções não', async () => {
    const w = await montar([
      peca(1, 'rascunho', { n_opcoes: 3 }),
      peca(2, 'rascunho', { n_opcoes: 0 }),
    ]);
    const [a, b] = w.findAll('[data-testid="peca-card"]');
    expect(a.find('[data-testid="cartao-opcoes"]').text()).toContain(
      'RAMON.PLANNER.OPCOES'
    );
    expect(b.find('[data-testid="cartao-opcoes"]').exists()).toBe(false);
  });

  it('cartão com opções não aprova no clique: sem "Aprovar pauta", o cartão abre a gaveta', async () => {
    const w = await montar([
      peca(1, 'rascunho', { n_opcoes: 3 }),
      peca(2, 'rascunho', { n_opcoes: 0 }),
    ]);
    const [a, b] = w.findAll('[data-testid="peca-card"]');
    expect(a.find('[data-testid="aprovar-pauta"]').exists()).toBe(false);
    expect(b.find('[data-testid="aprovar-pauta"]').exists()).toBe(true);
    await a.trigger('click');
    expect(w.emitted('abrir')[0]).toEqual([{ tipo: 'peca', id: 1 }]);
  });

  it('Enter e Espaço no cartão também abrem a peça', async () => {
    const w = await montar([peca(7, 'montado')]);
    const card = w.find('[data-testid="peca-card"]');
    await card.trigger('keydown', { key: 'Enter' });
    await card.trigger('keydown', { key: ' ' });
    expect(w.emitted('abrir')).toEqual([
      [{ tipo: 'peca', id: 7 }],
      [{ tipo: 'peca', id: 7 }],
    ]);
  });

  it('avisa o token e o status das peças a cada carga', async () => {
    const w = await montar([peca(7, 'montado')], { token_ig: false });
    expect(w.emitted('carregado')[0]).toEqual([
      { tokenIg: false, status: { 7: 'montado' } },
    ]);
  });

  it('clicar no cartão emite abrir com a peça', async () => {
    const w = await montar([peca(7, 'montado')]);
    await w.find('[data-testid="peca-card"]').trigger('click');
    expect(w.emitted('abrir')[0]).toEqual([{ tipo: 'peca', id: 7 }]);
  });

  it('Pauta aprova no cartão', async () => {
    RamonConteudoAPI.aprovar.mockResolvedValue({ data: {} });
    const w = await montar([peca(1, 'rascunho')]);
    await botao(w, 'aprovar-pauta').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.aprovar).toHaveBeenCalledWith(1);
    expect(w.emitted('abrir')).toBeUndefined();
    expect(RamonConteudoAPI.get).toHaveBeenCalledTimes(2);
  });

  it('Prontas pede confirmação com o horário sugerido e agenda', async () => {
    RamonConteudoAPI.agendar.mockResolvedValue({ data: {} });
    const w = await montar([peca(2, 'montado')]);
    await botao(w, 'aprovar-agendar').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.show).toHaveBeenCalledWith(2);
    // modal aberto, nada agendado ainda
    expect(RamonConteudoAPI.agendar).not.toHaveBeenCalled();
    const modal = w.findComponent({ name: 'ConfirmModal' });
    expect(modal.exists()).toBe(true);
    expect(modal.text()).toContain('RAMON.PLANNER.QUADRO.CONFIRMAR_MSG');
    await botao(w, 'confirm-modal-confirm').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.agendar).toHaveBeenCalledWith(2, SUGESTAO);
    expect(w.findComponent({ name: 'ConfirmModal' }).exists()).toBe(false);
  });

  it('cancelar a confirmação não agenda nada', async () => {
    const w = await montar([peca(2, 'montado')]);
    await botao(w, 'aprovar-agendar').trigger('click');
    await flushPromises();
    await botao(w, 'confirm-modal-cancel').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.agendar).not.toHaveBeenCalled();
    expect(w.findComponent({ name: 'ConfirmModal' }).exists()).toBe(false);
  });

  it('sem sugestão de horário não abre confirmação', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: peca(2, 'montado', { sugestao_horario: null }),
    });
    const w = await montar([peca(2, 'montado')]);
    await botao(w, 'aprovar-agendar').trigger('click');
    await flushPromises();
    expect(w.findComponent({ name: 'ConfirmModal' }).exists()).toBe(false);
    expect(RamonConteudoAPI.agendar).not.toHaveBeenCalled();
  });

  it('sem token do IG não oferece agendar', async () => {
    const w = await montar([peca(2, 'montado')], { token_ig: false });
    expect(botao(w, 'aprovar-agendar').exists()).toBe(false);
  });

  it('advogada vê o quadro sem botões nem link', async () => {
    const w = await montar([peca(1, 'rascunho'), peca(2, 'montado')], {
      pode_editar: false,
    });
    await w.setProps({ podeEditar: false });
    expect(w.findAll('[data-testid="peca-card"]')).toHaveLength(2);
    expect(botao(w, 'aprovar-pauta').exists()).toBe(false);
    expect(botao(w, 'aprovar-agendar').exists()).toBe(false);
    expect(botao(w, 'cartao-link').exists()).toBe(false);
  });

  it('Publicadas não mostram o 🔗 (o link nasceria fechado)', async () => {
    const w = await montar([peca(1, 'publicado')]);
    expect(botao(w, 'cartao-link').exists()).toBe(false);
  });

  it('🔗 gera e copia o link de revisão', async () => {
    RamonConteudoAPI.revisaoLink.mockResolvedValue({ data: { url: 'u' } });
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const w = await montar([peca(1, 'montado')]);
    await botao(w, 'cartao-link').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.revisaoLink).toHaveBeenCalledWith(1);
    expect(writeText).toHaveBeenCalledWith('u');
    expect(w.emitted('abrir')).toBeUndefined();
  });

  it('sem clipboard o Quadro mostra a URL para copiar à mão', async () => {
    RamonConteudoAPI.revisaoLink.mockResolvedValue({ data: { url: 'u' } });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('x')) },
      configurable: true,
    });
    const w = await montar([peca(1, 'montado')]);
    expect(botao(w, 'link-url').exists()).toBe(false);
    await botao(w, 'cartao-link').trigger('click');
    await flushPromises();
    expect(botao(w, 'link-url').element.value).toBe('u');
    await botao(w, 'link-fechar').trigger('click');
    expect(botao(w, 'link-url').exists()).toBe(false);
  });

  it('recarrega a cada 30s enquanto houver peça agendada e para sem nenhuma', async () => {
    vi.useFakeTimers();
    RamonConteudoAPI.get.mockResolvedValue(indice([peca(1, 'agendado')]));
    const w = mount(VisaoQuadro, { props: { podeEditar: true } });
    await flushPromises();
    expect(RamonConteudoAPI.get).toHaveBeenCalledTimes(1);
    RamonConteudoAPI.get.mockResolvedValue(indice([peca(1, 'publicado')]));
    await vi.advanceTimersByTimeAsync(30 * 1000);
    expect(RamonConteudoAPI.get).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(90 * 1000);
    expect(RamonConteudoAPI.get).toHaveBeenCalledTimes(2);
    w.unmount();
    vi.useRealTimers();
  });

  it('erro de carga mostra aviso', async () => {
    RamonConteudoAPI.get.mockRejectedValue(new Error('x'));
    const w = mount(VisaoQuadro, { props: { podeEditar: true } });
    await flushPromises();
    expect(w.text()).toContain('RAMON.CONTEUDO.LOAD_ERROR');
  });
});

describe('rota antiga do Conteúdo', () => {
  it('rota antiga do Conteúdo redireciona para o Quadro', () => {
    const antiga = routes.find(r => r.name === 'ramon_conteudo');
    expect(antiga.redirect({ params: { accountId: '1' } })).toEqual({
      name: 'ramon_marketing_planner',
      params: { accountId: '1' },
      query: { visao: 'quadro' },
    });
  });
});
