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
// dezembro/2026: já publicadas (alimentam o Grid, que olha 45 dias para trás)
const ROTACAO_DEZ = {
  14: ['carrossel', 'Aposentadoria especial: o que o PPP mostra', 'publicado'],
  16: [
    'reel',
    'Auxílio por incapacidade: quando a perícia é remarcada',
    'publicado',
  ],
  18: [
    'estatico',
    'Pensão por morte: documentos que costumam ser pedidos',
    'publicado',
  ],
  21: ['carrossel', 'Revisão do benefício: o que conferir antes', 'publicado'],
  23: ['reel', 'BPC/LOAS: quem pode pedir', 'publicado'],
  28: ['estatico', 'Carência: como contar o tempo', 'publicado'],
  30: ['carrossel', 'Tempo de contribuição: como conferir o CNIS', 'publicado'],
};
const TRIAL_DIAS = [6, 13, 20, 27];
const EVENTOS = {
  '2027-01-01': 'Confraternização Universal',
  '2027-01-24': 'Dia do Aposentado e da Previdência Social',
};

// Capa fictícia (SVG embutido): a story não faz rede.
const CAPA = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="#1e3a5f"/><text x="200" y="260" fill="#fff" font-size="28" text-anchor="middle" font-family="sans-serif">Ramon Antonio</text></svg>'
)}`;

let seq = 100;
const slot = (data, formato, gancho, status, id) => {
  const peca = gancho
    ? {
        id: id + 1000,
        formato,
        gancho,
        status,
        agendado_para: `${data}T15:00:00Z`,
        capa: status === 'publicado' ? CAPA : undefined,
        permalink:
          status === 'publicado'
            ? `https://www.instagram.com/p/demo${id}/`
            : undefined,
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
  const tabela =
    (data.startsWith('2027-01') && ROTACAO) ||
    (data.startsWith('2026-12') && ROTACAO_DEZ) ||
    {};
  const [formato, gancho, status, trial] = tabela[n] || [];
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

const PLANEJA = '2027-01-05T15:00:00Z';
const peca = (id, tipo, gancho, tese, status, extra = {}) => ({
  id,
  tipo,
  gancho,
  tese,
  status,
  capa: null,
  trial: false,
  agendado_para: null,
  ...extra,
});
const PECAS = [
  peca(
    2101,
    'carrossel',
    'Auxílio-acidente: quem tem direito',
    'Auxílio-acidente',
    'rascunho'
  ),
  peca(
    2102,
    'reel',
    'Isenção de IR por doença grave: o que pedir',
    'Isenção de IR',
    'rascunho',
    { notas: 1 }
  ),
  peca(
    2103,
    'estatico',
    'Horas extras: como conferir o holerite',
    'Trabalhista',
    'aprovado'
  ),
  peca(
    2104,
    'carrossel',
    'Pensão por morte: quem recebe',
    'Previdenciário',
    'montando'
  ),
  peca(
    2001,
    'reel',
    'Benefício negado: recurso ou ação?',
    'Previdenciário',
    'montado',
    { notas: 2, notas_novas: 1 }
  ),
  peca(
    2002,
    'carrossel',
    'Sequela de acidente: o que a lei prevê',
    'Auxílio-acidente',
    'montado',
    { notas: 1 }
  ),
  peca(
    2003,
    'estatico',
    'Carência: o que é e quanto falta',
    'Previdenciário',
    'montado'
  ),
  peca(
    2201,
    'reel',
    'Afastado pelo INSS: posso ser demitido?',
    'Trabalhista',
    'agendado',
    { agendado_para: PLANEJA }
  ),
  peca(
    2202,
    'carrossel',
    'Revisão do benefício: quando vale a pena',
    'Previdenciário',
    'agendado',
    { agendado_para: '2027-01-07T15:00:00Z', notas: 1 }
  ),
  peca(
    2301,
    'carrossel',
    'Aposentadoria especial: o que o PPP mostra',
    'Previdenciário',
    'publicado',
    { capa: CAPA, permalink: 'https://www.instagram.com/p/demo1/' }
  ),
  peca(
    2302,
    'reel',
    'BPC/LOAS: quem pode pedir',
    'Previdenciário',
    'publicado',
    { capa: CAPA, permalink: 'https://www.instagram.com/p/demo2/' }
  ),
];
const LEGENDA_V1 =
  'Recebeu a negativa do INSS? Entenda as duas vias possíveis: recurso administrativo ou ação judicial. Cada caso depende dos documentos e do motivo do indeferimento.';
const LEGENDA_V2 =
  'Recebeu a negativa do INSS? Entenda as duas vias possíveis: recurso administrativo ou ação judicial. Cada caso depende dos documentos, do motivo do indeferimento e do prazo para recorrer. Fale com a nossa equipe.';
const NOTAS = [
  {
    id: 1,
    autor: 'Tamires Silva',
    origem: 'hub',
    texto: '@Eduardo conferir o prazo citado no segundo card antes de agendar.',
    created_at: '2027-01-04T13:10:00Z',
  },
  {
    id: 2,
    autor: 'Dr. Ramon Antonio (pelo link)',
    origem: 'link',
    texto:
      'Ficou claro. Só trocaria "negativa" por "indeferimento" na legenda.',
    created_at: '2027-01-04T18:42:00Z',
  },
];
const VERSOES = [
  {
    id: 1,
    campo: 'Legenda',
    antes: LEGENDA_V1,
    depois: LEGENDA_V2,
    autor: 'Eduardo Schlata',
    origem: 'hub',
    created_at: '2027-01-04T20:05:00Z',
  },
];
const detalhe = id => {
  const p = PECAS.find(x => x.id === id) || PECAS[4];
  return {
    ...p,
    legenda: LEGENDA_V2,
    imagens: [CAPA],
    colaboradores: [],
    conteudo: { fields: {} },
    nota_reprovacao: null,
    story: null,
    sugestao_horario: '2027-01-06T15:00:00Z',
  };
};

const responder = async (url, config = {}) => {
  if (url.includes('ramon_planner') && config.params) {
    return { data: periodo(config.params.de, config.params.ate) };
  }
  const m = /ramon_conteudo(?:\/(\d+))?(?:\/(\w+))?$/.exec(url);
  if (m) {
    const [, id, acao] = m;
    if (!id) {
      return {
        data: { payload: PECAS, token_ig: true, pode_editar: true },
      };
    }
    if (acao === 'notas') {
      return {
        data: {
          notas: NOTAS,
          mencionaveis: [
            { id: 1, nome: 'Eduardo' },
            { id: 2, nome: 'Tamires' },
          ],
        },
      };
    }
    if (acao === 'versoes') return { data: VERSOES };
    if (acao === 'revisao_link') {
      return { data: { url: 'https://hub.ramonantonio.com.br/revisao/demo' } };
    }
    return { data: detalhe(Number(id)) };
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
  props: {
    visao: { type: String, required: true },
    peca: { type: Number, default: 0 },
  },
  setup(props) {
    const pronto = ref(false);
    router
      .replace({
        path: '/',
        query: {
          dia: '2027-01-05',
          visao: props.visao,
          ...(props.peca ? { peca: props.peca } : {}),
        },
      })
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
    <Variant title="Quadro">
      <div class="h-screen"><PlannerEm visao="quadro" /></div>
    </Variant>
    <Variant title="Grid">
      <div class="h-screen"><PlannerEm visao="grid" /></div>
    </Variant>
    <Variant title="Gaveta">
      <div class="h-screen"><PlannerEm visao="quadro" :peca="2001" /></div>
    </Variant>
  </Story>
</template>
