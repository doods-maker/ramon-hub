<script setup>
// Story das telas do roteiro da IA (F2) — aprovação visual por print, claro/escuro.
// Sem rede: window.axios responde com dados FICTÍCIOS por URL. Os textos são exemplo de tela,
// não o conteúdo dos roteiros (esse entra na F4, com o aprovado do Eduardo).
import { provide, reactive } from 'vue';
import { routeLocationKey, routerKey, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useStore } from 'dashboard/composables/store';
import Playbooks from './Playbooks.vue';
import RoteiroDoLead from '../components/lead/RoteiroDoLead.vue';
import { SELECT, CARTAO } from '../helpers/ui';

const { locale } = useI18n({ useScope: 'global' });
locale.value = 'pt_BR';

// A tela lê a tese aberta do endereço: aqui o endereço é este objeto, e o push troca a query.
const rota = reactive({ query: {} });
provide(routeLocationKey, rota);
const router = useRouter();
router.addRoute({
  path: '/faqs/:navigationPath',
  name: 'captain_assistants_index',
  component: { render: () => null },
});
provide(routerKey, {
  ...router,
  push: ({ query }) => {
    rota.query = query;
  },
});

const TESE = {
  id: 1,
  name: 'Auxílio-acidente (B36)',
  area: 'previdenciario',
  active: true,
  position: 0,
  palavras_chave: ['acidente', 'sequela'],
  items: [],
};
const TESES = [
  TESE,
  ...[
    'Auxílio por incapacidade temporária (auxílio-doença / B31)',
    'Aposentadoria por incapacidade permanente (invalidez / B32)',
    'Acréscimo de 25% (grande invalidez)',
    'BPC/LOAS (idoso ou pessoa com deficiência)',
    'Salário-maternidade',
    'Aposentadoria (idade, tempo, especial, rural e PcD)',
    'Planejamento previdenciário',
    'Isenção de IR por doença grave',
    'Trabalhista — acidente ou doença do trabalho',
    'Trabalhista — rescisão indireta',
  ].map((name, i) => ({
    id: i + 2,
    name,
    active: i !== 9,
    position: i + 1,
    items: [],
  })),
];
const passo = (id, thesisId, position, chave, titulo, extra = {}) => ({
  id,
  thesis_id: thesisId,
  position,
  chave,
  titulo,
  orientacao: '',
  tipo_resposta: 'sim_nao',
  opcoes: [],
  calculadora: null,
  calculadora_campos: {},
  saidas: [],
  edited: true,
  ...extra,
});
const PASSOS = [
  passo(1, null, 0, 'nome', 'Nome', { tipo_resposta: 'texto' }),
  passo(2, null, 1, 'tem_advogado', 'Já tem advogado neste caso', {
    orientacao: 'Pergunte: "Algum advogado já cuida disso (exemplo)?"',
    saidas: [
      {
        id: 'sim',
        quando: 'sim',
        acao: 'desqualificar',
        motivo: 'tem advogado',
        mensagem: '(exemplo) Entendi. Então é melhor seguir com quem já cuida.',
      },
      { id: 'nao', quando: 'nao', acao: 'seguir' },
    ],
  }),
  passo(3, 1, 0, 'evento', 'Acidente ou doença', {
    orientacao: 'Pergunte o que aconteceu: um acidente ou uma doença. (ex.)',
    tipo_resposta: 'escolha',
    opcoes: ['Acidente', 'Doença ligada ao trabalho', 'Outra doença'],
    saidas: [
      { id: 'a', quando: 'Acidente', acao: 'ir_para', alvo: 'funcao' },
      { id: 'd', quando: 'Doença ligada ao trabalho', acao: 'seguir' },
      { id: 'o', quando: '*', acao: 'humano', motivo: 'outra doença' },
    ],
  }),
  passo(4, 1, 1, 'nexo', 'Ligação da doença com o trabalho', {
    orientacao: 'Pergunte como a doença começou ou piorou.',
    tipo_resposta: 'texto',
  }),
  passo(5, 1, 2, 'funcao', 'Função na época', {
    orientacao: 'Pergunte o que a pessoa fazia exatamente no serviço.',
    tipo_resposta: 'texto',
  }),
  passo(6, 1, 3, 'data_evento', 'Data do acidente ou da doença', {
    orientacao: 'Pergunte quando foi o acidente.',
    tipo_resposta: 'data',
  }),
  passo(7, 1, 4, 'sequela', 'Sequela', {
    orientacao: 'Comece com: "Mudou alguma coisa no seu dia a dia (exemplo)?"',
    tipo_resposta: 'texto',
    insiste: ['recuperado'],
    saidas: [
      { id: 'limitacao', quando: 'ficou alguma limitação', acao: 'seguir' },
      {
        id: 'recuperado',
        quando: 'nada mudou',
        acao: 'desqualificar',
        motivo: 'sem sequela',
      },
    ],
  }),
  passo(8, 1, 5, 'ultimo_vinculo', 'Saída do último emprego de carteira', {
    orientacao: 'Pergunte quando saiu do último emprego de carteira.',
    tipo_resposta: 'data',
    calculadora: 'periodo_de_graca',
    calculadora_campos: {
      ultimo_vinculo: 'ultimo_vinculo',
      evento: 'data_evento',
    },
    saidas: [
      { id: 's1', quando: 'dentro', acao: 'seguir' },
      { id: 's2', quando: 'fora', acao: 'desqualificar', motivo: 'fora' },
      { id: 's3', quando: '*', acao: 'humano', motivo: 'depende' },
    ],
  }),
  passo(9, 1, 6, 'auxilio_doenca', 'Recebeu auxílio-doença', {
    orientacao: 'Pergunte se recebeu auxílio-doença do INSS por causa disso.',
  }),
  passo(10, 1, 7, 'ja_pediu_inss', 'Já pediu no INSS', {
    orientacao: 'Pergunte se já pediu o benefício no INSS e como está.',
    tipo_resposta: 'texto',
  }),
];
// (exemplo) % de conversas paradas há 3 dias em cada pergunta
const PARADAS = {
  1: { tem_advogado: 6, funcao: 4, data_evento: 12, sequela: 5 },
};
const CALCULADORAS = {
  periodo_de_graca: {
    campos: [
      'ultimo_vinculo',
      'evento',
      'mais_de_120',
      'desemprego',
      'facultativa',
    ],
    resultados: ['dentro', 'fora', 'depende'],
  },
  renda_per_capita: {
    campos: ['renda_total', 'moradores'],
    resultados: ['abaixo', 'acima', 'depende'],
  },
  prescricao_5_anos: {
    campos: ['data'],
    resultados: ['dentro', 'ultimo_ano', 'prescrito', 'depende'],
  },
  meses_ate_65: {
    campos: ['nascimento'],
    resultados: ['ja_tem_65', 'menos_de_65', 'depende'],
  },
  data_prevista_parto: {
    campos: ['semanas'],
    resultados: ['ja_pode_pedir', 'aguardar', 'depende'],
  },
  prazo_inss: {
    campos: ['requerimento', 'pericia'],
    resultados: ['aguardar', 'forcar_julgamento', 'depende'],
  },
};
const API = {
  lead_config: {
    stages: [
      { id: 1, name: 'Novo', position: 0, is_won: false, is_lost: false },
      {
        id: 2,
        name: 'Qualificação',
        position: 1,
        is_won: false,
        is_lost: false,
      },
      { id: 9, name: 'Perdido', position: 9, is_won: false, is_lost: true },
    ],
    lost_reasons: [
      { id: 1, name: 'Sem viabilidade' },
      { id: 2, name: 'Outro' },
    ],
  },
  theses: TESES,
  'theses/1': TESE,
  roteiro_passos: {
    payload: PASSOS,
    calculadoras: CALCULADORAS,
    paradas: PARADAS,
  },
};
const caminho = url => url.replace(/^\/api\/v1\/(accounts\/\d+\/)?/, '');
const responder = async url => ({ data: API[caminho(url)] ?? {} });
window.axios = {
  get: responder,
  post: responder,
  patch: responder,
  put: responder,
  delete: responder,
};

