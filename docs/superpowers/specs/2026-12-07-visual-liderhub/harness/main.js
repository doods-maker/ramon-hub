import 'dashboard/routes/index';
import '../../app/javascript/design-system/histoire.scss';
import { createApp, h, defineComponent, ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { createRouter, createMemoryHistory } from 'vue-router';
import dashboardI18n from 'dashboard/i18n';
import widgetI18n from 'widget/i18n';
import store from 'dashboard/store';
import FloatingVue from 'floating-vue';
import VueDOMPurifyHTML from 'vue-dompurify-html';
import { domPurifyConfig } from 'shared/helpers/HTMLSanitizer.js';
import { directive as onClickaway } from 'vue3-click-away';
import { vResizeObserver } from '@vueuse/components';

const q = new URLSearchParams(location.search);
document.documentElement.dir = 'ltr'; // o app real marca o dir; sem ele as variantes ltr:/rtl: não valem
if (q.get('tema') === 'dark') document.documentElement.classList.add('dark');
const merge = (...s) => s.reduce((a, x) => { Object.keys(x).forEach(k => { a[k] = a[k] && typeof a[k] === 'object' && typeof x[k] === 'object' ? merge(a[k], x[k]) : x[k]; }); return a; }, {});
const i18n = createI18n({ legacy: false, locale: 'pt_BR', messages: merge(structuredClone(dashboardI18n), structuredClone(widgetI18n)) });
const stories = import.meta.glob('../../app/javascript/**/*.story.vue');
const key = Object.keys(stories).find(k => k.includes(`/${q.get('s')}.story.vue`));
const Story = (_, { slots }) => slots.default?.();
// init-state das stories (Funil.story.vue etc.) semeia a store: roda uma vez, antes do 1º render da Variant pedida.
let semeada = false;
const Variant = (p, { slots }) => {
  if (p.title !== q.get('v')) return null;
  if (!semeada) { semeada = true; (p.initState || p['init-state'])?.(); }
  return h('div', slots.default?.());
};
const Link = defineComponent({ props: ['to', 'custom'], setup: (p, { slots }) => () =>
    p.custom ? slots.default?.({ navigate() {}, href: '#', isActive: false }) : h('a', { href: '#' }, slots.default?.()) });
stories[key]().then(m => {
  const app = createApp(m.default);
  app.component('Story', Story).component('Variant', Variant).component('RouterLink', Link);
  app.use(store).use(i18n).use(FloatingVue).use(VueDOMPurifyHTML, domPurifyConfig);
  app.directive('resize', vResizeObserver).directive('on-clickaway', onClickaway);
  app.mount('#app');
});
