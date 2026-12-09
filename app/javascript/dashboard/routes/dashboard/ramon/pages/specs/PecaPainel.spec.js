import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import PecaPainel from '../../components/conteudo/PecaPainel.vue';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';

vi.mock('dashboard/api/ramonConteudo', () => ({
  default: {
    show: vi.fn(),
    agendar: vi.fn(),
    publicarAgora: vi.fn(),
    atualizarLegenda: vi.fn(),
    tentarDeNovo: vi.fn(),
    voltarProntas: vi.fn(),
    marcarPublicada: vi.fn(),
    pedirBlog: vi.fn(),
    cancelarBlog: vi.fn(),
    facebook: vi.fn(),
    facebookTentar: vi.fn(),
  },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key, p) => (p && 'erro' in p ? `${key}|${p.erro}` : key),
  }),
}));

const montada = {
  id: 3,
  status: 'montado',
  gancho: 'G',
  legenda: 'L',
  imagens: ['a.jpg'],
  conteudo: {},
  sugestao_horario: '2026-10-07T15:00:00Z',
};

describe('PecaPainel agenda', () => {
  beforeEach(() => vi.clearAllMocks());

  it('pré-preenche a sugestão e agenda com o horário do campo', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: montada });
    RamonConteudoAPI.agendar.mockResolvedValue({
      data: { ...montada, status: 'agendado' },
    });
    const w = mount(PecaPainel, { props: { pecaId: 3 } });
    await flushPromises();
    const campo = w.find('[data-testid="agendar-quando"]');
    expect(campo.element.value).not.toBe('');
    await w.find('[data-testid="agendar"]').trigger('click');
    expect(RamonConteudoAPI.agendar).toHaveBeenCalledWith(
      3,
      new Date(campo.element.value).toISOString()
    );
  });

  it('salva a legenda editada antes de agendar', async () => {
    const ordem = [];
    RamonConteudoAPI.show.mockResolvedValue({ data: montada });
    RamonConteudoAPI.atualizarLegenda.mockImplementation(async () => {
      ordem.push('legenda');
      return { data: { ...montada, legenda: 'Nova' } };
    });
    RamonConteudoAPI.agendar.mockImplementation(async () => {
      ordem.push('agendar');
      return { data: { ...montada, status: 'agendado' } };
    });
    const w = mount(PecaPainel, { props: { pecaId: 3 } });
    await flushPromises();
    await w.find('textarea').setValue('Nova');
    await w.find('[data-testid="agendar"]').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.atualizarLegenda).toHaveBeenCalledWith(3, 'Nova');
    expect(ordem).toEqual(['legenda', 'agendar']);
  });
});

const montar = (props = {}) =>
  mount(PecaPainel, {
    props: { pecaId: 3, ...props },
    global: { mocks: { $t: key => key } },
  });

describe('PecaPainel publicação', () => {
  beforeEach(() => vi.clearAllMocks());

  it('publicar agora pede confirmação antes de chamar a API', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: montada });
    RamonConteudoAPI.publicarAgora.mockResolvedValue({
      data: { ...montada, status: 'agendado' },
    });
    const w = montar();
    await flushPromises();
    await w.find('[data-testid="publicar-agora"]').trigger('click');
    expect(RamonConteudoAPI.publicarAgora).not.toHaveBeenCalled();
    await w.find('[data-testid="confirm-modal-confirm"]').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.publicarAgora).toHaveBeenCalledWith(3);
  });

  it('falha ambígua só libera tentar de novo depois do "conferi"', async () => {
    const falhou = { ...montada, status: 'falhou', ambigua: true, erro: 'x' };
    RamonConteudoAPI.show.mockResolvedValue({ data: falhou });
    RamonConteudoAPI.tentarDeNovo.mockResolvedValue({
      data: { ...falhou, status: 'agendado' },
    });
    const w = montar();
    await flushPromises();
    const botao = () => w.find('[data-testid="tentar-de-novo"]');
    expect(botao().attributes('disabled')).toBeDefined();
    await w.find('[data-testid="conferi-instagram"]').setValue(true);
    expect(botao().attributes('disabled')).toBeUndefined();
    await botao().trigger('click');
    await w.find('[data-testid="confirm-modal-confirm"]').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.tentarDeNovo).toHaveBeenCalledWith(3, true);
  });
});

