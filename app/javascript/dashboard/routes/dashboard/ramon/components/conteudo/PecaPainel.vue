<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { onKeyStroke } from '@vueuse/core';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonConteudoAPI from 'dashboard/api/ramonConteudo';
import { paraInputLocal } from '../../helpers/dataLocal';
import { cardsDoRascunho } from '../../helpers/previaRascunho';
import {
  LIMITE_CARACTERES,
  LIMITE_HASHTAGS,
  contarLegenda,
  tomDoLimite,
} from '../../helpers/legendaIg';
import PostPrevia from './PostPrevia.vue';
import CapaPrevista from '../planner/CapaPrevista.vue';
import ConfirmModal from '../ConfirmModal.vue';
import {
  AVISO,
  CAMPO,
  ROTULO,
  SECAO,
  TEXTAREA,
  TITULO,
  TOM,
} from '../../helpers/ui';

const props = defineProps({
  pecaId: { type: Number, required: true },
  // Sem token do IG não dá pra agendar nem publicar (index devolve token_ig).
  tokenIg: { type: Boolean, default: true },
  // Status da peça na lista do quadro (que recarrega sozinho): mudou, recarrega.
  status: { type: String, default: '' },
  // Advogada só lê: sem nenhum botão de ação (index devolve pode_editar).
  podeEditar: { type: Boolean, default: true },
});
const emit = defineEmits(['changed', 'close', 'trocar']);

const { t } = useI18n();
const peca = ref(null);
const nota = ref('');
const ocupado = ref(false);
const legenda = ref('');
const refazerCards = ref([]);
const quando = ref('');
// Publicar/tentar de novo vai ao ar de verdade: passa por confirmação.
const confirmacao = ref(null);
// Falha ambígua (pode ter ido ao ar): só libera depois do "conferi".
const conferido = ref(false);
// Publicada pela equipe direto no Instagram: o link vira o registro da peça.
const linkFora = ref('');
const STATUS_ABERTOS = ['montado', 'agendado', 'falhou'];
const horario = valor =>
  new Date(valor).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

const TOM_TEXTO = {
  slate: 'text-n-slate-10',
  amber: 'text-n-amber-11',
  ruby: 'text-n-ruby-11',
};
const contagem = computed(() => contarLegenda(legenda.value));
const contadores = computed(() => [
  {
    chave: 'caracteres',
    texto: t('RAMON.CONTEUDO.CONTADOR_CARACTERES', {
      n: contagem.value.caracteres.toLocaleString('pt-BR'),
      limite: LIMITE_CARACTERES.toLocaleString('pt-BR'),
    }),
    tom: TOM_TEXTO[tomDoLimite(contagem.value.caracteres, LIMITE_CARACTERES)],
  },
  {
    chave: 'hashtags',
    texto: t('RAMON.CONTEUDO.CONTADOR_HASHTAGS', {
      n: contagem.value.hashtags,
      limite: LIMITE_HASHTAGS,
    }),
    tom: TOM_TEXTO[tomDoLimite(contagem.value.hashtags, LIMITE_HASHTAGS)],
  },
]);

const cards = computed(() => cardsDoRascunho(peca.value?.conteudo));
// O ConfirmModal aberto já usa o Esc para cancelar.
onKeyStroke('Escape', () => {
  if (!confirmacao.value) emit('close');
});

const carregar = async () => {
  const { data } = await RamonConteudoAPI.show(props.pecaId);
  peca.value = data;
  legenda.value = data.legenda || '';
  quando.value = paraInputLocal(data.sugestao_horario || data.agendado_para);
};

const agir = async acao => {
  ocupado.value = true;
  try {
    const { data } = await acao();
    peca.value = data;
    legenda.value = data.legenda || '';
    quando.value = paraInputLocal(data.sugestao_horario || data.agendado_para);
    refazerCards.value = [];
    conferido.value = false;
    emit('changed');
  } catch (e) {
    useAlert(e?.response?.data?.error || t('RAMON.CONTEUDO.ACAO_ERRO'));
    await carregar();
    emit('changed');
  } finally {
    ocupado.value = false;
  }
};

