import { flushPromises, mount } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ReuniaoDetalhe from '../../components/reunioes/ReuniaoDetalhe.vue';
import ReunioesAPI from 'dashboard/api/reunioes';
import { useAlert } from 'dashboard/composables';

vi.mock('dashboard/api/reunioes', () => ({
  default: {
    show: vi.fn(),
    reprocessar: vi.fn(),
    delete: vi.fn(),
    vincularLead: vi.fn(),
  },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
const usuario = vi.hoisted(() => ({ id: 7, role: 'agent' }));
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: () => ({
    get value() {
      return { id: usuario.id };
    },
  }),
  useStoreGetters: () => ({
    getCurrentRole: {
      get value() {
        return usuario.role;
      },
    },
  }),
}));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));
vi.mock('shared/composables/useMessageFormatter', () => ({
  useMessageFormatter: () => ({ formatMessage: texto => `<p>${texto}</p>` }),
}));

const detalhe = extra => ({
  id: 1,
  titulo: 'Semanal',
  status: 'pronta',
  ata: '## Resumo',
  transcricao: 'fala',
  audio_url: null,
  erro: null,
  user_id: 7,
  user_name: 'Ramon',
  ...extra,
});

describe('ReuniaoDetalhe', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usuario.role = 'agent';
  });

  it('renders the ata when pronta', async () => {
    ReunioesAPI.show.mockResolvedValue({ data: detalhe() });
    const wrapper = mount(ReuniaoDetalhe, { props: { reuniaoId: 1 } });
    await flushPromises();
    expect(wrapper.find('[data-testid="reuniao-ata"]').html()).toContain(
      'Resumo'
    );
    expect(wrapper.find('[data-testid="reuniao-reprocess"]').exists()).toBe(
      false
    );
  });

  it('7.1: entrega a reunião carregada para o título da página (sem h1 próprio)', async () => {
    ReunioesAPI.show.mockResolvedValue({ data: detalhe() });
    const wrapper = mount(ReuniaoDetalhe, { props: { reuniaoId: 1 } });
    await flushPromises();
    expect(wrapper.emitted('carregou')[0][0]).toEqual(
      expect.objectContaining({ id: detalhe().id, titulo: detalhe().titulo })
    );
    expect(wrapper.find('h1').exists()).toBe(false);
  });

  it('7.1: carga que falha mostra o aviso do kit e avisa a página (título de reserva)', async () => {
    ReunioesAPI.show.mockRejectedValue(new Error('rede'));
    const wrapper = mount(ReuniaoDetalhe, { props: { reuniaoId: 1 } });
    await flushPromises();
    expect(wrapper.find('[data-testid="aviso-falha-tentar"]').exists()).toBe(
      true
    );
    expect(wrapper.emitted('falhou')).toBeTruthy();
  });

  it('shows processing hint while transcrevendo', async () => {
    ReunioesAPI.show.mockResolvedValue({
      data: detalhe({ status: 'transcrevendo', ata: null }),
    });
    const wrapper = mount(ReuniaoDetalhe, { props: { reuniaoId: 1 } });
    await flushPromises();
    expect(wrapper.find('[data-testid="reuniao-processing"]').exists()).toBe(
      true
    );
  });

  it('offers reprocessar on erro', async () => {
    ReunioesAPI.show.mockResolvedValue({
      data: detalhe({ status: 'erro', erro: 'boom', ata: null }),
    });
    ReunioesAPI.reprocessar.mockResolvedValue({
      data: detalhe({ status: 'transcrevendo', ata: null }),
    });
    const wrapper = mount(ReuniaoDetalhe, { props: { reuniaoId: 1 } });
    await flushPromises();
    await wrapper.find('[data-testid="reuniao-reprocess"]').trigger('click');
    expect(ReunioesAPI.reprocessar).toHaveBeenCalledWith(1);
  });

  it('deletes via ConfirmModal after confirming', async () => {
    ReunioesAPI.show.mockResolvedValue({ data: detalhe() });
    ReunioesAPI.delete.mockResolvedValue({});
    const wrapper = mount(ReuniaoDetalhe, { props: { reuniaoId: 1 } });
    await flushPromises();

    expect(wrapper.find('[data-testid="confirm-modal-confirm"]').exists()).toBe(
      false
    );
    await wrapper.find('[data-testid="reuniao-delete"]').trigger('click');
    expect(wrapper.find('[data-testid="confirm-modal-confirm"]').exists()).toBe(
      true
    );

    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    await flushPromises();

    expect(ReunioesAPI.delete).toHaveBeenCalledWith(1);
    expect(wrapper.emitted('deleted')).toBeTruthy();
  });

  it('exclusão que falha avisa e a reunião continua na tela', async () => {
    ReunioesAPI.show.mockResolvedValue({ data: detalhe() });
    ReunioesAPI.delete.mockRejectedValue(new Error('500'));
    const wrapper = mount(ReuniaoDetalhe, { props: { reuniaoId: 1 } });
    await flushPromises();

    await wrapper.find('[data-testid="reuniao-delete"]').trigger('click');
    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    await flushPromises();

    expect(useAlert).toHaveBeenCalledWith('RAMON.REUNIOES.DELETE_ERROR');
    expect(wrapper.emitted('deleted')).toBeFalsy();
  });

  it('apagar só aparece pro autor ou pro admin', async () => {
    ReunioesAPI.show.mockResolvedValue({ data: detalhe({ user_id: 99 }) });
    const deOutro = mount(ReuniaoDetalhe, { props: { reuniaoId: 1 } });
    await flushPromises();
    expect(deOutro.find('[data-testid="reuniao-delete"]').exists()).toBe(false);

    usuario.role = 'administrator';
    const doAdmin = mount(ReuniaoDetalhe, { props: { reuniaoId: 1 } });
    await flushPromises();
    expect(doAdmin.find('[data-testid="reuniao-delete"]').exists()).toBe(true);
  });

  describe('lead da reunião', () => {
    const montar = () =>
      mount(ReuniaoDetalhe, {
        props: { reuniaoId: 1 },
        global: {
          mocks: { $t: k => k },
          stubs: {
            RouterLink: { template: '<a><slot /></a>' },
            ReuniaoVincularLead: true,
            teleport: true,
          },
        },
      });

    it('mostra o lead vinculado', async () => {
      ReunioesAPI.show.mockResolvedValue({
        data: detalhe({ lead_id: 8, lead_name: 'Maria Souza' }),
      });
      const wrapper = montar();
      await flushPromises();
      expect(
        wrapper.find('[data-testid="reuniao-lead-link"]').text()
      ).toContain('Maria Souza');
    });

    it('Vincular a um lead grava o caso escolhido', async () => {
      ReunioesAPI.show.mockResolvedValue({ data: detalhe() });
      ReunioesAPI.vincularLead.mockResolvedValue({
        data: detalhe({ lead_id: 9, lead_name: 'Rosângela' }),
      });
      const wrapper = montar();
      await flushPromises();
      expect(wrapper.find('[data-testid="reuniao-lead-link"]').exists()).toBe(
        false
      );
      await wrapper.find('[data-testid="reuniao-vincular"]').trigger('click');
      wrapper
        .findComponent({ name: 'ReuniaoVincularLead' })
        .vm.$emit('escolhido', { id: 9 });
      await flushPromises();
      expect(ReunioesAPI.vincularLead).toHaveBeenCalledWith(1, 9);
      expect(
        wrapper.find('[data-testid="reuniao-lead-link"]').text()
      ).toContain('Rosângela');
    });
  });
});