const store = useStore();
// sem router: getCurrentAccountId lê a conta de rootState.route
store.registerModule('route', { state: { params: { accountId: 1 } } });

const clicar = (testid, n = 0) =>
  document.querySelectorAll(`[data-testid="${testid}"]`)[n]?.click();
const naTese = (depois, aba) => () => {
  rota.query = { tese: 1, ...(aba ? { aba } : {}) };
  if (depois) setTimeout(depois, 1200);
};
const roteiroDaTese = naTese();
const escolhida = naTese(() => {
  clicar('pergunta', 6);
  setTimeout(() => clicar('previa-resposta', 1), 300);
});
const editando = naTese(() => {
  clicar('pergunta', 7);
  setTimeout(() => clicar('pergunta-editar'), 300);
});
const galeria = () => {
  rota.query = {};
};

const linha = (chave, titulo, situacao, extra = {}) => ({
  chave,
  titulo,
  comum: false,
  situacao,
  valor: null,
  saida: null,
  calc: null,
  ...extra,
});
const PAINEL_ANDAMENTO = {
  desfecho: null,
  motivo: null,
  decisivo: null,
  aguarda_equipe: false,
  so_comuns: false,
  passos: [
    linha('tem_advogado', 'Já tem advogado no caso', 'respondido', {
      comum: true,
      valor: 'nao',
    }),
    linha(
      'recebeu_auxilio',
      'Recebeu auxílio-doença pelo acidente',
      'respondido',
      { valor: 'nao' }
    ),
    linha('data_acidente', 'Data do acidente', 'respondido', {
      valor: '2026-01-10',
    }),
    linha('graca', 'Último emprego com carteira', 'atual'),
    linha('sequela', 'Ficou sequela', 'pendente'),
  ],
};
const PAINEL_DESQUALIFICADO = {
  desfecho: 'desqualificado',
  motivo: 'fora do período de graça',
  decisivo: 'graca',
  aguarda_equipe: true,
  so_comuns: false,
  passos: [
    linha('tem_advogado', 'Já tem advogado no caso', 'respondido', {
      comum: true,
      valor: 'nao',
    }),
    linha(
      'recebeu_auxilio',
      'Recebeu auxílio-doença pelo acidente',
      'respondido',
      { valor: 'nao' }
    ),
    linha('data_acidente', 'Data do acidente', 'respondido', {
      valor: '2026-01-10',
    }),
    linha('graca', 'Último emprego com carteira', 'respondido', {
      valor: '2022-01-01',
      calc: { resultado: 'fora', detalhe: 'mais de 36 meses sem contribuir' },
    }),
    linha('sequela', 'Ficou sequela', 'fora'),
  ],
};
</script>

