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

  it('nota vinda do link mostra o selo; nota do hub não', async () => {
    RamonConteudoAPI.notas.mockResolvedValue({
      data: {
        notas: [nota, { ...nota, id: 2, origem: 'link' }],
        mencionaveis: [],
      },
    });
    const w = montar();
    await flushPromises();
    const selos = w.findAll('[data-testid="nota-pelo-link"]');
    expect(selos).toHaveLength(1);
    expect(selos[0].text()).toBe('RAMON.PLANNER.REVISAO.PELO_LINK');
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

  it('completa a menção no meio do texto e põe o cursor logo depois do nome', async () => {
    const w = montar();
    await flushPromises();
    const campo = w.find('[data-testid="nota-texto"]');
    campo.element.value = 'oi @Ta e mais';
    campo.element.setSelectionRange(6, 6);
    await campo.trigger('input');
    await w.find('[data-testid="mencao"]').trigger('click');
    await flushPromises();
    expect(campo.element.value).toBe('oi @Tamires  e mais');
    expect(campo.element.selectionStart).toBe(12);
    expect(campo.element.selectionEnd).toBe(12);
  });

  it('trocar o id recarrega e descarta as notas da peça anterior', async () => {
    RamonConteudoAPI.notas.mockImplementation(async id => ({
      data: {
        notas: [{ ...nota, id, texto: `nota da peça ${id}` }],
        mencionaveis: [],
      },
    }));
    const w = montar();
    await flushPromises();
    expect(w.text()).toContain('nota da peça 9');
    await w.setProps({ id: 10 });
    await flushPromises();
    expect(RamonConteudoAPI.notas).toHaveBeenLastCalledWith(10);
    expect(w.text()).toContain('nota da peça 10');
    expect(w.text()).not.toContain('nota da peça 9');
  });

  it('resposta atrasada de peça antiga não sobrescreve a nova', async () => {
    let soltar;
    RamonConteudoAPI.notas.mockImplementation(id =>
      id === 9
        ? new Promise(r => {
            soltar = () =>
              r({
                data: {
                  notas: [{ ...nota, texto: 'velha' }],
                  mencionaveis: [],
                },
              });
          })
        : Promise.resolve({
            data: { notas: [{ ...nota, texto: 'nova' }], mencionaveis: [] },
          })
    );
    const w = montar();
    await w.setProps({ id: 10 });
    await flushPromises();
    soltar();
    await flushPromises();
    expect(w.text()).toContain('nova');
    expect(w.text()).not.toContain('velha');
  });

  it('versões falham: notas continuam e a seção mostra o erro', async () => {
    RamonConteudoAPI.versoes.mockRejectedValue(new Error('x'));
    const w = montar();
    await flushPromises();
    expect(w.text()).toContain('Trocar o gancho');
    expect(w.text()).toContain('RAMON.PLANNER.REVISAO.ERRO_VERSOES');
    expect(w.text()).not.toContain('RAMON.PLANNER.REVISAO.SEM_VERSOES');
  });

  it('trocar só o tipo (mesmo id) descarta a resposta atrasada do tipo antigo', async () => {
    let soltar;
    RamonCalendarioAPI.notas.mockReturnValue(
      new Promise(r => {
        soltar = () =>
          r({
            data: { notas: [{ ...nota, texto: 'do slot' }], mencionaveis: [] },
          });
      })
    );
    RamonCalendarioAPI.versoes.mockResolvedValue({ data: [] });
    const w = montar({ tipo: 'slot', id: 9 });
    await w.setProps({ tipo: 'peca' });
    await flushPromises();
    soltar();
    await flushPromises();
    expect(w.text()).toContain('Trocar o gancho');
    expect(w.text()).not.toContain('do slot');
  });
});
