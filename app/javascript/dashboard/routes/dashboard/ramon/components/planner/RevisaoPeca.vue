<script setup>
// Notas, versões e link de revisão de uma peça ou de um horário (slot), dentro da gaveta.
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';
import RamonCalendarioAPI from 'dashboard/api/ramonCalendario';
import { diffPalavras } from '../../helpers/diffPalavras';
import { mencaoAtual } from '../../helpers/planner';
import { AVISO, CAMPO, SECAO, TEXTAREA, TITULO, TOM } from '../../helpers/ui';

const props = defineProps({
  tipo: { type: String, required: true }, // 'peca' | 'slot'
  id: { type: Number, required: true },
  podeEditar: { type: Boolean, default: false },
});
const emit = defineEmits(['changed']);

const { t } = useI18n();
const api = computed(() =>
  props.tipo === 'slot' ? RamonCalendarioAPI : RamonConteudoAPI
);
const notas = ref([]);
const mencionaveis = ref([]);
const versao = ref(null);
const texto = ref('');
const cursor = ref(0);
const enviando = ref(false);
const linkUrl = ref('');
const campo = ref(null);
const erroNotas = ref(false);
const erroVersoes = ref(false);

const diff = computed(() =>
  versao.value ? diffPalavras(versao.value.antes, versao.value.depois) : []
);
const fragmento = computed(() => mencaoAtual(texto.value, cursor.value));
const sugestoes = computed(() => {
  if (fragmento.value === null) return [];
  const f = fragmento.value.toLowerCase();
  return mencionaveis.value.filter(m => m.nome.toLowerCase().startsWith(f));
});

const alvoAtual = () => `${props.tipo}:${props.id}`;

const carregarNotas = async () => {
  const alvo = alvoAtual();
  const { data } = await api.value.notas(props.id);
  if (alvo !== alvoAtual()) return; // resposta de uma peça que já saiu da gaveta
  notas.value = data.notas;
  mencionaveis.value = data.mencionaveis;
};
const carregarVersoes = async () => {
  const alvo = alvoAtual();
  const { data } = await api.value.versoes(props.id);
  if (alvo === alvoAtual()) versao.value = data[0] || null;
};
// Notas e versões carregam separadas: uma falha não esconde a outra.
const carregar = async () => {
  const alvo = alvoAtual();
  const [n, v] = await Promise.allSettled([carregarNotas(), carregarVersoes()]);
  if (alvo !== alvoAtual()) return;
  erroNotas.value = n.status === 'rejected';
  erroVersoes.value = v.status === 'rejected';
};
watch(
  () => [props.tipo, props.id],
  () => {
    notas.value = [];
    mencionaveis.value = [];
    versao.value = null;
    erroNotas.value = false;
    erroVersoes.value = false;
    texto.value = '';
    cursor.value = 0;
    linkUrl.value = '';
    carregar();
  },
  { immediate: true }
);

const digitando = e => {
  texto.value = e.target.value;
  cursor.value = e.target.selectionStart ?? texto.value.length;
};
const completar = m => {
  const antes = texto.value.slice(0, cursor.value).replace(/@\S*$/, '');
  const depois = texto.value.slice(cursor.value);
  texto.value = `${antes}@${m.nome} ${depois}`;
  cursor.value = antes.length + m.nome.length + 2;
  nextTick(() => {
    campo.value?.focus();
    campo.value?.setSelectionRange(cursor.value, cursor.value);
  });
};

const enviar = async () => {
  if (!texto.value.trim() || enviando.value) return;
  enviando.value = true;
  const alvo = alvoAtual();
  try {
    await api.value.criarNota(props.id, texto.value);
    if (alvo === alvoAtual()) {
      texto.value = '';
      cursor.value = 0;
      await carregarNotas();
    }
    emit('changed');
  } catch {
    useAlert(t('RAMON.PLANNER.REVISAO.ERRO'));
  } finally {
    enviando.value = false;
  }
};

const gerarLink = async () => {
  try {
    const { data } = await api.value.revisaoLink(props.id);
    linkUrl.value = data.url;
    await navigator.clipboard.writeText(data.url);
    useAlert(t('RAMON.PLANNER.REVISAO.LINK_COPIADO'));
  } catch {
    // Sem clipboard (contexto não seguro): a URL fica no campo para copiar à mão.
    useAlert(t('RAMON.PLANNER.REVISAO.LINK_FALHOU'));
  }
};

const quando = iso =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
</script>

