import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import SlotPainel from '../../components/conteudo/SlotPainel.vue';
import RamonCalendarioAPI from 'dashboard/api/ramonCalendario';

vi.mock('dashboard/api/ramonCalendario', () => ({
  default: {
    atualizar: vi.fn(),
    aprovarRoteiro: vi.fn(),
    marcarGravado: vi.fn(),
  },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));

const slot = (extra = {}) => ({
  id: 5,
  inicio: '2026-12-02T15:00:00Z',
  formato: 'reel',
  tema: 'Tema A',
  tese: 'bpc',
  roteiro: 'Roteiro A',
  roteiro_aprovado: false,
  gravado: false,
  ...extra,
});
const montar = (props = {}) =>
  mount(SlotPainel, { props: { slot: slot(), podeEditar: true, ...props } });

describe('SlotPainel', () => {
  beforeEach(() => vi.clearAllMocks());

  it('editor salva o tema', async () => {
    RamonCalendarioAPI.atualizar.mockResolvedValue({
      data: slot({ tema: 'Novo' }),
    });
    const w = montar();
    await w.find('[data-testid="tema"]').setValue('Novo');
    await w.find('[data-testid="salvar-slot"]').trigger('click');
    await flushPromises();
    expect(RamonCalendarioAPI.atualizar).toHaveBeenCalledWith(5, {
      tema: 'Novo',
      tese: 'bpc',
      formato: 'reel',
      roteiro: 'Roteiro A',
    });
    expect(w.emitted('changed')[0][0].tema).toBe('Novo');
  });

  it('aprova o roteiro', async () => {
    RamonCalendarioAPI.aprovarRoteiro.mockResolvedValue({
      data: slot({ roteiro_aprovado: true }),
    });
    const w = montar();
    await w.find('[data-testid="aprovar-roteiro"]').trigger('click');
    await flushPromises();
    expect(RamonCalendarioAPI.aprovarRoteiro).toHaveBeenCalledWith(5);
    expect(w.emitted('changed')[0][0].roteiro_aprovado).toBe(true);
  });

  it('aprovar fica desligado com roteiro vazio ou já aprovado', async () => {
    const vazio = montar({ slot: slot({ roteiro: '' }) });
    expect(
      vazio.find('[data-testid="aprovar-roteiro"]').attributes('disabled')
    ).toBeDefined();
    const ok = montar({ slot: slot({ roteiro_aprovado: true }) });
    expect(
      ok.find('[data-testid="aprovar-roteiro"]').attributes('disabled')
    ).toBeDefined();
  });

  it('marca como gravado (alterna)', async () => {
    RamonCalendarioAPI.marcarGravado.mockResolvedValue({
      data: slot({ gravado: true }),
    });
    const w = montar();
    await w.find('[data-testid="marcar-gravado"]').trigger('click');
    await flushPromises();
    expect(RamonCalendarioAPI.marcarGravado).toHaveBeenCalledWith(5, true);
    const gravado = montar({ slot: slot({ gravado: true }) });
    await gravado.find('[data-testid="marcar-gravado"]').trigger('click');
    expect(RamonCalendarioAPI.marcarGravado).toHaveBeenLastCalledWith(5, false);
  });

  it('leitura mostra os dados em texto, sem campos nem botões', () => {
    const w = montar({ podeEditar: false });
    expect(w.text()).toContain('Tema A');
    expect(w.text()).toContain('Roteiro A');
    expect(w.find('input').exists()).toBe(false);
    expect(w.find('textarea').exists()).toBe(false);
    expect(w.find('[data-testid="salvar-slot"]').exists()).toBe(false);
    expect(w.find('[data-testid="aprovar-roteiro"]').exists()).toBe(false);
    expect(w.find('[data-testid="marcar-gravado"]').exists()).toBe(false);
  });
});