// Legenda editada e não salva iria perdida: salva antes de agendar/publicar.
const comLegenda = acao => () => {
  if (legenda.value === (peca.value.legenda || '')) return acao();
  return RamonConteudoAPI.atualizarLegenda(peca.value.id, legenda.value).then(
    acao
  );
};

const pedirConfirmacao = (textos, acao) => {
  confirmacao.value = { ...textos, acao };
};
const confirmar = () => {
  const { acao } = confirmacao.value;
  confirmacao.value = null;
  agir(acao);
};
const publicarAgora = () =>
  pedirConfirmacao(
    {
      titulo: t('RAMON.CONTEUDO.CONFIRMAR_PUBLICAR'),
      mensagem: t('RAMON.CONTEUDO.CONFIRMAR_PUBLICAR_MSG'),
      rotulo: t('RAMON.CONTEUDO.PUBLICAR_AGORA'),
    },
    comLegenda(() => RamonConteudoAPI.publicarAgora(peca.value.id))
  );
const tentarDeNovo = () =>
  pedirConfirmacao(
    {
      titulo: t('RAMON.CONTEUDO.CONFIRMAR_TENTAR'),
      mensagem: t('RAMON.CONTEUDO.CONFIRMAR_TENTAR_MSG'),
      rotulo: t('RAMON.CONTEUDO.TENTAR_DE_NOVO'),
    },
    () => RamonConteudoAPI.tentarDeNovo(peca.value.id, conferido.value)
  );

const fb = computed(() => peca.value?.facebook);
const fbTravado = computed(
  () => !props.podeEditar || ocupado.value || !!fb.value?.travado
);
const fbStory = computed(() => peca.value?.story?.facebook);
// Peça já no ar sem destino do Facebook (publicada fora do hub / antes da Página): nada a mostrar.
const fbVisivel = computed(
  () =>
    fb.value &&
    peca.value.status !== 'reprovado' &&
    !(
      peca.value.status === 'publicado' &&
      !fb.value.status &&
      !fbStory.value?.status
    )
);
// Se o servidor recusar, o `ativo` não muda e o Vue não repinta: força de volta.
const fbAlternar = async e => {
  const caixa = e.target;
  await agir(() => RamonConteudoAPI.facebook(peca.value.id, caixa.checked));
  caixa.checked = !!peca.value.facebook?.ativo;
};
const fbTentar = (id = peca.value.id) =>
  pedirConfirmacao(
    {
      titulo: t('RAMON.CONTEUDO.FACEBOOK.CONFIRMAR_TENTAR'),
      mensagem: t('RAMON.CONTEUDO.FACEBOOK.CONFIRMAR_TENTAR_MSG'),
      rotulo: t('RAMON.CONTEUDO.FACEBOOK.TENTAR'),
    },
    () => RamonConteudoAPI.facebookTentar(id)
  );

// Miniatura do story: horário se agendado, senão o status (pra conferir o BD2).
const statusDoStory = computed(() => {
  const story = peca.value?.story;
  if (!story) return '';
  if (story.status === 'agendado' && story.agendado_para) {
    return t('RAMON.CONTEUDO.AGENDADA_PARA', {
      quando: horario(story.agendado_para),
    });
  }
  return t(`RAMON.CONTEUDO.STORY_STATUS.${story.status.toUpperCase()}`);
});

// Faixa de andamento: publicando agora, ou agendada com horário vencido (o
// cron de 1 min ainda vai pegar).
const andamento = computed(() => {
  if (peca.value?.status === 'publicando') return 'PUBLICANDO';
  const vencida =
    peca.value?.status === 'agendado' &&
    new Date(peca.value.agendado_para) <= new Date();
  return vencida ? 'NA_FILA' : null;
});