describe('PecaPainel token, falha e legenda', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sem token do IG bloqueia agendar e publicar', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: montada });
    const w = montar({ tokenIg: false });
    await flushPromises();
    expect(w.text()).toContain('RAMON.CONTEUDO.SEM_TOKEN');
    expect(
      w.find('[data-testid="agendar"]').attributes('disabled')
    ).toBeDefined();
    expect(
      w.find('[data-testid="publicar-agora"]').attributes('disabled')
    ).toBeDefined();
  });

  it('peça que falhou volta pra Prontas', async () => {
    const falhou = { ...montada, status: 'falhou', erro: 'x' };
    RamonConteudoAPI.show.mockResolvedValue({ data: falhou });
    RamonConteudoAPI.voltarProntas.mockResolvedValue({ data: montada });
    const w = montar();
    await flushPromises();
    await w.find('[data-testid="voltar-prontas"]').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.voltarProntas).toHaveBeenCalledWith(3, false);
    expect(w.emitted('changed')).toBeTruthy();
  });

  it('contador da legenda fica ruby no limite de hashtags', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: montada });
    const w = montar();
    await flushPromises();
    const tags = Array.from({ length: 30 }, (_, i) => `#t${i}`).join(' ');
    await w.find('textarea').setValue(tags);
    const contador = w.findAll('[data-testid="legenda-contador"] span');
    expect(contador[0].classes()).toContain('text-n-slate-10');
    expect(contador[1].classes()).toContain('text-n-ruby-11');
  });
});

describe('PecaPainel andamento', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mostra a faixa "publicando" e recarrega quando o status da lista muda', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: { ...montada, status: 'publicando' },
    });
    const w = montar({ status: 'publicando' });
    await flushPromises();
    expect(w.find('[data-testid="peca-andamento"]').text()).toBe(
      'RAMON.CONTEUDO.PUBLICANDO'
    );
    RamonConteudoAPI.show.mockResolvedValue({
      data: { ...montada, status: 'publicado' },
    });
    await w.setProps({ status: 'publicado' });
    await flushPromises();
    expect(RamonConteudoAPI.show).toHaveBeenCalledTimes(2);
    expect(w.find('[data-testid="peca-andamento"]').exists()).toBe(false);
  });
});

describe('PecaPainel fora do hub, story e só leitura', () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(['montado', 'agendado', 'falhou'])(
    'em %s registra a publicação feita fora do hub, mesmo sem token',
    async status => {
      RamonConteudoAPI.show.mockResolvedValue({ data: { ...montada, status } });
      RamonConteudoAPI.marcarPublicada.mockResolvedValue({
        data: { ...montada, status: 'publicado' },
      });
      const w = montar({ tokenIg: false });
      await flushPromises();
      const botao = () => w.find('[data-testid="marcar-publicada"]');
      expect(botao().attributes('disabled')).toBeDefined();
      await w
        .find('[data-testid="marcar-publicada-link"]')
        .setValue('https://www.instagram.com/p/abc/');
      await botao().trigger('click');
      await flushPromises();
      expect(RamonConteudoAPI.marcarPublicada).toHaveBeenCalledWith(
        3,
        'https://www.instagram.com/p/abc/'
      );
    }
  );

  it('mostra a miniatura do story de chamada', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: {
        ...montada,
        story: { id: 9, status: 'agendado', imagem: 's.jpg' },
      },
    });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="story-previa"]').exists()).toBe(true);
    expect(w.text()).toContain('RAMON.CONTEUDO.STORY_CHAMADA');
    expect(w.find('[data-testid="story-previa"] img').attributes('alt')).toBe(
      'RAMON.CONTEUDO.STORY_CHAMADA'
    );
  });

  it('miniatura do story mostra o status e links sublinhados', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: {
        ...montada,
        status: 'publicado',
        permalink: 'https://www.instagram.com/p/x/',
        story: {
          id: 9,
          status: 'publicado',
          imagem: 's.jpg',
          permalink: 'https://www.instagram.com/stories/x/',
        },
      },
    });
    const w = montar();
    await flushPromises();
    const previa = w.find('[data-testid="story-previa"]');
    expect(previa.text()).toContain('RAMON.CONTEUDO.STORY_STATUS.PUBLICADO');
    expect(previa.find('video').exists()).toBe(false);
    const links = w.findAll('a[href*="instagram.com"]');
    expect(links).toHaveLength(2);
    links.forEach(a => expect(a.classes()).toContain('underline'));
  });

  it('story agendado mostra o horário', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: {
        ...montada,
        story: {
          id: 9,
          status: 'agendado',
          imagem: 's.jpg',
          agendado_para: '2026-12-10T15:30:00Z',
        },
      },
    });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="story-previa"]').text()).toContain(
      'RAMON.CONTEUDO.AGENDADA_PARA'
    );
  });

  it('campo do link tem rótulo visível e placeholder só de exemplo', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: montada });
    const w = montar();
    await flushPromises();
    const campo = w.find('[data-testid="marcar-publicada-link"]');
    expect(campo.attributes('placeholder')).toBe(
      'RAMON.CONTEUDO.LINK_POST_EXEMPLO'
    );
    const rotulo = w.find(`label[for="${campo.attributes('id')}"]`);
    expect(rotulo.text()).toBe('RAMON.CONTEUDO.LINK_POST');
  });

  it('carrossel tem o bloco de refazer cards', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: { ...montada, tipo: 'carrossel' },
    });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="refazer"]').exists()).toBe(true);
  });

  it('refazer cards só para carrossel/estático', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: { ...montada, tipo: 'reel', video_url: 'v.mp4' },
    });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="refazer"]').exists()).toBe(false);
    expect(w.find('[data-testid="video"]').exists()).toBe(true);
  });

  it('sem pode_editar: legenda como texto e nenhum botão de ação', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: {
        ...montada,
        story: { id: 9, status: 'agendado', imagem: 's.jpg' },
      },
    });
    const w = montar({ podeEditar: false });
    await flushPromises();
    expect(w.find('textarea').exists()).toBe(false);
    ['agendar', 'publicar-agora', 'marcar-publicada', 'peca-aprovar'].forEach(
      id => expect(w.find(`[data-testid="${id}"]`).exists()).toBe(false)
    );
    expect(w.find('[data-testid="story-previa"]').exists()).toBe(true);
  });
});

