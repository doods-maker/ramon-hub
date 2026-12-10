import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import AtendimentosHoje from '../AtendimentosHoje.vue';
import { useChegadasStore } from 'dashboard/stores/chegadas';
import ChegadasAPI from 'dashboard/api/ramonChegadas';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
const alertSpy = vi.fn();
vi.mock('dashboard/composables', () => ({ useAlert: m => alertSpy(m) }));
vi.mock('dashboard/api/ramonChegadas', () => ({
  default: { agenda: vi.fn(), create: vi.fn(), get: vi.fn() },
}));

const comAdvogado = {
  advbox_post_id: 5,
  cliente_nome: 'JOÃO PEREIRA',
  advbox_customer_id: 7,
  responsavel_advbox: 'TAMIRES DE FARIAS',
  destinatario_id: 30,
};
const semAdvogado = {
  advbox_post_id: 6,
  cliente_nome: 'ANA LIMA',
  advbox_customer_id: 8,
  responsavel_advbox: 'FULANO SEM HUB',
  destinatario_id: null,
};

const montar = async (agenda = [comAdvogado, semAdvogado], chegadas = []) => {
  ChegadasAPI.agenda.mockResolvedValue({ data: { payload: agenda } });
  ChegadasAPI.get.mockResolvedValue({
    data: { payload: chegadas, pode_avisar: true },
  });
  const wrapper = mount(AtendimentosHoje);
  await flushPromises();
  return wrapper;
};

const linha = (wrapper, nome) =>
  wrapper
    .findAll('[data-testid="atendimento"]')
    .find(l => l.text().includes(nome));

describe('AtendimentosHoje.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('lista os atendimentos do ADVBOX com o botão Chegou', async () => {
    const wrapper = await montar();
    expect(wrapper.findAll('[data-testid="atendimento"]')).toHaveLength(2);
    expect(
      linha(wrapper, 'JOÃO').find('[data-testid="atendimento-chegou"]').exists()
    ).toBe(true);
  });

  it('Chegou avisa direto o advogado casado, com motivo Reunião', async () => {
    ChegadasAPI.create.mockResolvedValue({
      data: {
        id: 1,
        cliente_nome: 'JOÃO PEREIRA',
        estado: 'aguardando',
        criado_por: { id: 1 },
        destinatario: { id: 30 },
      },
    });
    const wrapper = await montar();
    await linha(wrapper, 'JOÃO')
      .find('[data-testid="atendimento-chegou"]')
      .trigger('click');
    await flushPromises();

    expect(ChegadasAPI.create).toHaveBeenCalledWith({
      cliente_nome: 'JOÃO PEREIRA',
      advbox_customer_id: 7,
      advbox_post_id: 5,
      motivo: 'RAMON.CHEGADA.MOTIVO_REUNIAO',
      destinatario_id: 30,
    });
    expect(
      linha(wrapper, 'JOÃO').find('[data-testid="atendimento-estado"]').text()
    ).toBe('RAMON.CHEGADA.ESTADO_aguardando');
  });

  it('sem advogado casado, Chegou abre o painel com o nome', async () => {
    const wrapper = await montar();
    const store = useChegadasStore();
    await linha(wrapper, 'ANA')
      .find('[data-testid="atendimento-chegou"]')
      .trigger('click');
    expect(ChegadasAPI.create).not.toHaveBeenCalled();
    expect(store.painelPedido).toBe(1);
    expect(store.painelPrefill).toEqual(semAdvogado);
  });

  it('"Chegou alguém sem horário" abre o painel vazio', async () => {
    const wrapper = await montar();
    const store = useChegadasStore();
    await wrapper.find('[data-testid="chegou-sem-horario"]').trigger('click');
    expect(store.painelPedido).toBe(1);
    expect(store.painelPrefill).toBeNull();
  });

  it('quem já chegou mostra o estado no lugar do botão', async () => {
    const wrapper = await montar(
      [comAdvogado],
      [
        {
          id: 9,
          cliente_nome: 'JOÃO PEREIRA',
          estado: 'respondido',
          criado_por: { id: 1 },
          destinatario: { id: 30 },
        },
      ]
    );
    expect(wrapper.find('[data-testid="atendimento-chegou"]').exists()).toBe(
      false
    );
    expect(wrapper.find('[data-testid="atendimento-estado"]').text()).toBe(
      'RAMON.CHEGADA.ESTADO_respondido'
    );
  });

  it('falha ao avisar mostra alerta', async () => {
    ChegadasAPI.create.mockRejectedValue(new Error('422'));
    const wrapper = await montar();
    await linha(wrapper, 'JOÃO')
      .find('[data-testid="atendimento-chegou"]')
      .trigger('click');
    await flushPromises();
    expect(alertSpy).toHaveBeenCalledWith('RAMON.CHEGADA.ERRO_AVISAR');
  });

  // HJ-13 (7.5): "Chegou" é secundário (o principal da tela é outro).
  it('Chegou não é botão cheio', async () => {
    const wrapper = await montar();
    const chegou = linha(wrapper, 'JOÃO').find(
      '[data-testid="atendimento-chegou"]'
    );
    expect(chegou.classes()).not.toContain('text-white');
    expect(chegou.classes()).toContain('bg-n-brand/10'); // faded: a ação da linha
  });

  // HJ-15 (7.2): enquanto carrega, esqueleto (nunca "sem atendimentos"); ADVBOX fora = aviso com
  // "Tentar de novo", e o vazio só aparece depois da resposta.
  it('carregando mostra o esqueleto, não o vazio', async () => {
    ChegadasAPI.agenda.mockReturnValue(new Promise(() => {}));
    ChegadasAPI.get.mockResolvedValue({ data: { payload: [] } });
    const wrapper = mount(AtendimentosHoje);
    await flushPromises();
    expect(
      wrapper.find('[data-testid="atendimentos-carregando"]').exists()
    ).toBe(true);
    expect(wrapper.text()).not.toContain('RAMON.CHEGADA.SEM_ATENDIMENTOS');
  });

  it('ADVBOX fora: aviso com Tentar de novo, sem o vazio junto', async () => {
    ChegadasAPI.agenda.mockRejectedValueOnce(new Error('fora'));
    const wrapper = await montar([]);
    expect(wrapper.find('[data-testid="aviso-falha"]').text()).toContain(
      'RAMON.CHEGADA.ADVBOX_FORA'
    );
    expect(wrapper.text()).not.toContain('RAMON.CHEGADA.SEM_ATENDIMENTOS');
    ChegadasAPI.agenda.mockResolvedValue({ data: { payload: [comAdvogado] } });
    await wrapper.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    await flushPromises();
    expect(wrapper.findAll('[data-testid="atendimento"]')).toHaveLength(1);
  });

  // 7.2: vazio completo (título + porquê + ação).
  it('sem atendimento hoje: o porquê e "Chegou alguém sem horário"', async () => {
    const wrapper = await montar([]);
    const vazio = wrapper.find('[data-testid="atendimentos-vazio"]');
    expect(vazio.text()).toContain('RAMON.CHEGADA.SEM_ATENDIMENTOS_TEXTO');
    await vazio.find('button').trigger('click');
    expect(useChegadasStore().painelPedido).toBe(1);
  });
});
