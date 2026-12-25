<script setup>
// Conexões (Configurações, só admin): os sistemas ligados ao hub e um "Testar" por linha. O teste só
// lê; o resultado vale para agora e some ao sair da tela.
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import RamonConexoesAPI from 'dashboard/api/ramonConexoes';
import { useAccount } from 'dashboard/composables/useAccount';
import Button from 'dashboard/components-next/button/Button.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import EsqueletoLinhas from '../components/EsqueletoLinhas.vue';
import PaginaIntranet from '../components/PaginaIntranet.vue';
import {
  CARTAO,
  CHIP,
  LINK,
  TEXTO_META,
  TEXTO_NOME,
  TITULO,
  TOM,
} from '../helpers/ui';

defineOptions({ name: 'RamonConexoes' });

const GRUPOS = ['caixas', 'escritorio', 'marketing', 'inteligencia'];
const TOM_DO_ESTADO = {
  ligada: TOM.slate,
  desligada: TOM.slate,
  testando: TOM.blue,
  ok: TOM.teal,
  sem_teste: TOM.slate,
  falhou: TOM.ruby,
};

const { t } = useI18n();
const { accountScopedRoute } = useAccount();
const P = 'RAMON.CONEXOES';

const conexoes = ref([]);
const resultados = ref({});
const carregando = ref(true);
const erro = ref(false);

const carregar = async () => {
  carregando.value = true;
  erro.value = false;
  try {
    const { data } = await RamonConexoesAPI.carregar();
    conexoes.value = data.conexoes;
  } catch {
    erro.value = true;
  } finally {
    carregando.value = false;
  }
};

const testar = async chave => {
  resultados.value[chave] = { estado: 'testando' };
  try {
    const { data } = await RamonConexoesAPI.testar(chave);
    resultados.value[chave] = data;
  } catch {
    resultados.value[chave] = { estado: 'falhou', motivo: 'hub' };
  }
};

const explicacao = resultado => {
  if (resultado?.estado === 'sem_teste') return t(`${P}.SEM_TESTE`);
  return resultado?.motivo ? t(`${P}.MOTIVO.${resultado.motivo}`) : '';
};

const linhas = computed(() =>
  conexoes.value.map(c => {
    const resultado = resultados.value[c.chave];
    const estado = resultado?.estado ?? (c.ligada ? 'ligada' : 'desligada');
    return {
      ...c,
      estado,
      titulo: c.nome || t(`${P}.ITEM.${c.chave}.NOME`),
      paraQue: c.nome ? '' : t(`${P}.ITEM.${c.chave}.PARA_QUE`),
      motivo: explicacao(resultado),
    };
  })
);
const grupos = computed(() =>
  GRUPOS.map(chave => ({
    chave,
    linhas: linhas.value.filter(l => l.grupo === chave),
  })).filter(g => g.linhas.length)
);
const ligadas = computed(() => linhas.value.filter(l => l.ligada));
const testando = computed(() =>
  linhas.value.some(l => l.estado === 'testando')
);
// Uma de cada vez: todas juntas ocupariam o servidor de quem está atendendo.
const testarTodas = () =>
  ligadas.value.reduce(
    (anterior, l) => anterior.then(() => testar(l.chave)),
    Promise.resolve()
  );

onMounted(carregar);
</script>

<template>
  <PaginaIntranet :titulo="t(`${P}.TITLE`)" :subtitulo="t(`${P}.SUBTITLE`)">
    <template #acoes>
      <Button
        sm
        icon="i-lucide-plug-zap"
        data-testid="conexoes-testar-todas"
        :label="t(`${P}.TESTAR_TODAS`)"
        :is-loading="testando"
        :disabled="testando || !ligadas.length"
        @click="testarTodas"
      />
    </template>

    <EsqueletoLinhas
      v-if="carregando"
      data-testid="conexoes-carregando"
      :class="CARTAO"
      :n="5"
      acao
    />
    <AvisoFalha v-else-if="erro" :frase="t(`${P}.ERRO`)" @tentar="carregar" />
    <template v-else>
      <section
        v-for="grupo in grupos"
        :key="grupo.chave"
        :aria-labelledby="`conexoes-${grupo.chave}`"
      >
        <h2 :id="`conexoes-${grupo.chave}`" class="mb-3" :class="TITULO">
          {{ t(`${P}.GRUPO.${grupo.chave}`) }}
        </h2>
        <ul class="m-0 list-none divide-y divide-n-weak !p-0" :class="CARTAO">
          <li
            v-for="linha in grupo.linhas"
            :key="linha.chave"
            data-testid="conexao"
            class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
          >
            <div class="min-w-0 flex-1 basis-60">
              <p class="m-0 font-medium text-n-slate-12" :class="TEXTO_NOME">
                {{ linha.titulo }}
              </p>
              <p
                v-if="linha.motivo || linha.paraQue"
                class="m-0 text-n-slate-11"
                :class="TEXTO_META"
              >
                {{ linha.motivo || linha.paraQue }}
                <router-link
                  v-if="linha.inbox_id && linha.estado === 'falhou'"
                  :to="
                    accountScopedRoute('settings_inbox_show', {
                      inboxId: linha.inbox_id,
                    })
                  "
                  data-testid="conexao-abrir-caixa"
                  :class="[LINK, TEXTO_META]"
                >
                  {{ t(`${P}.ABRIR_CAIXA`) }}
                </router-link>
              </p>
            </div>
            <span
              role="status"
              data-testid="conexao-estado"
              :class="[CHIP, TOM_DO_ESTADO[linha.estado]]"
            >
              {{ t(`${P}.ESTADO.${linha.estado}`) }}
            </span>
            <Button
              v-if="linha.ligada"
              sm
              faded
              slate
              data-testid="conexao-testar"
              :label="t(`${P}.TESTAR`)"
              :aria-label="`${t(`${P}.TESTAR`)}: ${linha.titulo}`"
              :disabled="linha.estado === 'testando'"
              @click="testar(linha.chave)"
            />
          </li>
        </ul>
      </section>
    </template>
  </PaginaIntranet>
</template>