describe('PecaPainel opções do horário', () => {
  beforeEach(() => vi.clearAllMocks());
  const rascunho = { ...montada, status: 'rascunho', campos: {} };

  it('opções lado a lado (miniatura + "Opção N" + gancho), atual marcada, clique emite trocar, "Aprovar esta opção" e o aviso das outras', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: {
        ...rascunho,
        opcoes: [
          { id: 2, gancho: 'A' },
          { id: 3, gancho: 'B' },
          { id: 4, gancho: 'C' },
        ],
      },
    });
    const w = montar();
    await flushPromises();
    const botoes = w.findAll('[data-testid="peca-opcao"]');
    expect(botoes).toHaveLength(3);
    botoes.forEach(b =>
      expect(b.find('[data-testid="capa-prevista"]').exists()).toBe(true)
    );
    expect(botoes[2].text()).toContain('RAMON.PLANNER.OPCAO_N');
    expect(botoes[2].text()).toContain('C');
    expect(botoes[1].classes()).toContain('border-n-blue-9');
    expect(botoes[1].attributes('aria-pressed')).toBe('true');
    expect(botoes[0].attributes('aria-pressed')).toBe('false');
    await botoes[2].trigger('click');
    expect(w.emitted('trocar')[0]).toEqual([4]);
    expect(w.find('[data-testid="peca-aprovar"]').text()).toContain(
      'RAMON.CONTEUDO.ESCOLHER_APROVAR'
    );
    expect(w.get('[data-testid="peca-aprovar-aviso"]').text()).toContain(
      'RAMON.CONTEUDO.APROVAR_REPROVA_OUTRAS'
    );
  });

  it('sem opções: sem faixa e botão segue "Aprovar"', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: { ...rascunho, opcoes: [] },
    });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="peca-opcoes"]').exists()).toBe(false);
    expect(w.find('[data-testid="peca-aprovar-aviso"]').exists()).toBe(false);
    expect(w.find('[data-testid="peca-aprovar"]').text()).toContain(
      'RAMON.CONTEUDO.APROVAR'
    );
  });
});

