<script setup>
// Story do Planner (aprovação visual por print, claro/escuro). Sem rede: window.axios responde com dados
// FICTÍCIOS de janeiro/2027 (rotação seg–sex 12h + Trial Reel semanal), no padrão do mockup aprovado.
import { defineComponent, getCurrentInstance, h, ref } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import types from 'dashboard/store/mutation-types';
import Planner from './Planner.vue';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

const DIA = 86400000;
const iso = ms => new Date(ms).toISOString().slice(0, 10);
const ms = d => Date.parse(`${d}T12:00:00Z`);

// dia de janeiro: [formato, gancho|null, status|null, trial (gancho|null)]
const ROTACAO = {
  4: ['carrossel', 'Auxílio-acidente: quem tem direito', 'publicado'],
  5: ['reel', 'Benefício negado: recurso ou ação?', 'agendado'],
  6: [
    'estatico',
    'Sequela de acidente: o que a lei prevê',
    'agendado',
    'Trial: sequela em 30 segundos',
  ],
  7: ['carrossel', 'Revisão do benefício: quando vale a pena', 'agendado'],
  8: ['reel', 'Perdi o prazo do INSS, e agora?', 'montado'],
  11: ['reel', 'Afastado pelo INSS: posso ser demitido?', 'montando'],
  12: ['estatico', 'Carência: o que é e quanto falta', 'montando'],
  13: [
    'carrossel',
    'Pensão por morte: quem recebe',
    'rascunho',
    'Trial: pensão por morte',
  ],
  14: ['reel'],
  15: ['carrossel'],
  18: ['estatico'],
  19: ['carrossel'],
  20: ['reel'],
  21: ['carrossel'],
  22: ['reel'],
  25: ['carrossel'],
  26: ['reel'],
  27: ['carrossel'],
  28: ['estatico'],
  29: ['reel'],
};
const TRIAL_DIAS = [6, 13, 20, 27];
const EVENTOS = {
  '2027-01-01': 'Confraternização Universal',
  '2027-01-24': 'Dia do Aposentado e da Previdência Social',
};

let seq = 100;
const slot = (data, formato, gancho, status, id) => {
  const peca = gancho
    ? {
        id: id + 1000,
        formato,
        gancho,
        status,
        story:
          formato === 'trial_reel'
            ? undefined
            : { status: status === 'publicado' ? 'publicado' : 'agendado' },
      }
    : null;
  return { id, formato, inicio: `${data}T15:00:00Z`, peca };
};

const dia = data => {
  const n = Number(data.slice(8));
  const jan = data.startsWith('2027-01');
  const [formato, gancho, status, trial] = (jan && ROTACAO[n]) || [];
  const slots = [];
  if (formato) {
    slots.push(slot(data, formato, gancho, status, (seq += 1)));
    if (TRIAL_DIAS.includes(n)) {
      slots.push(slot(data, 'trial_reel', trial, 'agendado', (seq += 1)));
    }
  }
  const evento = EVENTOS[data];
  return {
    data,
    slots,
    avulsas: [],
    eventos: evento ? [{ id: n, titulo: evento }] : [],
  };
};

const periodo = (de, ate) => {
  const dias = [];
  for (let t = ms(de); t <= ms(ate); t += DIA) dias.push(dia(iso(t)));
  return {
    dias,
    formatos: ['carrossel', 'estatico', 'reel', 'trial_reel'],
    pode_editar: true,
    fila: {
      aviso: true,
      sem_plano: false,
      dias_cobertos: 3,
      ate: '2027-01-07',
      faltam: { carrossel: 2, reel: 1 },
    },
    sem_data: [
      {
        id: 1,
        formato: 'carrossel',
        gancho: 'Aposentadoria por invalidez: documentos',
      },
      {
        id: 2,
        formato: 'reel',
        gancho: 'Auxílio por incapacidade: como funciona a perícia',
      },
      {
        id: 3,
        formato: 'estatico',
        gancho: 'BPC/LOAS: critérios, sem promessa de resultado',
      },
    ],
    ideias: [
      { id: 1, texto: 'Mitos sobre o auxílio-acidente' },
      { id: 2, texto: 'Como ler o CNIS sem se perder' },
      { id: 3, texto: 'Tempo especial: o que o PPP diz' },
      {
        id: 4,
        texto: 'Reforma da Previdência: o que mudou para quem já contribui',
      },
    ],
  };
};

const responder = async (url, config = {}) => {
  if (url.includes('ramon_planner') && config.params) {
    return { data: periodo(config.params.de, config.params.ate) };
  }
  return { data: {} };
};
window.axios = {
  get: responder,
  post: responder,
  patch: responder,
  put: responder,
  delete: responder,
};

const store = useStore();
// sem router de conta: getCurrentAccountId lê a conta de rootState.route
store.registerModule('route', { state: { params: { accountId: 1 } } });
store.commit(types.SET_CURRENT_USER, {
  id: 1,
  name: 'Eduardo Schlata',
  accounts: [{ id: 1, role: 'administrator' }],
});

// O Planner lê ?dia e ?visao da URL no setup: o router de memória é posicionado ANTES de montá-lo.
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { render: () => null } }],
});
getCurrentInstance().appContext.app.use(router);

const PlannerEm = defineComponent({
  props: { visao: { type: String, required: true } },
  setup(props) {
    const pronto = ref(false);
    router
      .replace({ path: '/', query: { dia: '2027-01-05', visao: props.visao } })
      .then(() => {
        pronto.value = true;
      });
    return () => (pronto.value ? h(Planner, { hojeFixo: '2027-01-05' }) : null);
  },
});
</script>

<template>
  <Story title="Ramon/Planner" :layout="{ type: 'single', iframe: true }">
    <Variant title="Mês">
      <div class="h-screen"><PlannerEm visao="mes" /></div>
    </Variant>
    <Variant title="Semana">
      <div class="h-screen"><PlannerEm visao="semana" /></div>
    </Variant>
    <Variant title="Lista">
      <div class="h-screen"><PlannerEm visao="lista" /></div>
    </Variant>
  </Story>
</template>
