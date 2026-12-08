import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CartaoProcesso from '../CartaoProcesso.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}(${Object.values(p).join('|')})` : k),
  }),
}));

const PERICIA = {
  id: 50,
  numero: '5004321-18.2025.4.04.7207',
  protocolo: null,
  assunto: 'Auxílio-acidente',
  fase: 'Justiça',
  compromisso: {
    tipo: 'pericia',
    quando: '2027-01-12 09:00:00',
    formato: 'presencial',
  },
  ultimo_andamento_em: '2026-12-07 13:59:00',
  advbox_url: 'https://advbox.exemplo/processo/50',
};
const REQUERIMENTO = {
  id: 51,
  numero: null,
  protocolo: '2026/118.204',
  assunto: 'Isenção de IR',
  fase: 'Pedido no INSS',
  compromisso: null,
  ultimo_andamento_em: '2026-12-02',
  advbox_url: null,
};

const montar = (processo, variante) =>
  mount(CartaoProcesso, { props: { processo, variante } });
const pegar = (w, id) => w.get(`[data-testid="${id}"]`);
const existe = (w, id) => w.find(`[data-testid="${id}"]`).exists();

describe('CartaoProcesso', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-07T17:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('fio: "Processo <número>" em mono, sem tese e sem rodapé', () => {
    const w = montar(PERICIA, 'fio');
    expect(pegar(w, 'cartao-processo-numero').text()).toBe(
      'RAMON.CARTAO_PROCESSO.PROCESSO(5004321-18.2025.4.04.7207)'
    );
    expect(pegar(w, 'cartao-processo-numero').classes()).toContain('font-mono');
    expect(existe(w, 'cartao-processo-tese')).toBe(false);
    expect(existe(w, 'cartao-processo-rodape')).toBe(false);
  });

  it('fio: até 440 e centrado, com o aria-label de processo consultado', () => {
    const w = montar(PERICIA, 'fio');
    expect(w.classes()).toEqual(
      expect.arrayContaining(['w-full', 'max-w-[440px]', 'mx-auto'])
    );
    expect(w.classes()).not.toContain('mb-4'); // margem vertical é do RASTRO_CARTAO do P17
    expect(w.attributes('aria-label')).toBe('RAMON.CARTAO_PROCESSO.CONSULTADO');
  });

  it('painel: número sem prefixo, tese com a fase e aria-label do tipo', () => {
    const w = montar(PERICIA, 'painel');
    expect(pegar(w, 'cartao-processo-numero').text()).toBe(
      '5004321-18.2025.4.04.7207'
    );
    expect(pegar(w, 'cartao-processo-tese').text()).toBe(
      'Auxílio-acidente · RAMON.CARTAO_PROCESSO.FASE(Justiça)'
    );
    expect(w.attributes('aria-label')).toBe(
      'RAMON.CARTAO_PROCESSO.ARIA_PROCESSO'
    );
    expect(montar(REQUERIMENTO, 'painel').attributes('aria-label')).toBe(
      'RAMON.CARTAO_PROCESSO.ARIA_REQUERIMENTO'
    );
  });

  it('bloco: "Perícia médica designada" e "12/01/2027, às 9h · presencial"', () => {
    const w = montar(PERICIA, 'painel');
    expect(pegar(w, 'cartao-processo-compromisso').text()).toContain(
      'RAMON.CARTAO_PROCESSO.COMPROMISSO.PERICIA'
    );
    expect(pegar(w, 'cartao-processo-quando').text()).toBe(
      'RAMON.CARTAO_PROCESSO.QUANDO(12/01/2027|9h) · RAMON.CARTAO_PROCESSO.FORMATO.PRESENCIAL'
    );
  });

  it('requerimento sem compromisso: título de requerimento e "Nenhum compromisso marcado"', () => {
    const w = montar(REQUERIMENTO, 'painel');
    expect(pegar(w, 'cartao-processo-numero').text()).toBe(
      'RAMON.CARTAO_PROCESSO.REQUERIMENTO(2026/118.204)'
    );
    expect(pegar(w, 'cartao-processo-compromisso').text()).toBe(
      'RAMON.CARTAO_PROCESSO.SEM_COMPROMISSO'
    );
    expect(existe(w, 'cartao-processo-quando')).toBe(false);
  });

  it('rodapé: "Atualizado hoje, 13:59" hoje e "Atualizado em 02/12" em outro dia', () => {
    expect(
      pegar(montar(PERICIA, 'painel'), 'cartao-processo-rodape').text()
    ).toContain('RAMON.CARTAO_PROCESSO.ATUALIZADO_HOJE(13:59)');
    expect(
      pegar(montar(REQUERIMENTO, 'painel'), 'cartao-processo-rodape').text()
    ).toBe('RAMON.CARTAO_PROCESSO.ATUALIZADO_EM(02/12)');
  });

  it('"Ver no ADVBOX" abre em nova aba; sem advbox_url, sem link', () => {
    const a = pegar(montar(PERICIA, 'painel'), 'cartao-processo-link');
    expect(a.attributes()).toMatchObject({
      href: PERICIA.advbox_url,
      target: '_blank',
      rel: 'noopener noreferrer',
    });
    expect(existe(montar(REQUERIMENTO, 'painel'), 'cartao-processo-link')).toBe(
      false
    );
  });

  it('datas ilegíveis não quebram: sem data no bloco e sem texto no rodapé', () => {
    const ruim = {
      ...PERICIA,
      compromisso: { ...PERICIA.compromisso, quando: 'lixo' },
      ultimo_andamento_em: 'lixo',
    };
    const w = montar(ruim, 'painel');
    expect(pegar(w, 'cartao-processo-quando').text()).toBe(
      'RAMON.CARTAO_PROCESSO.FORMATO.PRESENCIAL'
    );
    expect(pegar(w, 'cartao-processo-rodape').text()).toBe(
      'RAMON.CARTAO_PROCESSO.VER_ADVBOX'
    );
  });

  it('texto dentro do bloco usa slate-11, nunca slate-10 (contraste no escuro)', () => {
    const el = pegar(montar(PERICIA, 'fio'), 'cartao-processo-quando');
    expect(el.classes()).toContain('text-n-slate-11');
    expect(el.classes()).not.toContain('text-n-slate-10');
  });

  it('rodapé: hoje sem hora (só data, caso real do ADVBOX) diz "Atualizado hoje"', () => {
    const w = montar({ ...REQUERIMENTO, ultimo_andamento_em: '2026-12-07' });
    expect(pegar(w, 'cartao-processo-rodape').text()).toBe(
      'RAMON.CARTAO_PROCESSO.ATUALIZADO_HOJE_SEM_HORA'
    );
  });

  it.each([
    ['pericia', 'COMPROMISSO.PERICIA'],
    ['audiencia', 'COMPROMISSO.AUDIENCIA'],
    ['outra_coisa', 'COMPROMISSO.OUTRO'],
  ])('tipo %s: título %s (desconhecido não vira Perícia)', (tipo, chave) => {
    const w = montar(
      { ...PERICIA, compromisso: { ...PERICIA.compromisso, tipo } },
      'painel'
    );
    expect(pegar(w, 'cartao-processo-compromisso').text()).toBe(
      `RAMON.CARTAO_PROCESSO.${chave}`
    );
  });

  it.each([
    ['presencial', 'FORMATO.PRESENCIAL'],
    ['por vídeo', 'FORMATO.POR_VIDEO'],
  ])('formato %s: "%s"', (formato, chave) => {
    const w = montar(
      { ...PERICIA, compromisso: { ...PERICIA.compromisso, formato } },
      'painel'
    );
    expect(pegar(w, 'cartao-processo-quando').text()).toContain(
      `RAMON.CARTAO_PROCESSO.${chave}`
    );
  });

  it('tese oculta com assunto e fase vazios', () => {
    const w = montar({ ...PERICIA, assunto: null, fase: null }, 'painel');
    expect(existe(w, 'cartao-processo-tese')).toBe(false);
  });

  it('ícone do link é decorativo (aria-hidden)', () => {
    const icone = pegar(montar(PERICIA, 'painel'), 'cartao-processo-link').get(
      'span'
    );
    expect(icone.attributes('aria-hidden')).toBe('true');
  });
});