describe('PecaPainel prévia do rascunho e Esc', () => {
  beforeEach(() => vi.clearAllMocks());
  const rascunho = {
    ...montada,
    status: 'rascunho',
    conteudo: {
      fields: { capa_titulo: 'Titulo da capa', capa_marca: 'Titulo' },
    },
  };
  const esc = () =>
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

  it('mostra card a card e não a chave crua', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: rascunho });
    const w = montar();
    await flushPromises();
    expect(w.text()).toContain('RAMON.CONTEUDO.PREVIA.CARD');
    expect(w.text()).toContain('Titulo da capa');
    expect(w.text()).not.toContain('capa_titulo');
    expect(w.text()).not.toContain('capa_marca');
  });

  it('Esc emite close; com confirmação aberta, não', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: { ...montada, status: 'montado' },
    });
    const w = montar();
    await flushPromises();
    esc();
    expect(w.emitted('close')).toHaveLength(1);
    await w.find('[data-testid="publicar-agora"]').trigger('click');
    esc();
    expect(w.emitted('close')).toHaveLength(1);
    w.unmount();
  });
});

describe('PecaPainel post de blog', () => {
  beforeEach(() => vi.clearAllMocks());
  const comBlog = extra => ({ ...montada, pode_blog: true, ...extra });

  it('admin pede o blog; vira "Blog pedido" com Cancelar pedido', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: comBlog() });
    RamonConteudoAPI.pedirBlog.mockResolvedValue({
      data: comBlog({ blog_pedido_em: '2026-12-08T12:00:00Z' }),
    });
    const w = montar();
    await flushPromises();
    await w.find('[data-testid="blog-pedir"]').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.pedirBlog).toHaveBeenCalledWith(3);
    const bloco = w.get('[data-testid="peca-blog"]');
    expect(bloco.text()).toContain('RAMON.CONTEUDO.BLOG.PEDIDO');
    expect(bloco.find('[data-testid="blog-pedir"]').exists()).toBe(false);
    await w.find('[data-testid="blog-cancelar"]').trigger('click');
    expect(RamonConteudoAPI.cancelarBlog).toHaveBeenCalledWith(3);
  });

  it('com o link devolvido mostra "Rascunho no site" sem cancelar', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: comBlog({
        blog_pedido_em: '2026-12-08T12:00:00Z',
        blog_url: 'https://github.com/x/pull/9',
      }),
    });
    const w = montar();
    await flushPromises();
    const link = w.get('[data-testid="peca-blog"] a');
    expect(link.attributes()).toMatchObject({
      href: 'https://github.com/x/pull/9',
      target: '_blank',
    });
    expect(link.text()).toBe('RAMON.CONTEUDO.BLOG.RASCUNHO');
    expect(w.find('[data-testid="blog-cancelar"]').exists()).toBe(false);
  });

  it('sem pode_blog, ou advogada só lendo, não há botão de pedir', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: montada });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="peca-blog"]').exists()).toBe(false);

    RamonConteudoAPI.show.mockResolvedValue({ data: comBlog() });
    const leitora = montar({ podeEditar: false });
    await flushPromises();
    expect(leitora.find('[data-testid="blog-pedir"]').exists()).toBe(false);
  });
});

