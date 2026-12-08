import { defineComponent, h, ref } from 'vue';
import { mount } from '@vue/test-utils';
import MessageError from '../MessageError.vue';
import { provideMessageContext } from '../provider';
import { ORIENTATION } from '../constants';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const AGORA = Date.UTC(2026, 11, 7, 17, 0, 0) / 1000;

const montar = (contexto, error) => {
  const Provedor = defineComponent({
    setup() {
      provideMessageContext({
        status: ref(contexto.status),
        createdAt: ref(contexto.createdAt),
        content: ref(contexto.content ?? null),
        attachments: ref(contexto.attachments ?? []),
        orientation: ref(ORIENTATION.RIGHT),
      });
      return () => h(MessageError, { error });
    },
  });
  return mount(Provedor, {
    global: {
      directives: {
        tooltip: (el, { value }) =>
          el.setAttribute('data-titulo', value?.content ?? value ?? ''),
      },
    },
  });
};

describe('MessageError', () => {
  beforeEach(() => vi.useFakeTimers({ now: AGORA * 1000 }));
  afterEach(() => vi.useRealTimers());

  it('"Não enviada · Tentar de novo" como alerta', () => {
    const w = montar({
      status: 'failed',
      createdAt: AGORA - 60,
      content: 'Pode mandar sim',
    });
    expect(w.attributes('role')).toBe('alert');
    expect(w.text()).toContain('RAMON.FIO.NAO_ENVIADA');
    expect(w.text()).toContain('·');
    expect(w.find('button').text()).toBe('RAMON.FIO.TENTAR_DE_NOVO');
    expect(w.find('.i-lucide-circle-alert').exists()).toBe(true);
  });
  it('fonte sans, cor de perigo do kit; botão em azul de ação', () => {
    const w = montar({ status: 'failed', createdAt: AGORA - 60, content: 'x' });
    expect(w.classes()).toEqual(
      expect.arrayContaining([
        'font-sans',
        'text-xs',
        'mt-1',
        'text-[rgb(var(--ramon-perigo-texto))]',
      ])
    );
    expect(w.find('button').classes()).toEqual(
      expect.arrayContaining(['text-n-blue-11', 'font-medium'])
    );
  });
  it('clicar em Tentar de novo emite retry', async () => {
    const w = montar({ status: 'failed', createdAt: AGORA - 60, content: 'x' });
    await w.find('button').trigger('click');
    expect(w.findComponent(MessageError).emitted('retry')).toHaveLength(1);
  });
  it('mais de 24 h: sem Tentar de novo e sem o ponto', () => {
    const w = montar({
      status: 'failed',
      createdAt: AGORA - 2 * 86400,
      content: 'x',
    });
    expect(w.find('button').exists()).toBe(false);
    expect(w.text()).not.toContain('·');
  });
  it('sem conteúdo nem anexo: sem Tentar de novo', () => {
    expect(
      montar({
        status: 'failed',
        createdAt: AGORA - 60,
        content: null,
        attachments: [],
      })
        .find('button')
        .exists()
    ).toBe(false);
  });
  it('o motivo do erro vai no tooltip do ícone', () => {
    const w = montar(
      { status: 'failed', createdAt: AGORA - 60, content: 'x' },
      'Janela de 24 h fechada'
    );
    expect(w.find('[data-titulo]').attributes('data-titulo')).toBe(
      'Janela de 24 h fechada'
    );
  });
  it('sem motivo (prop error omitida): tooltip vazio, sem quebrar', () => {
    const w = montar({ status: 'failed', createdAt: AGORA - 60, content: 'x' });
    expect(w.find('[data-titulo]').attributes('data-titulo')).toBe('');
  });
});