<template>
  <div class="flex flex-col gap-4">
    <section :class="SECAO" class="flex flex-col gap-2">
      <h3 :class="TITULO">{{ t('RAMON.PLANNER.REVISAO.NOTAS') }}</h3>
      <p v-if="erroNotas" class="text-sm text-n-ruby-11">
        {{ t('RAMON.PLANNER.REVISAO.ERRO_NOTAS') }}
      </p>
      <p v-else-if="!notas.length" class="text-sm text-n-slate-10">
        {{ t('RAMON.PLANNER.REVISAO.SEM_NOTAS') }}
      </p>
      <ul v-else class="m-0 flex list-none flex-col gap-2 p-0">
        <li
          v-for="n in notas"
          :key="n.id"
          class="rounded-lg bg-n-alpha-black2 px-3 py-2 text-sm"
        >
          <p class="text-xs text-n-slate-10">
            {{ n.autor }}
            <span
              v-if="n.origem === 'link'"
              data-testid="nota-pelo-link"
              class="ml-1 rounded px-1.5 py-0.5"
              :class="TOM.amber"
            >
              {{ t('RAMON.PLANNER.REVISAO.PELO_LINK') }}
            </span>
            · {{ quando(n.created_at) }}
          </p>
          <p class="whitespace-pre-line text-n-slate-12">{{ n.texto }}</p>
        </li>
      </ul>
      <div class="relative flex flex-col gap-2">
        <textarea
          ref="campo"
          :value="texto"
          data-testid="nota-texto"
          rows="2"
          :placeholder="t('RAMON.PLANNER.REVISAO.NOTA_PLACEHOLDER')"
          class="text-base sm:text-sm"
          :class="[TEXTAREA]"
          @input="digitando"
          @click="digitando"
          @keyup="digitando"
        />
        <ul
          v-if="sugestoes.length"
          class="flex flex-wrap gap-1"
          data-testid="mencoes"
        >
          <li v-for="m in sugestoes" :key="m.id">
            <button
              type="button"
              data-testid="mencao"
              class="rounded-md px-2 py-0.5 text-xs"
              :class="TOM.blue"
              @click="completar(m)"
            >
              {{ m.nome }}
            </button>
          </li>
        </ul>
        <Button
          data-testid="nota-enviar"
          class="self-end"
          :label="t('RAMON.PLANNER.REVISAO.NOTA_ENVIAR')"
          :disabled="!texto.trim() || enviando"
          @click="enviar"
        />
      </div>
    </section>

    <section :class="SECAO" class="flex flex-col gap-2">
      <h3 :class="TITULO">{{ t('RAMON.PLANNER.REVISAO.VERSOES') }}</h3>
      <p v-if="erroVersoes" class="text-sm text-n-ruby-11">
        {{ t('RAMON.PLANNER.REVISAO.ERRO_VERSOES') }}
      </p>
      <p v-else-if="!versao" class="text-sm text-n-slate-10">
        {{ t('RAMON.PLANNER.REVISAO.SEM_VERSOES') }}
      </p>
      <div v-else class="flex flex-col gap-1 text-sm">
        <p class="text-xs text-n-slate-10">
          {{ versao.campo }} · {{ versao.autor }} ·
          {{ quando(versao.created_at) }}
        </p>
        <p class="whitespace-pre-line text-n-slate-12">
          <template v-for="(b, i) in diff" :key="i">
            <span
              v-if="b.tipo === 'saiu'"
              data-testid="diff-saiu"
              class="rounded px-0.5 line-through"
              :class="TOM.ruby"
            >
              {{ b.texto }}
            </span>
            <span
              v-else-if="b.tipo === 'entrou'"
              data-testid="diff-entrou"
              class="rounded px-0.5"
              :class="TOM.teal"
            >
              {{ b.texto }}
            </span>
            <span v-else>{{ b.texto }}</span>
            {{ ' ' }}
          </template>
        </p>
      </div>
    </section>

    <section v-if="podeEditar" :class="SECAO" class="flex flex-col gap-2">
      <h3 :class="TITULO">{{ t('RAMON.PLANNER.REVISAO.LINK') }}</h3>
      <p :class="[AVISO, TOM.blue]">
        {{ t('RAMON.PLANNER.REVISAO.LINK_AJUDA') }}
      </p>
      <Button
        data-testid="link-gerar"
        class="self-start"
        :label="t('RAMON.PLANNER.REVISAO.LINK_GERAR')"
        @click="gerarLink"
      />
      <input
        v-if="linkUrl"
        data-testid="link-url"
        readonly
        :value="linkUrl"
        :class="CAMPO"
        @focus="$event.target.select()"
      />
    </section>
  </div>
</template>
