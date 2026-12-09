import { mount, flushPromises } from '@vue/test-utils';
import ReuniaoRecorder from '../../components/reunioes/ReuniaoRecorder.vue';
import ReunioesAPI from 'dashboard/api/reunioes';
import { onBeforeRouteLeave } from 'vue-router';

vi.mock('dashboard/api/reunioes', () => ({
  default: { criar: vi.fn() },
}));
vi.mock('dashboard/composables', () => ({ useAlert: vi.fn() }));
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: key => key }) }));
vi.mock('vue-router', () => ({ onBeforeRouteLeave: vi.fn() }));

/* eslint-disable class-methods-use-this */
class FakeMediaRecorder {
  constructor() {
    FakeMediaRecorder.instance = this;
    this.ondataavailable = null;
    this.onstop = null;
  }

  start() {}

  pause() {}

  resume() {}

  stop() {
    this.ondataavailable?.({ data: new Blob(['x'], { type: 'audio/webm' }) });
    this.onstop?.();
  }
}
/* eslint-enable class-methods-use-this */
FakeMediaRecorder.isTypeSupported = () => true;

describe('ReuniaoRecorder', () => {
  beforeEach(() => {
    onBeforeRouteLeave.mockClear();
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [] }),
      },
    });
    ReunioesAPI.criar.mockResolvedValue({
      data: { id: 7, status: 'transcrevendo' },
    });
  });

  it('sair da tela gravando pergunta na janela do kit (sem window.confirm)', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    const wrapper = mount(ReuniaoRecorder);
    const guard = onBeforeRouteLeave.mock.calls[0][0];

    expect(guard()).toBe(true); // estado 'parado' — nada pra perder

    await wrapper.find('[data-testid="recorder-start"]').trigger('click');
    const ficar = guard();
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[data-testid="recorder-sair"]').exists()).toBe(true);
    await wrapper.find('[data-testid="confirm-modal-cancel"]').trigger('click');
    await expect(ficar).resolves.toBe(false);
    expect(wrapper.find('[data-testid="recorder-sair"]').exists()).toBe(false);

    const sair = guard();
    await wrapper.vm.$nextTick();
    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    await expect(sair).resolves.toBe(true);
    expect(confirmSpy).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it('segunda navegação com a janela aberta: a primeira fica (resolve false)', async () => {
    const wrapper = mount(ReuniaoRecorder);
    const guard = onBeforeRouteLeave.mock.calls[0][0];
    await wrapper.find('[data-testid="recorder-start"]').trigger('click');
    const primeira = guard();
    const segunda = guard();
    await expect(primeira).resolves.toBe(false);
    await wrapper.vm.$nextTick();
    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    await expect(segunda).resolves.toBe(true);
  });

  it('"Descartar" pergunta antes; "Manter gravação" segue gravando', async () => {
    const wrapper = mount(ReuniaoRecorder);
    await wrapper.find('[data-testid="recorder-start"]').trigger('click');
    await wrapper.find('[data-testid="recorder-discard"]').trigger('click');

    const janela = wrapper.find('[data-testid="recorder-descartar"]');
    expect(janela.text()).toContain('RAMON.REUNIOES.DISCARD_CONFIRM');
    await wrapper.find('[data-testid="confirm-modal-cancel"]').trigger('click');
    expect(wrapper.find('[data-testid="recorder-timer"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="recorder-stop"]').exists()).toBe(true);

    await wrapper.find('[data-testid="recorder-discard"]').trigger('click');
    await wrapper
      .find('[data-testid="confirm-modal-confirm"]')
      .trigger('click');
    expect(wrapper.find('[data-testid="recorder-start"]').exists()).toBe(true);
  });

  it('envio falhou: descartar avisa que o áudio só existe neste navegador', async () => {
    ReunioesAPI.criar.mockRejectedValueOnce(new Error('network'));
    const wrapper = mount(ReuniaoRecorder);
    await wrapper.find('[data-testid="recorder-start"]').trigger('click');
    await wrapper.find('[data-testid="recorder-stop"]').trigger('click');
    await flushPromises();

    await wrapper.find('[data-testid="recorder-discard"]').trigger('click');
    const janela = wrapper.find('[data-testid="recorder-descartar"]');
    expect(janela.text()).toContain('RAMON.REUNIOES.DISCARD_FAILED');
    expect(wrapper.find('[data-testid="recorder-retry"]').exists()).toBe(true);
  });

  it('records, uploads and emits created', async () => {
    const wrapper = mount(ReuniaoRecorder);
    await wrapper.find('[data-testid="recorder-start"]').trigger('click');
    await wrapper.vm.$nextTick();
    await wrapper.find('[data-testid="recorder-stop"]').trigger('click');
    await new Promise(resolve => {
      setTimeout(resolve);
    });
    expect(ReunioesAPI.criar).toHaveBeenCalled();
    const formData = ReunioesAPI.criar.mock.calls[0][0];
    expect(formData.get('audio')).toBeTruthy();
    expect(wrapper.emitted('created')[0][0]).toEqual({
      id: 7,
      status: 'transcrevendo',
    });
  });

  it('retries the upload after a failure and emits created on success', async () => {
    ReunioesAPI.criar
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({ data: { id: 9, status: 'transcrevendo' } });

    const wrapper = mount(ReuniaoRecorder);
    await wrapper.find('[data-testid="recorder-start"]').trigger('click');
    await wrapper.vm.$nextTick();
    await wrapper.find('[data-testid="recorder-stop"]').trigger('click');
    await flushPromises();

    expect(ReunioesAPI.criar).toHaveBeenCalledTimes(1);
    const retryButton = wrapper.find('[data-testid="recorder-retry"]');
    expect(retryButton.exists()).toBe(true);

    await retryButton.trigger('click');
    await flushPromises();

    expect(ReunioesAPI.criar).toHaveBeenCalledTimes(2);
    expect(wrapper.emitted('created')[0][0]).toEqual({
      id: 9,
      status: 'transcrevendo',
    });
  });
});
