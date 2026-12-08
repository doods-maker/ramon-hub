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
    global: { stubs: { RamonPageHeader: true } },
  });
  await flushPromises();
  return w;
};

describe('MarketingComentarios', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lista os comentários e o contador', async () => {
    const w = await montar();
    expect(RamonIgComentariosAPI.listar).toHaveBeenCalledWith('sem_resposta');
    expect(w.findAll('[data-testid="comentario"]')).toHaveLength(2);
    expect(w.find('[data-testid="comentario"]').text()).toContain('@joao');
    expect(w.find('[data-testid="contador"]').text()).toContain('2');
  });

  it('Responder chama a API com o texto e troca o comentário', async () => {
    const w = await montar();
    RamonIgComentariosAPI.responder.mockResolvedValue({
      data: comentario({ resposta: 'Já te chamo!' }),
    });
    const btn = () => w.find('[data-testid="responder"]');
    expect(btn().attributes('disabled')).toBeDefined();
    await w.find('[data-testid="texto"]').setValue('Já te chamo!');
    await btn().trigger('click');
    await flushPromises();
    expect(RamonIgComentariosAPI.responder).toHaveBeenCalledWith(
      1,
      'Já te chamo!'
    );
    expect(w.find('[data-testid="resposta"]').text()).toBe('Já te chamo!');
  });

  it('esconde o botão de Direct quando pode_dm é falso', async () => {
    const w = await montar({ comentarios: [comentario({ pode_dm: false })] });
    expect(w.find('[data-testid="direct"]').exists()).toBe(false);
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
