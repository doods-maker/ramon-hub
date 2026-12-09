import { mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { onKeyStroke } from '@vueuse/core';
import ConfirmModal from '../ConfirmModal.vue';

const montar = (props = {}) =>
  mount(ConfirmModal, {
    props: { title: 'Excluir lead?', confirmLabel: 'Excluir lead', ...props },
    global: { mocks: { $t: k => k } },
    attachTo: document.body,
  });

const cancelar = w => w.find('[data-testid="confirm-modal-cancel"]').element;
const confirmar = w => w.find('[data-testid="confirm-modal-confirm"]').element;
const esc = () =>
  new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
const cancelNativo = () => new Event('cancel', { cancelable: true });

describe('ConfirmModal (janela nativa do kit)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('é um <dialog> aberto em camada própria, com o título como nome', () => {
    const w = montar();
    const dialogo = w.find('dialog');
    expect(dialogo.exists()).toBe(true);
    expect(dialogo.element.hasAttribute('open')).toBe(true);
    const id = dialogo.attributes('aria-labelledby');
    expect(document.getElementById(id).textContent).toContain('Excluir lead?');
    w.unmount();
  });

  it('botão vermelho: o foco abre em Cancelar (Enter não exclui)', () => {
    const w = montar();
    expect(document.activeElement).toBe(cancelar(w));
    w.unmount();
  });

  it('botão azul: o foco abre no confirmar', () => {
    const w = montar({ confirmColor: 'blue' });
    expect(document.activeElement).toBe(confirmar(w));
    w.unmount();
  });

  it('Esc (cancel nativo) fecha só a janela: emite cancel', () => {
    const w = montar();
    const evento = cancelNativo();
    w.find('dialog').element.dispatchEvent(evento);
    expect(w.emitted('cancel')).toHaveLength(1);
    // quem fecha é o v-if de quem usa, não o navegador
    expect(evento.defaultPrevented).toBe(true);
    w.unmount();
  });

  it('Esc com duas camadas: a ficha de baixo não recebe o Esc', async () => {
    const fichaFechou = vi.fn();
    const aberta = ref(true);
    const Ficha = defineComponent({
      setup() {
        onKeyStroke('Escape', fichaFechou);
        return () =>
          h('aside', [
            aberta.value
              ? h(ConfirmModal, {
                  title: 'Tirar do funil?',
                  confirmLabel: 'Tirar do funil',
                  onCancel: () => {
                    aberta.value = false;
                  },
                })
              : null,
          ]);
      },
    });
    const w = mount(Ficha, {
      global: { mocks: { $t: k => k } },
      attachTo: document.body,
    });
    const dialogo = w.find('dialog').element;
    document.activeElement.dispatchEvent(esc());
    dialogo.dispatchEvent(cancelNativo());
    await w.vm.$nextTick();

    expect(fichaFechou).not.toHaveBeenCalled();
    expect(w.find('dialog').exists()).toBe(false);
    expect(w.find('aside').exists()).toBe(true);

    // sem janela, o Esc volta a ser da ficha
    document.body.dispatchEvent(esc());
    expect(fichaFechou).toHaveBeenCalledTimes(1);
    w.unmount();
  });

  it('clicar fora (no fundo) não fecha', async () => {
    const w = montar();
    // o clique no ::backdrop chega com o próprio <dialog> como alvo
    const dialogo = w.find('dialog');
    await dialogo.trigger('click');
    expect(w.emitted('cancel')).toBeFalsy();
    expect(dialogo.element.hasAttribute('open')).toBe(true);
    expect(w.find('dialog').exists()).toBe(true);
    w.unmount();
  });

  it('Esc com o foco caído no body (botão ficou desabilitado) não chega à ficha', () => {
    const fichaFechou = vi.fn();
    window.addEventListener('keydown', fichaFechou);
    const w = montar();
    document.activeElement.blur();
    expect(document.activeElement).toBe(document.body);
    document.body.dispatchEvent(esc());
    expect(fichaFechou).not.toHaveBeenCalled();

    w.unmount();
    document.body.dispatchEvent(esc());
    expect(fichaFechou).toHaveBeenCalledTimes(1);
    window.removeEventListener('keydown', fichaFechou);
  });

  it('janelas empilhadas: fechar a de cima mantém o Esc preso até a última sair', () => {
    const fichaFechou = vi.fn();
    window.addEventListener('keydown', fichaFechou);
    const baixo = montar();
    const cima = montar({ title: 'Outra', confirmLabel: 'Fazer' });
    cima.unmount();
    document.body.dispatchEvent(esc());
    expect(fichaFechou).not.toHaveBeenCalled();

    baixo.unmount();
    document.body.dispatchEvent(esc());
    expect(fichaFechou).toHaveBeenCalledTimes(1);
    window.removeEventListener('keydown', fichaFechou);
  });

  it('ao fechar, o foco volta ao botão de origem', async () => {
    const origem = document.createElement('button');
    document.body.appendChild(origem);
    origem.focus();
    const w = montar();
    expect(document.activeElement).not.toBe(origem);
    w.unmount();
    expect(document.activeElement).toBe(origem);
  });

  it('se o navegador fechar mesmo assim (Esc repetido), avisa cancel uma vez', () => {
    const w = montar();
    const dialogo = w.find('dialog').element;
    dialogo.dispatchEvent(new Event('cancel', { cancelable: false }));
    dialogo.close();
    expect(w.emitted('cancel')).toHaveLength(1);
    w.unmount();
  });
});