<template>
  <Story title="Ramon/Roteiro da IA" :layout="{ type: 'single' }">
    <Variant title="Galeria" :init-state="galeria">
      <div class="h-screen"><Playbooks /></div>
    </Variant>
    <Variant title="Roteiro da tese" :init-state="roteiroDaTese">
      <div class="h-screen"><Playbooks /></div>
    </Variant>
    <Variant title="Resposta escolhida" :init-state="escolhida">
      <div class="h-screen"><Playbooks /></div>
    </Variant>
    <Variant title="Pergunta em edicao" :init-state="editando">
      <div class="h-screen"><Playbooks /></div>
    </Variant>
    <Variant title="Painel em andamento">
      <div class="h-screen bg-n-background py-6">
        <div class="mx-auto w-[400px]">
          <RoteiroDoLead :roteiro="PAINEL_ANDAMENTO" :lead-id="42" />
        </div>
      </div>
    </Variant>
    <Variant title="Painel desqualificado">
      <div class="h-screen bg-n-background py-6">
        <div class="mx-auto w-[400px]">
          <RoteiroDoLead :roteiro="PAINEL_DESQUALIFICADO" :lead-id="42" />
        </div>
      </div>
    </Variant>
    <Variant title="Testar com tese">
      <div class="h-screen bg-n-background p-6">
        <div class="flex flex-wrap items-start gap-3">
          <select class="!w-60 shrink-0" :class="SELECT">
            <option value="">Sem tese (exemplo)</option>
            <option value="1" selected>{{ TESE.name }}</option>
          </select>
        </div>
        <div class="mt-3 flex gap-3">
          <div :class="CARTAO" class="flex-1 min-w-0 text-sm text-n-slate-11">
            <p class="mb-2">
              <b>Você:</b> (exemplo fictício) Sofri um acidente de moto.
            </p>
            <p>
              <b>Assistente:</b> (exemplo fictício) Você já tem advogado no
              caso?
            </p>
          </div>
          <RoteiroDoLead
            class="w-72 shrink-0 self-start"
            :roteiro="PAINEL_ANDAMENTO"
          />
        </div>
      </div>
    </Variant>
  </Story>
</template>
