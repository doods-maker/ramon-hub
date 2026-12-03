import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import Conteudo from '../Conteudo.vue';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';

vi.mock('dashboard/api/ramonConteudo', () => ({ default: { get: vi.fn() } }));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));

const peca = (id, status, extra = {}) => ({
  id,
  status,
  gancho: `Peça ${id}`,
  tipo: 'carrossel',
  tese: 'bpc',
  capa: null,
  travada: false,
  ...extra,
});

describe('Conteudo reel e fora do hub', () => {
  const montarCom = async payload => {
    RamonConteudoAPI.get.mockResolvedValue({
      data: { payload, pode_editar: false },
    });
    const wrapper = mount(Conteudo, {
      global: { stubs: { PecaPainel: true, RamonPageHeader: true } },
    });
    await flushPromises();
    return wrapper;
  };

  it('cartão de reel tem capa 9:16 e selo só no Trial Reel', async () => {
    const w = await montarCom([
      peca(1, 'montado', { tipo: 'reel', capa: 'c.jpg' }),
      peca(2, 'montado', { tipo: 'reel', trial: true, capa: 'd.jpg' }),
      peca(3, 'montado', { capa: 'e.jpg' }),
    ]);
    const cards = w.findAll('[data-testid="peca-card"]');
    expect(cards[0].find('img').classes()).toContain('aspect-[9/16]');
    expect(cards[0].text()).toContain('RAMON.CONTEUDO.TIPO.REEL');
    expect(cards[0].text()).not.toContain('RAMON.CONTEUDO.TRIAL_REEL');
    expect(cards[1].text()).toContain('RAMON.CONTEUDO.TIPO.REEL');
    expect(cards[1].text()).toContain('RAMON.CONTEUDO.TRIAL_REEL');
    expect(cards[2].find('img').classes()).toContain('aspect-[4/5]');
    expect(cards[2].text()).not.toContain('RAMON.CONTEUDO.TRIAL_REEL');
  });

  it('selo "Publicada fora do hub" no cartão', async () => {
    const w = await montarCom([peca(1, 'publicado', { publicado_fora: true })]);
    expect(w.find('[data-testid="peca-card"]').text()).toContain(
      'RAMON.CONTEUDO.PUBLICADA_FORA'
    );
  });

  it('repassa pode_editar ao painel', async () => {
    const w = await montarCom([peca(1, 'montado')]);
    await w.find('[data-testid="peca-card"]').trigger('click');
    expect(w.findComponent({ name: 'PecaPainel' }).props('podeEditar')).toBe(
      false
    );
  });
});

describe('Conteudo', () => {
  it('distribui as peças nas 5 colunas', async () => {
    RamonConteudoAPI.get.mockResolvedValue({
      data: {
        payload: [
          peca(1, 'rascunho'),
          peca(2, 'montando'),
          peca(3, 'montado'),
          peca(4, 'falhou'),
          peca(5, 'publicado'),
        ],
      },
    });
    const wrapper = mount(Conteudo, {
      global: { stubs: { PecaPainel: true, RamonPageHeader: true } },
    });
    await flushPromises();
    const ids = col =>
      wrapper.findAll(`[data-testid="coluna-${col}"] [data-testid="peca-card"]`)
        .length;
    expect([
      ids('pauta'),
      ids('montando'),
      ids('prontas'),
      ids('agendadas'),
      ids('publicadas'),
    ]).toEqual([1, 1, 1, 1, 1]);
  });

  it('marca peça travada', async () => {
    RamonConteudoAPI.get.mockResolvedValue({
      data: { payload: [peca(1, 'montando', { travada: true })] },
    });
    const wrapper = mount(Conteudo, {
      global: { stubs: { PecaPainel: true, RamonPageHeader: true } },
    });
    await flushPromises();
    expect(wrapper.find('[data-testid="peca-travada"]').exists()).toBe(true);
  });

  it('avisa no topo quando o token do IG não está configurado', async () => {
    RamonConteudoAPI.get.mockResolvedValue({
      data: { payload: [], token_ig: false },
    });
    const wrapper = mount(Conteudo, {
      global: { stubs: { PecaPainel: true, RamonPageHeader: true } },
    });
    await flushPromises();
    expect(wrapper.find('[data-testid="sem-token"]').exists()).toBe(true);
  });

  it('recarrega a cada 30s enquanto houver peça agendada e para sem nenhuma', async () => {
    vi.useFakeTimers();
    RamonConteudoAPI.get.mockClear();
    RamonConteudoAPI.get.mockResolvedValue({
      data: { payload: [peca(1, 'agendado')], token_ig: true },
    });
    const wrapper = mount(Conteudo, {
      global: { stubs: { PecaPainel: true, RamonPageHeader: true } },
    });
    await flushPromises();
    expect(RamonConteudoAPI.get).toHaveBeenCalledTimes(1);

    RamonConteudoAPI.get.mockResolvedValue({
      data: { payload: [peca(1, 'publicado')], token_ig: true },
    });
    await vi.advanceTimersByTimeAsync(30 * 1000);
    expect(RamonConteudoAPI.get).toHaveBeenCalledTimes(2);

    // sem peça em andamento: o timer parou
    await vi.advanceTimersByTimeAsync(90 * 1000);
    expect(RamonConteudoAPI.get).toHaveBeenCalledTimes(2);
    wrapper.unmount();
    vi.useRealTimers();
  });
});