describe('PecaPainel Facebook', () => {
  beforeEach(() => vi.clearAllMocks());
  const fb = extra => ({
    ativo: true,
    conectado: true,
    status: null,
    permalink: null,
    erro: null,
    travado: false,
    pode_tentar: false,
    ...extra,
  });
  const comFb = extra => ({ ...montada, facebook: fb(extra) });

  it('caixinha marcada quando ativo; clicar desliga via API', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: comFb() });
    RamonConteudoAPI.facebook.mockResolvedValue({
      data: comFb({ ativo: false }),
    });
    const w = montar();
    await flushPromises();
    const caixa = w.get('[data-testid="fb-caixinha"]');
    expect(caixa.element.checked).toBe(true);
    await caixa.setValue(false);
    await flushPromises();
    expect(RamonConteudoAPI.facebook).toHaveBeenCalledWith(3, false);
  });

  it('avisa quando a Página não está conectada', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: comFb({ conectado: false }),
    });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="fb-nao-conectado"]').exists()).toBe(true);
  });

  it('publicado: link do post e caixinha travada', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: comFb({
        status: 'publicado',
        permalink: 'https://fb.com/p/1',
        travado: true,
      }),
    });
    const w = montar();
    await flushPromises();
    const link = w.get('[data-testid="fb-no-ar"] a');
    expect(link.attributes('href')).toBe('https://fb.com/p/1');
    expect(link.attributes('rel')).toBe('noopener noreferrer');
    expect(
      w.get('[data-testid="fb-caixinha"]').attributes('disabled')
    ).toBeDefined();
  });

  it('falhou: mostra o erro e tentar de novo passa pela confirmação', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: comFb({
        status: 'falhou',
        erro: 'token vencido',
        pode_tentar: true,
      }),
    });
    RamonConteudoAPI.facebookTentar.mockResolvedValue({
      data: comFb({ status: 'publicando' }),
    });
    const w = montar();
    await flushPromises();
    expect(w.get('[data-testid="fb-falhou"]').text()).toContain(
      'RAMON.CONTEUDO.FACEBOOK.FALHOU'
    );
    await w.get('[data-testid="fb-tentar"]').trigger('click');
    expect(RamonConteudoAPI.facebookTentar).not.toHaveBeenCalled();
    await w.get('[data-testid="confirm-modal-confirm"]').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.facebookTentar).toHaveBeenCalledWith(3);
  });

  it('sem podeEditar: caixinha travada e sem tentar de novo', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: comFb({ status: 'falhou', erro: 'x' }),
    });
    const w = montar({ podeEditar: false });
    await flushPromises();
    expect(
      w.get('[data-testid="fb-caixinha"]').attributes('disabled')
    ).toBeDefined();
    expect(w.find('[data-testid="fb-tentar"]').exists()).toBe(false);
  });

  it('sem facebook ou reprovada: sem a seção', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: montada });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="peca-facebook"]').exists()).toBe(false);
    RamonConteudoAPI.show.mockResolvedValue({
      data: { ...comFb(), status: 'reprovado' },
    });
    const r = montar();
    await flushPromises();
    expect(r.find('[data-testid="peca-facebook"]').exists()).toBe(false);
  });

  it('servidor recusa: a caixinha volta ao valor real', async () => {
    RamonConteudoAPI.show.mockResolvedValue({ data: comFb() });
    RamonConteudoAPI.facebook.mockRejectedValue({
      response: { data: { error: 'x' } },
    });
    const w = montar();
    await flushPromises();
    const caixa = w.get('[data-testid="fb-caixinha"]');
    await caixa.setValue(false);
    await flushPromises();
    expect(caixa.element.checked).toBe(true);
  });

  it('publicando parado: botão de tentar vem de pode_tentar', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: comFb({ status: 'publicando', pode_tentar: true }),
    });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="fb-tentar"]').exists()).toBe(true);
  });

  it('publicando recente: sem botão e caixinha travada pelo servidor', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: comFb({ status: 'publicando', travado: true }),
    });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="fb-tentar"]').exists()).toBe(false);
    expect(
      w.get('[data-testid="fb-caixinha"]').attributes('disabled')
    ).toBeDefined();
  });

  it('story que falhou: linha própria e tentar de novo com o id da story', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: {
        ...comFb({ status: 'publicado', travado: true }),
        story: {
          id: 9,
          status: 'publicado',
          facebook: fb({ status: 'falhou', erro: 'boom', pode_tentar: true }),
        },
      },
    });
    RamonConteudoAPI.facebookTentar.mockResolvedValue({
      data: comFb({ status: 'publicado', travado: true }),
    });
    const w = montar();
    await flushPromises();
    expect(w.get('[data-testid="fb-story"]').text()).toContain(
      'RAMON.CONTEUDO.FACEBOOK.STORY_FALHOU'
    );
    expect(w.get('[data-testid="fb-story"]').text()).toContain('boom');
    await w.get('[data-testid="fb-story-tentar"]').trigger('click');
    await w.get('[data-testid="confirm-modal-confirm"]').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.facebookTentar).toHaveBeenCalledWith(9);
  });

  it('mãe sem destino mas story com destino: a seção aparece', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: {
        ...comFb({}),
        status: 'publicado',
        story: {
          id: 9,
          status: 'publicado',
          facebook: fb({ status: 'falhou', erro: 'boom', pode_tentar: true }),
        },
      },
    });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="fb-story-tentar"]').exists()).toBe(true);
  });

  it('já publicada no Instagram sem destino do Facebook: sem a seção', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: { ...comFb(), status: 'publicado' },
    });
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="peca-facebook"]').exists()).toBe(false);
  });

  it('falhou sem erro: não escreve "null"', async () => {
    RamonConteudoAPI.show.mockResolvedValue({
      data: comFb({ status: 'falhou', erro: null }),
    });
    const w = montar();
    await flushPromises();
    expect(w.get('[data-testid="fb-falhou"]').text()).not.toContain('null');
  });
});
