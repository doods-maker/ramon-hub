import { mount, flushPromises } from '@vue/test-utils';
import { createStore } from 'vuex';
import pt from 'dashboard/i18n/locale/pt_BR/ramon.json';
import en from 'dashboard/i18n/locale/en/ramon.json';
import LeadApto from '../LeadApto.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));

const aguardando = {
  id: 7,
  closer_id: 5,
  apto_situacao: 'aguardando',
  apto_prazo: '2026-11-23T13:00:00Z',
  apto_pode_validar: true,
  validador_id: null,
};

const build = ({ apto = vi.fn(), role = 'agent', userId = 1 } = {}) =>
  createStore({
    getters: {
      getCurrentRole: () => role,
      getCurrentUserID: () => userId,
    },
    modules: {
      leads: { namespaced: true, actions: { apto } },
      agents: {
        namespaced: true,
        getters: { getAgents: () => [{ id: 9, name: 'Dra. Crisleine' }] },
      },
    },
  });

const montar = (lead, storeOpts = {}) =>
  mount(LeadApto, {
    props: { lead },
    global: { plugins: [build(storeOpts)], mocks: { $t: k => k } },
  });

const botao = (wrapper, id) => wrapper.find(`[data-testid="${id}"]`);

describe('LeadApto', () => {
  it('advogada da tese vê validar e devolver; validar chama a ação', async () => {
    const apto = vi.fn();
    // com assinatura conferida: um clique, sem confirmação
    const wrapper = montar(
      { ...aguardando, assinatura_conferida: true },
      { apto }
    );

    expect(botao(wrapper, 'apto-devolver').exists()).toBe(true);
    await botao(wrapper, 'apto-validar').trigger('click');

    expect(apto).toHaveBeenCalledWith(expect.anything(), {
      id: 7,
      acao: 'validar',
    });
  });

  it('quem não pode validar só vê a situação', () => {
    const wrapper = montar({ ...aguardando, apto_pode_validar: false });

    expect(botao(wrapper, 'apto-validar').exists()).toBe(false);
    expect(botao(wrapper, 'apto-devolver').exists()).toBe(false);
    expect(wrapper.text()).toContain('RAMON.APTO.SITUACAO.aguardando');
  });

  it('sem assinatura conferida no ZapSign avisa, com ou sem prazo', () => {
    const aviso = lead =>
      botao(montar(lead), 'apto-sem-assinatura').exists() &&
      botao(montar(lead), 'apto-sem-assinatura').text();

    expect(aviso({ ...aguardando, assinatura_conferida: false })).toBe(
      'RAMON.APTO.SEM_ASSINATURA'
    );
    expect(aviso({ ...aguardando, assinatura_conferida: true })).toBe(false);
    // só enquanto aguarda: validado na mão (contrato em papel) não avisa mais
    expect(
      aviso({
        ...aguardando,
        apto_situacao: 'apto',
        assinatura_conferida: false,
      })
    ).toBe(false);
  });

  it('o prazo diz até quando validar, e nenhum texto promete apto sozinho', () => {
    const $t = (k, p = {}) =>
      Object.entries(p).reduce(
        (texto, [nome, valor]) => texto.replace(`{${nome}}`, valor),
        k.split('.').reduce((o, parte) => o[parte], pt)
      );
    const wrapper = mount(LeadApto, {
      props: { lead: { ...aguardando, assinatura_conferida: false } },
      global: { plugins: [build()], mocks: { $t } },
    });
    expect(botao(wrapper, 'apto-prazo').text()).toBe('validar até 23/11/2026');
    [pt, en].forEach(({ RAMON: { APTO } }) => {
      const { apto_por_prazo: antiga, ...SITUACAO } = APTO.SITUACAO;
      expect(antiga).toBeTruthy(); // o histórico continua legível
      expect(JSON.stringify({ ...APTO, SITUACAO })).not.toMatch(
        /sozinho|por prazo|auto-approved|on its own|by deadline/i
      );
    });
  });

  it('devolver exige motivo antes de enviar', async () => {
    const apto = vi.fn();
    const wrapper = montar(aguardando, { apto });

    await botao(wrapper, 'apto-devolver').trigger('click');
    expect(
      botao(wrapper, 'apto-devolver-confirmar').attributes()
    ).toHaveProperty('disabled');

    await wrapper.find('[data-testid="apto-motivo"]').setValue('Falta o laudo');
    await botao(wrapper, 'apto-devolver-confirmar').trigger('click');
    await flushPromises();

    expect(apto).toHaveBeenCalledWith(expect.anything(), {
      id: 7,
      acao: 'devolver',
      motivo: 'Falta o laudo',
    });
  });

  it('devolvido: mostra o motivo e o Closer do lead reenvia', async () => {
    const apto = vi.fn();
    const devolvido = {
      ...aguardando,
      apto_situacao: 'devolvido',
      apto_pode_validar: false,
      devolvido_motivo: 'Falta o laudo',
    };
    const wrapper = montar(devolvido, { apto, userId: 5 });

    expect(wrapper.text()).toContain('Falta o laudo');
    await botao(wrapper, 'apto-reenviar').trigger('click');

    expect(apto).toHaveBeenCalledWith(expect.anything(), {
      id: 7,
      acao: 'reenviar',
    });
  });

  it('só o admin designa o advogado do lead', async () => {
    const apto = vi.fn();
    expect(
      montar(aguardando).find('[data-testid="apto-designar"]').exists()
    ).toBe(false);

    const wrapper = montar(aguardando, { apto, role: 'administrator' });
    await wrapper.find('[data-testid="apto-designar"]').setValue('9');

    expect(apto).toHaveBeenCalledWith(expect.anything(), {
      id: 7,
      acao: 'designar',
      userId: 9,
    });
  });

  // Validar sem assinatura conferida (contrato em papel) não volta atrás: confirma antes.
  describe('sem assinatura conferida', () => {
    it('validar abre a confirmação (foco no Cancelar, do ConfirmModal) e só valida no "Validar mesmo assim"', async () => {
      const apto = vi.fn();
      const wrapper = montar(
        { ...aguardando, assinatura_conferida: false },
        { apto }
      );

      await botao(wrapper, 'apto-validar').trigger('click');
      expect(apto).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain('RAMON.APTO.CONFIRMAR_SEM_ASSINATURA');
      const confirmar = botao(wrapper, 'confirm-modal-confirm');
      expect(confirmar.text()).toBe('RAMON.APTO.VALIDAR_MESMO_ASSIM');

      await confirmar.trigger('click');
      await flushPromises();
      expect(apto).toHaveBeenCalledWith(expect.anything(), {
        id: 7,
        acao: 'validar',
      });
    });

    it('cancelar não valida', async () => {
      const apto = vi.fn();
      const wrapper = montar(
        { ...aguardando, assinatura_conferida: false },
        { apto }
      );
      await botao(wrapper, 'apto-validar').trigger('click');
      await botao(wrapper, 'confirm-modal-cancel').trigger('click');
      expect(apto).not.toHaveBeenCalled();
      expect(botao(wrapper, 'confirm-modal-confirm').exists()).toBe(false);
    });
  });
});
