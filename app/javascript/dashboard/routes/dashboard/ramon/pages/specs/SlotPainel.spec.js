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

const FORMATOS = ['carrossel', 'estatico', 'reel', 'trial_reel'];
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
  mount(SlotPainel, {
    props: { horario: slot(), formatos: FORMATOS, podeEditar: true, ...props },
  });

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

  it('409 ao aprovar: mostra o aviso do servidor e pede recarga', async () => {
    RamonCalendarioAPI.aprovarRoteiro.mockRejectedValue({
      response: { status: 409, data: { error: 'O roteiro mudou' } },
    });
    const w = montar();
    await w.find('[data-testid="aprovar-roteiro"]').trigger('click');
    await flushPromises();
    const { useAlert } = await import('dashboard/composables');
    expect(useAlert).toHaveBeenCalledWith('O roteiro mudou');
    expect(w.emitted('changed')).toHaveLength(1);
  });

  it('aprova o roteiro', async () => {
    RamonCalendarioAPI.aprovarRoteiro.mockResolvedValue({
      data: slot({ roteiro_aprovado: true }),
    });
    const w = montar();
    await w.find('[data-testid="aprovar-roteiro"]').trigger('click');
    await flushPromises();
    expect(RamonCalendarioAPI.aprovarRoteiro).toHaveBeenCalledWith(
      5,
      'Roteiro A'
    );
    expect(w.emitted('changed')[0][0].roteiro_aprovado).toBe(true);
  });

  it('aprovar fica desligado com roteiro vazio ou já aprovado', async () => {
    const vazio = montar({ horario: slot({ roteiro: '' }) });
    expect(
      vazio.find('[data-testid="aprovar-roteiro"]').attributes('disabled')
    ).toBeDefined();
    const ok = montar({ horario: slot({ roteiro_aprovado: true }) });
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
    const gravado = montar({ horario: slot({ gravado: true }) });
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

  it('formatos vêm da prop', () => {
    const w = montar({ formatos: ['reel', 'carrossel'] });
    const opcoes = w.findAll('[data-testid="formato"] option');
    expect(opcoes.map(o => o.attributes('value'))).toEqual([
      'reel',
      'carrossel',
    ]);
  });

  it('mostra a marca Editado só no horário editado à mão', () => {
    expect(
      montar({ horario: slot({ editado: true }) })
        .find('[data-testid="editado"]')
        .text()
    ).toBe('RAMON.CALENDARIO.EDITADO');
    expect(montar().find('[data-testid="editado"]').exists()).toBe(false);
  });

  it('formulário só reinicia ao trocar de horário', async () => {
    const w = montar();
    await w.find('[data-testid="tema"]').setValue('Digitando');
    await w.setProps({ horario: slot({ tema: 'Recarregado' }) });
    expect(w.find('[data-testid="tema"]').element.value).toBe('Digitando');
    await w.setProps({ horario: slot({ id: 6, tema: 'Outro horário' }) });
    expect(w.find('[data-testid="tema"]').element.value).toBe('Outro horário');
  });

  it('erro mostra a mensagem do servidor', async () => {
    const { useAlert } = await import('dashboard/composables');
    RamonCalendarioAPI.atualizar.mockRejectedValue({
      response: { data: { error: 'Formato inválido' } },
    });
    const w = montar();
    await w.find('[data-testid="salvar-slot"]').trigger('click');
    await flushPromises();
    expect(useAlert).toHaveBeenCalledWith('Formato inválido');
  });

  it('só Salvar é primário; aprovar e gravado são secundários', () => {
    const w = montar();
    const cor = id => w.find(`[data-testid="${id}"]`).classes().join(' ');
    expect(cor('salvar-slot')).toMatch(/bg-n-brand/);
    expect(cor('aprovar-roteiro')).not.toMatch(/bg-n-brand|teal/);
    expect(cor('marcar-gravado')).not.toMatch(/bg-n-brand|teal/);
  });
});

describe('SlotPainel Esc e data', () => {
  it('Esc emite close', () => {
    const w = montar();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(w.emitted('close')).toHaveLength(1);
    w.unmount();
  });

  it('data sem capitalize, com 1ª letra maiúscula', () => {
    const w = montar({ horario: slot({ inicio: '2027-01-11T15:00:00Z' }) });
    const p = w.find('header p');
    expect(p.classes()).not.toContain('capitalize');
    expect(p.text()).toMatch(/^Segunda-feira, 11 de janeiro de 2027/);
  });
});