watch(() => props.pecaId, carregar, { immediate: true });
watch(
  () => props.status,
  novo => {
    if (peca.value && novo && novo !== peca.value.status) carregar();
  }
);
</script>

<template>
  <aside
    v-if="peca"
    class="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl max-sm:[&_input]:text-base max-sm:[&_select]:text-base max-sm:[&_textarea]:text-base flex-col gap-4 overflow-y-auto border-l border-n-weak bg-n-solid-2 p-6 shadow-xl [&>*]:shrink-0"
  >
    <header class="flex items-start justify-between gap-2">
      <h2 class="text-base font-semibold leading-snug text-n-slate-12">
        {{ peca.gancho }}
      </h2>
      <Button
        v-tooltip.top="$t('RAMON.LEAD_PANEL.CLOSE')"
        :aria-label="$t('RAMON.LEAD_PANEL.CLOSE')"
        ghost
        slate
        sm
        icon="i-lucide-x"
        @click="emit('close')"
      />
    </header>
    <div
      v-if="peca.opcoes?.length"
      data-testid="peca-opcoes"
      class="flex flex-col gap-2"
    >
      <span class="text-xs text-n-slate-11">
        {{ t('RAMON.PLANNER.OPCOES_DO_HORARIO') }}
      </span>
      <div class="flex gap-2">
        <button
          v-for="(o, i) in peca.opcoes"
          :key="o.id"
          type="button"
          data-testid="peca-opcao"
          :aria-pressed="o.id === peca.id ? 'true' : 'false'"
          :class="
            o.id === peca.id
              ? 'border-n-blue-9 ring-2 ring-n-blue-9/20'
              : 'border-n-weak hover:border-n-slate-8'
          "
          class="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-solid bg-n-alpha-1 p-2 text-left"
          @click="o.id !== peca.id && emit('trocar', o.id)"
        >
          <CapaPrevista :formato="peca.tipo" tamanho="opcao" />
          <span class="flex min-w-0 flex-col gap-0.5 text-xs leading-tight">
            <span class="text-[11px] font-semibold text-n-slate-10">
              {{ t('RAMON.PLANNER.OPCAO_N', { n: i + 1 }) }}
            </span>
            <span class="line-clamp-2 text-n-slate-12">{{ o.gancho }}</span>
          </span>
        </button>
      </div>
    </div>
    <p
      v-if="andamento"
      data-testid="peca-andamento"
      :class="[AVISO, TOM.blue]"
      class="flex items-center gap-2"
    >
      <span class="i-lucide-loader-circle size-3.5 animate-spin" />
      {{
        andamento === 'PUBLICANDO'
          ? t('RAMON.CONTEUDO.PUBLICANDO')
          : t('RAMON.CONTEUDO.NA_FILA')
      }}
    </p>
    <p v-if="peca.erro" :class="[AVISO, TOM.ruby]">
      {{ peca.erro }}
    </p>
    <p
      v-if="!tokenIg && ['montado', 'agendado', 'falhou'].includes(peca.status)"
      :class="[AVISO, TOM.amber]"
    >
      {{ t('RAMON.CONTEUDO.SEM_TOKEN') }}
    </p>

    <template v-if="peca.status === 'rascunho'">
      <section
        v-for="(card, i) in cards"
        :key="i"
        data-testid="previa-card"
        class="flex flex-col gap-1 rounded-lg border border-n-weak p-3 text-sm"
      >
        <h3 :class="TITULO">
          {{
            t('RAMON.CONTEUDO.PREVIA.CARD', {
              n: i + 1,
              tipo: t(`RAMON.CONTEUDO.PREVIA.${card.tipo.toUpperCase()}`),
            })
          }}
        </h3>
        <template v-for="(l, j) in card.linhas" :key="j">
          <p
            v-if="l.papel === 'kicker'"
            class="text-[11px] font-medium uppercase text-n-slate-10"
          >
            {{ l.valor }}
          </p>
          <p
            v-else-if="l.papel === 'titulo'"
            class="font-semibold text-n-slate-12"
          >
            {{ l.valor }}
          </p>
          <p
            v-else-if="l.papel === 'item'"
            class="ms-4 list-item list-disc whitespace-pre-line text-n-slate-12"
          >
            {{ l.valor }}
          </p>
          <p
            v-else-if="l.papel === 'nota'"
            class="whitespace-pre-line text-xs text-n-slate-11"
          >
            {{ l.valor }}
          </p>
          <p v-else class="whitespace-pre-line text-n-slate-12">
            {{ l.valor }}
          </p>
        </template>
      </section>
      <p
        class="whitespace-pre-line rounded-lg bg-n-alpha-1 px-3 py-2 text-sm text-n-slate-12"
      >
        {{ peca.legenda }}
      </p>
      <textarea
        v-if="podeEditar"
        v-model="nota"
        :class="TEXTAREA"
        :placeholder="t('RAMON.CONTEUDO.NOTA_PLACEHOLDER')"
      />
      <div v-if="podeEditar" class="flex flex-wrap items-center gap-2">
        <Button
          icon="i-lucide-check"
          :label="
            t(
              peca.opcoes?.length
                ? 'RAMON.CONTEUDO.ESCOLHER_APROVAR'
                : 'RAMON.CONTEUDO.APROVAR'
            )
          "
          :is-loading="ocupado"
          data-testid="peca-aprovar"
          @click="agir(() => RamonConteudoAPI.aprovar(peca.id))"
        />
        <Button
          ruby
          faded
          :label="t('RAMON.CONTEUDO.REPROVAR')"
          :is-loading="ocupado"
          @click="agir(() => RamonConteudoAPI.reprovar(peca.id, nota))"
        />
        <span
          v-if="peca.opcoes?.length"
          data-testid="peca-aprovar-aviso"
          class="ms-auto text-xs text-n-slate-10"
        >
          {{
            t(
              'RAMON.CONTEUDO.APROVAR_REPROVA_OUTRAS',
              { n: peca.opcoes.length - 1 },
              peca.opcoes.length - 1
            )
          }}
        </span>
      </div>
    </template>

    <p
      v-else-if="['aprovado', 'montando'].includes(peca.status)"
      :class="[AVISO, TOM.slate]"
    >
      {{ t('RAMON.CONTEUDO.MONTANDO_INFO') }}
    </p>

    <template
      v-if="
        ['montado', 'agendado', 'publicando', 'falhou', 'publicado'].includes(
          peca.status
        )
      "
    >
      <PostPrevia
        :imagens="peca.imagens || []"
        :legenda="legenda"
        :colaboradores="peca.colaboradores || []"
        :video="peca.video_url || ''"
      />
      <div
        v-if="peca.story"
        data-testid="story-previa"
        class="flex items-center gap-3"
      >
        <img
          v-if="peca.story.imagem"
          :src="peca.story.imagem"
          :alt="t('RAMON.CONTEUDO.STORY_CHAMADA')"
          class="aspect-[9/16] w-14 rounded-md object-cover"
        />
        <span class="flex flex-col text-xs text-n-slate-11">
          <span class="text-sm text-n-slate-12">
            {{ t('RAMON.CONTEUDO.STORY_CHAMADA') }}
          </span>
          <span data-testid="story-status">{{ statusDoStory }}</span>
          <a
            v-if="peca.story.permalink"
            :href="peca.story.permalink"
            target="_blank"
            rel="noopener noreferrer"
            class="text-n-blue-11 underline"
          >
            {{ t('RAMON.CONTEUDO.VER_NO_INSTAGRAM') }}
          </a>
        </span>
      </div>
      <p
        v-if="!podeEditar"
        data-testid="legenda-texto"
        class="whitespace-pre-line rounded-lg bg-n-alpha-1 px-3 py-2 text-sm text-n-slate-12"
      >
        {{ peca.legenda }}
      </p>
      <template
        v-if="podeEditar && ['montado', 'agendado'].includes(peca.status)"
      >
        <div class="flex flex-col gap-1">
          <textarea v-model="legenda" rows="8" :class="TEXTAREA" />
          <p
            data-testid="legenda-contador"
            class="flex justify-end gap-3 font-mono text-[11px] tabular-nums"
          >
            <span v-for="c in contadores" :key="c.chave" :class="c.tom">
              {{ c.texto }}
            </span>
          </p>
        </div>
        <Button
          sm
          slate
          faded
          class="self-start"
          :label="t('RAMON.CONTEUDO.SALVAR_LEGENDA')"
          :disabled="legenda === peca.legenda"
          @click="
            agir(() => RamonConteudoAPI.atualizarLegenda(peca.id, legenda))
          "
        />
      </template>
      <div
        v-if="
          podeEditar &&
          peca.status === 'montado' &&
          ['carrossel', 'estatico'].includes(peca.tipo)
        "
        data-testid="refazer"
        :class="SECAO"
        class="flex flex-wrap items-center gap-3 text-sm text-n-slate-12"
      >
        <span>{{ t('RAMON.CONTEUDO.REFAZER') }}</span>
        <label
          v-for="n in (peca.imagens || []).length"
          :key="n"
          class="flex items-center gap-1 font-mono tabular-nums"
        >
          <input v-model="refazerCards" type="checkbox" :value="n" />
          {{ n }}
        </label>
        <Button
          sm
          slate
          faded
          :label="t('RAMON.CONTEUDO.REFAZER_BOTAO')"
          :disabled="!refazerCards.length"
          @click="agir(() => RamonConteudoAPI.refazer(peca.id, refazerCards))"
        />
      </div>
      <div
        v-if="podeEditar && peca.status === 'montado'"
        :class="SECAO"
        class="flex flex-col gap-2"
      >
        <input
          v-model="quando"
          data-testid="agendar-quando"
          type="datetime-local"
          :class="CAMPO"
          class="font-mono"
        />
        <div class="flex gap-2">
          <Button
            data-testid="agendar"
            :label="t('RAMON.CONTEUDO.AGENDAR')"
            :disabled="!quando || ocupado || !tokenIg"
            :is-loading="ocupado"
            @click="
              agir(
                comLegenda(() =>
                  RamonConteudoAPI.agendar(
                    peca.id,
                    new Date(quando).toISOString()
                  )
                )
              )
            "
          />
          <Button
            slate
            faded
            :label="t('RAMON.CONTEUDO.PUBLICAR_AGORA')"
            data-testid="publicar-agora"
            :disabled="ocupado || !tokenIg"
            @click="publicarAgora"
          />
        </div>
      </div>
      <div
        v-if="podeEditar && peca.status === 'agendado'"
        :class="SECAO"
        class="flex flex-col gap-2 text-sm text-n-slate-12"
      >
        <span>
          {{
            t('RAMON.CONTEUDO.AGENDADA_PARA', {
              quando: horario(peca.agendado_para),
            })
          }}
        </span>
        <div class="flex gap-2">
          <Button
            slate
            faded
            :label="t('RAMON.CONTEUDO.PUBLICAR_AGORA')"
            data-testid="publicar-agora"
            :disabled="ocupado || !tokenIg"
            @click="publicarAgora"
          />
          <Button
            ruby
            faded
            :label="t('RAMON.CONTEUDO.CANCELAR')"
            :disabled="ocupado"
            @click="agir(() => RamonConteudoAPI.cancelarAgendamento(peca.id))"
          />
        </div>
      </div>
      <div
        v-if="podeEditar && peca.status === 'falhou'"
        class="flex flex-col items-start gap-2"
      >
        <label
          v-if="peca.ambigua"
          class="flex items-center gap-2 text-sm text-n-slate-12"
        >
          <input
            v-model="conferido"
            data-testid="conferi-instagram"
            type="checkbox"
          />
          {{ t('RAMON.CONTEUDO.CONFERI') }}
        </label>
        <div class="flex gap-2">
          <Button
            data-testid="tentar-de-novo"
            :label="t('RAMON.CONTEUDO.TENTAR_DE_NOVO')"
            :disabled="ocupado || !tokenIg || (peca.ambigua && !conferido)"
            @click="tentarDeNovo"
          />
          <Button
            data-testid="voltar-prontas"
            slate
            faded
            :label="t('RAMON.CONTEUDO.VOLTAR_PRONTAS')"
            :disabled="ocupado || (peca.ambigua && !conferido)"
            @click="
              agir(() => RamonConteudoAPI.voltarProntas(peca.id, conferido))
            "
          />
        </div>
      </div>
      <div
        v-if="podeEditar && STATUS_ABERTOS.includes(peca.status)"
        :class="SECAO"
        class="flex flex-col gap-2"
      >
        <span class="text-sm text-n-slate-12">
          {{ t('RAMON.CONTEUDO.PUBLICADA_FORA') }}
        </span>
        <label :class="ROTULO" for="peca-link-fora">
          {{ t('RAMON.CONTEUDO.LINK_POST') }}
        </label>
        <div class="flex gap-2">
          <input
            id="peca-link-fora"
            v-model="linkFora"
            data-testid="marcar-publicada-link"
            type="url"
            class="min-w-0 flex-1"
            :class="CAMPO"
            :placeholder="t('RAMON.CONTEUDO.LINK_POST_EXEMPLO')"
          />
          <Button
            data-testid="marcar-publicada"
            class="shrink-0 whitespace-nowrap"
            slate
            faded
            :label="t('RAMON.CONTEUDO.REGISTRAR')"
            :disabled="!linkFora.trim() || ocupado"
            @click="
              agir(() =>
                RamonConteudoAPI.marcarPublicada(peca.id, linkFora.trim())
              )
            "
          />
        </div>
      </div>
      <a
        v-if="peca.permalink"
        :href="peca.permalink"
        target="_blank"
        rel="noopener noreferrer"
        class="self-start text-sm text-n-blue-11 underline"
      >
        {{ t('RAMON.CONTEUDO.VER_NO_INSTAGRAM') }}
      </a>
    </template>
    <div
      v-if="fbVisivel"
      data-testid="peca-facebook"
      :class="SECAO"
      class="flex flex-col gap-2 text-sm text-n-slate-12"
    >
      <label class="flex items-center gap-2">
        <input
          type="checkbox"
          data-testid="fb-caixinha"
          :checked="fb.ativo"
          :disabled="fbTravado"
          @change="fbAlternar"
        />
        {{ t('RAMON.CONTEUDO.FACEBOOK.TAMBEM') }}
      </label>
      <p
        v-if="!fb.conectado"
        data-testid="fb-nao-conectado"
        :class="[AVISO, TOM.amber]"
      >
        {{ t('RAMON.CONTEUDO.FACEBOOK.NAO_CONECTADO') }}
      </p>
      <p
        v-if="fb.status === 'publicando'"
        data-testid="fb-publicando"
        :class="[AVISO, TOM.blue]"
      >
        {{ t('RAMON.CONTEUDO.FACEBOOK.PUBLICANDO') }}
      </p>
      <p
        v-else-if="fb.status === 'publicado'"
        data-testid="fb-no-ar"
        class="flex items-center gap-2"
      >
        {{ t('RAMON.CONTEUDO.FACEBOOK.NO_AR') }}
        <a
          v-if="fb.permalink"
          :href="fb.permalink"
          target="_blank"
          rel="noopener noreferrer"
          class="text-n-blue-11 underline"
        >
          {{ t('RAMON.CONTEUDO.FACEBOOK.VER_POST') }}
        </a>
      </p>
      <div
        v-else-if="fb.status === 'falhou'"
        data-testid="fb-falhou"
        class="flex flex-col items-start gap-2"
      >
        <p :class="[AVISO, TOM.ruby]">
          {{ t('RAMON.CONTEUDO.FACEBOOK.FALHOU', { erro: fb.erro || '' }) }}
        </p>
      </div>
      <Button
        v-if="podeEditar && fb.pode_tentar"
        data-testid="fb-tentar"
        sm
        slate
        faded
        :label="t('RAMON.CONTEUDO.FACEBOOK.TENTAR')"
        :disabled="ocupado"
        @click="fbTentar()"
      />
      <div
        v-if="fbStory?.status"
        data-testid="fb-story"
        class="flex flex-col items-start gap-2"
      >
        <p class="flex items-center gap-2">
          <template v-if="fbStory.status === 'publicando'">
            {{ t('RAMON.CONTEUDO.FACEBOOK.STORY_PUBLICANDO') }}
          </template>
          <template v-else-if="fbStory.status === 'publicado'">
            {{ t('RAMON.CONTEUDO.FACEBOOK.STORY_NO_AR') }}
            <a
              v-if="fbStory.permalink"
              :href="fbStory.permalink"
              target="_blank"
              rel="noopener noreferrer"
              class="text-n-blue-11 underline"
            >
              {{ t('RAMON.CONTEUDO.FACEBOOK.VER_POST') }}
            </a>
          </template>
          <template v-else>
            {{
              t('RAMON.CONTEUDO.FACEBOOK.STORY_FALHOU', {
                erro: fbStory.erro || '',
              })
            }}
          </template>
        </p>
        <Button
          v-if="podeEditar && fbStory.pode_tentar"
          data-testid="fb-story-tentar"
          sm
          slate
          faded
          :label="t('RAMON.CONTEUDO.FACEBOOK.TENTAR')"
          :disabled="ocupado"
          @click="fbTentar(peca.story.id)"
        />
      </div>
    </div>
    <div
      v-if="
        peca.blog_url || peca.blog_pedido_em || (podeEditar && peca.pode_blog)
      "
      data-testid="peca-blog"
      :class="SECAO"
      class="flex flex-wrap items-center gap-2 text-sm text-n-slate-12"
    >
      <a
        v-if="peca.blog_url"
        :href="peca.blog_url"
        target="_blank"
        rel="noopener noreferrer"
        class="text-n-blue-11 underline"
      >
        {{ t('RAMON.CONTEUDO.BLOG.RASCUNHO') }}
      </a>
      <template v-else-if="peca.blog_pedido_em">
        <span>{{ t('RAMON.CONTEUDO.BLOG.PEDIDO') }}</span>
        <Button
          v-if="podeEditar"
          data-testid="blog-cancelar"
          sm
          ruby
          faded
          :label="t('RAMON.CONTEUDO.BLOG.CANCELAR')"
          :disabled="ocupado"
          @click="agir(() => RamonConteudoAPI.cancelarBlog(peca.id))"
        />
      </template>
      <Button
        v-else
        data-testid="blog-pedir"
        sm
        slate
        faded
        icon="i-lucide-file-text"
        :label="t('RAMON.CONTEUDO.BLOG.PEDIR')"
        :disabled="ocupado"
        @click="agir(() => RamonConteudoAPI.pedirBlog(peca.id))"
      />
    </div>
    <ConfirmModal
      v-if="confirmacao"
      :title="confirmacao.titulo"
      :message="confirmacao.mensagem"
      :confirm-label="confirmacao.rotulo"
      confirm-color="blue"
      @confirm="confirmar"
      @cancel="confirmacao = null"
    />
    <slot />
  </aside>
</template>
