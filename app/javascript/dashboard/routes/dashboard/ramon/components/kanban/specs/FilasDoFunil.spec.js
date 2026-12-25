import { mount, flushPromises } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import i18nMessages from 'dashboard/i18n';
import FilasDoFunil from '../FilasDoFunil.vue';
import RamonPrescriptionRadarAPI from 'dashboard/api/ramonPrescriptionRadar';

const { push, alerta, papel } = vi.hoisted(() => ({
  push: vi.fn(),
  alerta: vi.fn(),
  papel: { admin: true },
}));
vi.mock('vue-router', async importOriginal => ({
  ...(await importOriginal()),
  useRouter: () => ({ push }),
}));
vi.mock('dashboard/composables', () => ({ useAlert: alerta }));
vi.mock('dashboard/composables/useAdmin', async () => {
  const { computed } = await import('vue');
  return { useAdmin: () => ({ isAdmin: computed(() => papel.admin) }) };
});
vi.mock('dashboard/api/ramonPrescriptionRadar', () => ({
  default: { resgate: vi.fn() },
}));

const resumo = {
  prescrevendo: {
    total: 3,
    mensal_prescrevendo: 3000,
    mensal_em_risco: 500,
    contatos_resgate: 2,
  },
  falta_documento: { total: 4 },
  para_validar: { total: 1, visivel: true },
};

const montar = (props = {}) =>
  mount(FilasDoFunil, {
    props: { resumo, ativa: '', ...props },
    global: {
      plugins: [
        createI18n({ legacy: false, locale: 'pt_BR', messages: i18nMessages }),
      ],
    },
  });
const fila = (w, nome) => w.find(`[data-testid="fila-${nome}"]`);
const cta = w => w.find('[data-testid="fila-resgate"]');

describe('FilasDoFunil.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    papel.admin = true;
  });

  it('um botão por fila, com o contador', () => {
    const w = montar();
    const textos = ['prescrevendo', 'falta_documento', 'para_validar'].map(n =>
      fila(w, n)
        .findAll('span:not([aria-hidden])')
        .map(s => s.text())
        .join(' ')
    );
    expect(textos).toEqual([
      'Prescrevendo 3',
      'Falta documento 4',
      'Para eu validar 1',
    ]);
  });

  it('quem não valida não vê só o terceiro', () => {
    const w = montar({
      resumo: { ...resumo, para_validar: { total: 0, visivel: false } },
    });
    expect(fila(w, 'para_validar').exists()).toBe(false);
    expect(fila(w, 'prescrevendo').exists()).toBe(true);
    expect(fila(w, 'falta_documento').exists()).toBe(true);
  });

  it('contador zero apaga o botão, salvo na fila aberta', () => {
    const vazia = { ...resumo, falta_documento: { total: 0 } };
    expect(
      fila(montar({ resumo: vazia }), 'falta_documento').attributes()
    ).toHaveProperty('disabled');
    expect(
      fila(
        montar({ resumo: vazia, ativa: 'falta_documento' }),
        'falta_documento'
      ).attributes()
    ).not.toHaveProperty('disabled');
  });

  it('clicar escolhe; clicar na aberta sai dela', async () => {
    const w = montar({ ativa: 'prescrevendo' });
    expect(fila(w, 'prescrevendo').attributes('aria-pressed')).toBe('true');
    await fila(w, 'falta_documento').trigger('click');
    await fila(w, 'prescrevendo').trigger('click');
    expect(w.emitted('escolher')).toEqual([['falta_documento'], ['']]);
  });

  it('só com Prescrevendo aberta aparecem os dois valores por mês', () => {
    const valores = w => w.find('[data-testid="fila-valores"]');
    expect(valores(montar()).exists()).toBe(false);
    expect(valores(montar({ ativa: 'falta_documento' })).exists()).toBe(false);
    const texto = valores(montar({ ativa: 'prescrevendo' }))
      .text()
      .replace(/\s+/g, ' ');
    expect(texto).toMatch(/3 mil\s?\/mês já perdendo parcela/);
    expect(texto).toMatch(/500\s?\/mês entram em risco/);
  });

  it('campanha de resgate: só administrador, só na fila Prescrevendo', () => {
    expect(cta(montar()).exists()).toBe(false);
    expect(cta(montar({ ativa: 'prescrevendo' })).text()).toBe(
      'Preparar campanha de resgate (2)'
    );
    papel.admin = false;
    expect(cta(montar({ ativa: 'prescrevendo' })).exists()).toBe(false);
  });

  it('confirma antes de etiquetar; depois avisa e abre as campanhas', async () => {
    RamonPrescriptionRadarAPI.resgate.mockResolvedValue({ data: { count: 2 } });
    const w = montar({ ativa: 'prescrevendo' });
    await cta(w).trigger('click');
    expect(RamonPrescriptionRadarAPI.resgate).not.toHaveBeenCalled();
    expect(w.text()).toContain('Nada é enviado');
    await w.find('[data-testid="confirm-modal-confirm"]').trigger('click');
    await flushPromises();
    expect(RamonPrescriptionRadarAPI.resgate).toHaveBeenCalledTimes(1);
    expect(alerta).toHaveBeenCalledWith(expect.stringContaining('2 contatos'));
    expect(w.emitted('resgatado')).toHaveLength(1);
    expect(push).toHaveBeenCalledWith({ name: 'campaigns_whatsapp_index' });
  });

  it('falha ao etiquetar: avisa, mantém a janela e não sai da tela', async () => {
    RamonPrescriptionRadarAPI.resgate.mockRejectedValue(new Error('x'));
    const w = montar({ ativa: 'prescrevendo' });
    await cta(w).trigger('click');
    await w.find('[data-testid="confirm-modal-confirm"]').trigger('click');
    await flushPromises();
    expect(alerta).toHaveBeenCalledWith(
      'Não deu para etiquetar os contatos. Tente de novo.'
    );
    expect(w.find('[data-testid="confirm-modal-confirm"]').exists()).toBe(true);
    expect(w.emitted('resgatado')).toBeUndefined();
    expect(push).not.toHaveBeenCalled();
  });
});
