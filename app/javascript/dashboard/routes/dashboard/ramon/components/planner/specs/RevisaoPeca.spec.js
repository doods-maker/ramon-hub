import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import RevisaoPeca from '../RevisaoPeca.vue';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';
import RamonCalendarioAPI from 'dashboard/api/ramonCalendario';
import { useAlert } from 'dashboard/composables';

vi.mock('dashboard/api/ramonConteudo', () => ({
  default: {
    notas: vi.fn(),
    criarNota: vi.fn(),
    versoes: vi.fn(),
    revisaoLink: vi.fn(),
  },
}));
vi.mock('dashboard/api/ramonCalendario', () => ({
  default: {
    notas: vi.fn(),
    criarNota: vi.fn(),
    versoes: vi.fn(),
    revisaoLink: vi.fn(),
  },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));

const nota = {
  id: 1,
  autor: 'Gabriela',
  origem: 'hub',
  texto: 'Trocar o gancho',
  created_at: '2026-12-05T10:00:00Z',
};

const montar = (props = {}) =>
  mount(RevisaoPeca, {
    props: { tipo: 'peca', id: 9, podeEditar: true, ...props },
  });

describe('RevisaoPeca', () => {
  beforeEach(() => {
    RamonConteudoAPI.notas.mockResolvedValue({
      data: {
        notas: [nota],
        mencionaveis: [
          { id: 3, nome: 'Tamires' },
          { id: 4, nome: 'Gabriela' },
        ],
      },
    });
    RamonConteudoAPI.versoes.mockResolvedValue({
      data: [
        {
          id: 2,
          campo: 'legenda',
          antes: 'o INSS sempre erra na análise',
          depois: 'é comum haver erro na análise',
          autor: 'Eduardo',
          origem: 'hub',
          created_at: '2026-12-05T11:00:00Z',
        },
      ],
    });
  });

  it('lista as notas e envia nova', async () => {
    RamonConteudoAPI.criarNota.mockResolvedValue({ data: { ...nota, id: 2 } });
    const w = montar();
    await flushPromises();
    expect(w.text()).toContain('Trocar o gancho');
    await w.find('[data-testid="nota-texto"]').setValue('oi @Tamires ');
    await w.find('[data-testid="nota-enviar"]').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.criarNota).toHaveBeenCalledWith(9, 'oi @Tamires ');
    expect(w.emitted('changed')).toHaveLength(1);
    expect(RamonConteudoAPI.notas).toHaveBeenCalledTimes(2);
  });

  it('usa a API do calendário quando é slot', async () => {
    RamonCalendarioAPI.notas.mockResolvedValue({
      data: { notas: [], mencionaveis: [] },
    });
    RamonCalendarioAPI.versoes.mockResolvedValue({ data: [] });
    montar({ tipo: 'slot', id: 5 });
    await flushPromises();
    expect(RamonCalendarioAPI.notas).toHaveBeenCalledWith(5);
    expect(RamonConteudoAPI.notas).not.toHaveBeenCalled();
  });

  it('@ sugere quem é da conta e completa', async () => {
    const w = montar();
    await flushPromises();
    await w.find('[data-testid="nota-texto"]').setValue('oi @Ta');
    const sugestoes = w.findAll('[data-testid="mencao"]');
    expect(sugestoes).toHaveLength(1);
    expect(sugestoes[0].text()).toBe('Tamires');
    await sugestoes[0].trigger('click');
    expect(w.find('[data-testid="nota-texto"]').element.value).toBe(
      'oi @Tamires '
    );
  });

  it('mostra o diff da última versão', async () => {
    const w = montar();
    await flushPromises();
    expect(w.find('[data-testid="diff-saiu"]').text()).toBe(
      'o INSS sempre erra'
    );
    expect(w.find('[data-testid="diff-entrou"]').text()).toBe(
      'é comum haver erro'
    );
  });

  it('admin gera o link e copia; advogada não vê o botão', async () => {
    RamonConteudoAPI.revisaoLink.mockResolvedValue({
      data: { url: 'https://x/revisao/abc' },
    });
    const writeText = vi.fn().mockResolvedValue();
    Object.assign(navigator, { clipboard: { writeText } });
    const w = montar();
    await flushPromises();
    await w.find('[data-testid="link-gerar"]').trigger('click');
    await flushPromises();
    expect(RamonConteudoAPI.revisaoLink).toHaveBeenCalledWith(9);
    expect(writeText).toHaveBeenCalledWith('https://x/revisao/abc');
    expect(useAlert).toHaveBeenCalledWith('RAMON.PLANNER.REVISAO.LINK_COPIADO');

    const adv = montar({ podeEditar: false });
    await flushPromises();
    expect(adv.find('[data-testid="link-gerar"]').exists()).toBe(false);
    expect(adv.find('[data-testid="nota-texto"]').exists()).toBe(true);
  });

  it('sem clipboard mostra a URL para copiar à mão', async () => {
    RamonConteudoAPI.revisaoLink.mockResolvedValue({
      data: { url: 'https://x/revisao/abc' },
    });
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('x')) },
    });
    const w = montar();
    await flushPromises();
    await w.find('[data-testid="link-gerar"]').trigger('click');
    await flushPromises();
    expect(w.find('[data-testid="link-url"]').element.value).toBe(
      'https://x/revisao/abc'
    );
    expect(useAlert).toHaveBeenCalledWith('RAMON.PLANNER.REVISAO.LINK_FALHOU');
  });
});
