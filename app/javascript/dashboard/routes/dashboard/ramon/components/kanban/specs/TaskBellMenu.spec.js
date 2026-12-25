import { withFullI18n } from 'test-i18n';
import { mount } from '@vue/test-utils';
import en from 'dashboard/i18n/locale/en/ramon.json';
import TaskBellMenu from '../TaskBellMenu.vue';

withFullI18n();

const montar = (props = {}) =>
  mount(TaskBellMenu, {
    props,
    global: {
      stubs: { teleport: true },
    },
  });

// o setup global já instala o i18n com as mensagens reais (en)
const T = k => k.split('.').reduce((o, p) => o[p], en);

describe('TaskBellMenu', () => {
  it('o sino continua abrindo e emitindo schedule como hoje', async () => {
    const w = montar();
    await w.find('[data-testid="task-bell-toggle"]').trigger('click');
    expect(w.find('[data-testid="task-bell-menu"]').exists()).toBe(true);
    await w.find('[data-testid="task-bell-tomorrow"]').trigger('click');
    const [[payload]] = w.emitted().schedule;
    expect(payload.title).toBe(T('RAMON.KANBAN.BELL.DEFAULT_TITLE'));
    expect(typeof payload.dueAt).toBe('string');
    expect(w.find('[data-testid="task-bell-menu"]').exists()).toBe(false);
    expect(w.emitted().close).toHaveLength(1);
  });

  it('abrirEm abre o menu no retângulo dado, sem o botão do sino quando semGatilho', async () => {
    window.innerHeight = 900;
    const w = montar({ semGatilho: true });
    expect(w.find('[data-testid="task-bell-toggle"]').exists()).toBe(false);
    w.vm.abrirEm({ top: 100, bottom: 132, right: 1200 });
    await w.vm.$nextTick();
    const menu = w.find('[data-testid="task-bell-menu"]');
    expect(menu.exists()).toBe(true);
    expect(menu.element.style.top).toBe('136px');
    expect(menu.element.style.left).toBe('976px');
  });

  it('aberto por fora: o foco entra no menu e o Esc devolve a quem abriu', async () => {
    const botao = document.body.appendChild(document.createElement('button'));
    botao.focus();
    const w = mount(TaskBellMenu, {
      props: { semGatilho: true },
      attachTo: document.body,
    });
    await w.vm.abrirEm({ top: 0, bottom: 0, left: 0, right: 0 });
    expect(document.activeElement.dataset.testid).toBe('task-bell-tomorrow');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.activeElement).toBe(botao);
    w.unmount();
    botao.remove();
  });

  it('dentro de uma Janela aberta (<dialog>) o menu fica dentro dela, não atrás, no body', async () => {
    const janela = document.createElement('dialog');
    janela.setAttribute('open', '');
    document.body.appendChild(janela);
    const w = mount(TaskBellMenu, {
      props: { semGatilho: true },
      attachTo: janela,
    });
    w.vm.abrirEm({ top: 100, bottom: 132, right: 600 });
    await w.vm.$nextTick();
    const menu = document.querySelector('[data-testid="task-bell-menu"]');
    expect(menu.closest('dialog')).toBe(janela);
    w.unmount();
    janela.remove();
  });

  it('fora de Janela continua indo para o body (a coluna do Funil cortaria o menu)', async () => {
    const lugar = document.createElement('div');
    document.body.appendChild(lugar);
    const w = mount(TaskBellMenu, {
      props: { semGatilho: true },
      attachTo: lugar,
    });
    w.vm.abrirEm({ top: 100, bottom: 132, right: 600 });
    await w.vm.$nextTick();
    const menu = document.querySelector('[data-testid="task-bell-menu"]');
    expect(menu.parentElement).toBe(document.body);
    w.unmount();
    lugar.remove();
  });
});
