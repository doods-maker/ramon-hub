import path from 'path';
import vue from '@vitejs/plugin-vue';
import yaml from '@rollup/plugin-yaml';
import { defineConfig } from 'vite';
const R = path.resolve(__dirname, '../..');
const j = p => path.resolve(R, 'app/javascript', p);
export default defineConfig({
  root: __dirname,
  plugins: [vue(), yaml()],
  css: { postcss: R, preprocessorOptions: { scss: { api: 'modern-compiler' } } },
  server: { port: 6180, fs: { strict: false } },
  resolve: { alias: {
    vue: 'vue/dist/vue.esm-bundler.js',
    components: j('dashboard/components'), next: j('dashboard/components-next'),
    v3: j('v3'), dashboard: j('dashboard'), helpers: j('shared/helpers'),
    shared: j('shared'), survey: j('survey'), widget: j('widget'), assets: j('dashboard/assets'),
    '@harness': __dirname,
  } },
});
