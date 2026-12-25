import { config } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { createPinia, setActivePinia } from 'pinia';
import FloatingVue from 'floating-vue';

// jsdom tem HTMLDialogElement sem showModal/close: o mínimo para a Janela do
// kit. O Esc nativo não existe aqui; o teste dispara o evento `cancel`.
// Specs com ambiente node não têm window: o polyfill só entra no jsdom.
const dialogo =
  typeof window !== 'undefined' && typeof HTMLDialogElement !== 'undefined'
    ? HTMLDialogElement.prototype
    : null;
if (dialogo && !dialogo.showModal) {
  dialogo.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  dialogo.close = function close() {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

// FORK(ramon): a caixa Equipe usa uma store Pinia dentro de telas e avisos do Chatwoot.
setActivePinia(createPinia());

// No messages: loading them here would pull 2537 locale files into every spec.
// Specs asserting on translated copy should use withFullI18n from vitest.i18n.
const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: {},
  missingWarn: false,
  fallbackWarn: false,
});

config.global.plugins = [i18n, FloatingVue];
config.global.stubs = {
  WootModal: { template: '<div><slot/></div>' },
  WootModalHeader: { template: '<div><slot/></div>' },
  NextButton: { template: '<button><slot/></button>' },
  // Abas do item na PaginaIntranet (7.1): dependem de rota, store e do pedido do painel dos
  // agentes. O spec da página testa a página; quem testa as abas é AbasIntranet/PaginaIntranet.
  AbasIntranet: true,
};
