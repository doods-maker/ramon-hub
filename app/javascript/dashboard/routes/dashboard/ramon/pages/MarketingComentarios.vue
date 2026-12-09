<script setup>
// Comentários do Instagram: responder em público, mandar no Direct, esconder, e as
// regras de resposta automática no Direct (só disparam com a chave geral ligada).
import { computed, onMounted, ref, watch } from 'vue';
import { useUltimoPedido } from '../composables/useUltimoPedido';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonIgComentariosAPI from 'dashboard/api/ramonIgComentarios';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import ConfirmModal from '../components/ConfirmModal.vue';
import {
  AVISO,
  CAMPO,
  CARTAO,
  CHIP,
  ROTULO,
  TEXTAREA,
  TOM,
} from '../helpers/ui';
import { mensagemErro } from '../helpers/erro';

defineOptions({ name: 'RamonMarketingComentarios' });

const { t } = useI18n();

const filtro = ref('sem_resposta');
const comentarios = ref([]);
const semResposta = ref(0);
const dmAuto = ref(false);
const conectado = ref(true);
const regras = ref([]);
const hasError = ref(false);
// Caixa fechada até escolher o destino: id do comentário -> 'publica' | 'direct'.
const modo = ref({});
// Texto por comentário E destino: o que foi escrito para o Direct não vira resposta pública.
const textos = ref({}); // "id:destino" -> texto digitado
const enviando = ref({}); // id -> true enquanto uma ação roda
const novaRegra = ref({ palavra: '', texto: '' });

const arroba = c => `@${c.autor}`;
const quando = iso =>
  iso
    ? new Date(iso).toLocaleString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : '';
const chave = c => `${c.id}:${modo.value[c.id]}`;
const texto = c => (textos.value[chave(c)] || '').trim();
const abrirCaixa = (c, destino) => {
  modo.value = { ...modo.value, [c.id]: destino };
};
const fecharCaixa = c => {
  modo.value = { ...modo.value, [c.id]: null };
};
const livre = c => !!texto(c) && !enviando.value[c.id];

const pedidos = useUltimoPedido();
const carregar = async () => {
  const vale = pedidos.novo();
  hasError.value = false;
  try {
    const { data } = await RamonIgComentariosAPI.listar(filtro.value);
    if (!vale()) return;
    comentarios.value = data.comentarios;
    semResposta.value = data.sem_resposta;
    dmAuto.value = !!data.dm_auto;
    conectado.value = !!data.conectado;
    regras.value = data.regras;
  } catch {
    if (!vale()) return;
    hasError.value = true;
  }
};

// Só o contador volta do servidor: a lista na tela não pula depois de uma ação.
const atualizarContador = async () => {
  try {
    const { data } = await RamonIgComentariosAPI.listar(filtro.value);
    semResposta.value = data.sem_resposta;
  } catch {
    // contador velho até a próxima carga
  }
};

// Troca o comentário pelo JSON devolvido e atualiza o contador.
const agir = async (c, acao, limpar) => {
  enviando.value = { ...enviando.value, [c.id]: true };
  try {
    const { data } = await acao();
    comentarios.value = comentarios.value.map(x => (x.id === c.id ? data : x));
    if (limpar) {
      textos.value = { ...textos.value, [limpar]: '' };
      fecharCaixa(c);
    }
    atualizarContador();
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.MARKETING.COMENTARIOS.ERRO_ACAO')));
  } finally {
    enviando.value = { ...enviando.value, [c.id]: false };
  }
};
// Sai para o público ou para a pessoa: confirma mostrando o texto e o destino.
const aConfirmar = ref(null); // { c, destino, texto }
const pedirEnvio = c => {
  aConfirmar.value = { c, destino: modo.value[c.id], texto: texto(c) };
};
// Método da API por destino (chamado nela: usa this.url).
const ENVIO = { publica: 'responder', direct: 'direct' };
const enviar = () => {
  const { c, destino, texto: conteudo } = aConfirmar.value;
  aConfirmar.value = null;
  agir(
    c,
    () => RamonIgComentariosAPI[ENVIO[destino]](c.id, conteudo),
    `${c.id}:${destino}`
  );
};
const esconder = c =>
  agir(c, () => RamonIgComentariosAPI.esconder(c.id, !c.escondido));

const rodarRegra = async acao => {
  try {
    await acao();
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.MARKETING.COMENTARIOS.REGRAS.ERRO')));
  }
};
const adicionarRegra = () =>
  rodarRegra(async () => {
    const { data } = await RamonIgComentariosAPI.criarRegra({
      palavra: novaRegra.value.palavra.trim(),
      texto: novaRegra.value.texto.trim(),
    });
    regras.value = [...regras.value, data];
    novaRegra.value = { palavra: '', texto: '' };
  });
// Recusou: a caixinha volta ao que o servidor tem (o :checked não repinta sozinho).
const alternarRegra = async (r, evento) => {
  try {
    const { data } = await RamonIgComentariosAPI.atualizarRegra(r.id, {
      ativa: !r.ativa,
    });
    regras.value = regras.value.map(x => (x.id === r.id ? data : x));
  } catch (e) {
    evento.target.checked = r.ativa;
    useAlert(mensagemErro(e, t('RAMON.MARKETING.COMENTARIOS.REGRAS.ERRO')));
  }
};
// Apagar leva junto o texto aprovado da DM: confirma antes.
const apagando = ref(null);
const apagarRegra = () => {
  const r = apagando.value;
  apagando.value = null;
  rodarRegra(async () => {
    await RamonIgComentariosAPI.apagarRegra(r.id);
    regras.value = regras.value.filter(x => x.id !== r.id);
  });
};
const regraValida = computed(
  () => !!novaRegra.value.palavra.trim() && !!novaRegra.value.texto.trim()
);

watch(filtro, carregar);
onMounted(carregar);
</script>

<template>
  <div
    class="flex h-full w-full flex-col gap-4 overflow-y-auto bg-n-background p-4 sm:p-8"
  >
    <RamonPageHeader
      class="!mb-0"
      :title="t('RAMON.MARKETING.COMENTARIOS.TITLE')"
    />

    <p v-if="hasError" :class="[AVISO, TOM.ruby]" class="self-start">
      {{ t('RAMON.MARKETING.COMENTARIOS.ERRO') }}
    </p>
    <p
      v-if="!conectado"
      data-testid="aviso-desconectado"
      :class="[AVISO, TOM.amber]"
    >
      {{ t('RAMON.MARKETING.COMENTARIOS.DESCONECTADO') }}
    </p>

    <div class="flex flex-wrap items-center gap-3">
      <span
        data-testid="contador"
        :class="[CHIP, semResposta ? TOM.amber : TOM.slate]"
      >
        {{ t('RAMON.MARKETING.COMENTARIOS.SEM_RESPOSTA', { n: semResposta }) }}
      </span>
      <Button
        data-testid="filtro-sem"
        sm
        :slate="filtro !== 'sem_resposta'"
        :blue="filtro === 'sem_resposta'"
        :label="t('RAMON.MARKETING.COMENTARIOS.FILTRO_SEM')"
        @click="filtro = 'sem_resposta'"
      />
      <Button
        data-testid="filtro-todos"
        sm
        :slate="filtro !== 'todos'"
        :blue="filtro === 'todos'"
        :label="t('RAMON.MARKETING.COMENTARIOS.FILTRO_TODOS')"
        @click="filtro = 'todos'"
      />
    </div>

    <p v-if="!comentarios.length" class="text-sm text-n-slate-10">
      {{ t('RAMON.MARKETING.COMENTARIOS.VAZIO') }}
    </p>
    <article
      v-for="c in comentarios"
      :key="c.id"
      data-testid="comentario"
      :class="CARTAO"
      class="flex gap-3"
    >
      <a
        v-if="c.media_capa"
        :href="c.media_permalink"
        target="_blank"
        rel="noopener noreferrer"
        class="shrink-0"
        :title="t('RAMON.MARKETING.COMENTARIOS.VER_POST')"
      >
        <img
          :src="c.media_capa"
          :alt="t('RAMON.MARKETING.COMENTARIOS.VER_POST')"
          class="size-16 rounded-md object-cover"
        />
      </a>
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <div class="flex flex-wrap items-center gap-2 text-xs text-n-slate-10">
          <span class="font-medium text-n-slate-12">{{ arroba(c) }}</span>
          <span class="font-mono tabular-nums">{{
            quando(c.comentado_em)
          }}</span>
          <span v-if="c.escondido" :class="[CHIP, TOM.slate]">
            {{ t('RAMON.MARKETING.COMENTARIOS.ESCONDIDO') }}
          </span>
          <span v-if="c.resposta" :class="[CHIP, TOM.teal]">
            {{ t('RAMON.MARKETING.COMENTARIOS.RESPONDIDO') }}
          </span>
          <span v-if="c.dm_texto" :class="[CHIP, TOM.blue]">
            {{ t('RAMON.MARKETING.COMENTARIOS.DIRECT_ENVIADO') }}
          </span>
        </div>
        <p class="whitespace-pre-line text-sm text-n-slate-12">{{ c.texto }}</p>
        <p
          v-if="c.resposta"
          data-testid="resposta"
          class="text-sm text-n-slate-11"
        >
          {{ c.resposta }}
        </p>
        <p
          v-if="c.dm_texto"
          data-testid="dm-texto"
          class="text-sm text-n-slate-11"
        >
          {{ c.dm_texto }}
        </p>
        <div
          v-if="!modo[c.id]"
          class="flex flex-wrap items-center gap-2"
          data-testid="acoes"
        >
          <Button
            v-if="!c.resposta"
            data-testid="abrir-publica"
            faded
            slate
            sm
            icon="i-lucide-globe"
            :label="t('RAMON.MARKETING.COMENTARIOS.RESPOSTA_PUBLICA')"
            @click="abrirCaixa(c, 'publica')"
          />
          <Button
            v-if="c.pode_dm"
            data-testid="abrir-direct"
            faded
            slate
            sm
            icon="i-lucide-send"
            :label="t('RAMON.MARKETING.COMENTARIOS.MENSAGEM_DIRECT')"
            @click="abrirCaixa(c, 'direct')"
          />
          <Button
            data-testid="esconder"
            ghost
            slate
            sm
            :disabled="!!enviando[c.id]"
            :label="
              c.escondido
                ? t('RAMON.MARKETING.COMENTARIOS.MOSTRAR')
                : t('RAMON.MARKETING.COMENTARIOS.ESCONDER')
            "
            @click="esconder(c)"
          />
        </div>
        <div v-else class="flex flex-col gap-2" data-testid="caixa">
          <label :class="ROTULO" data-testid="rotulo-texto">
            {{
              modo[c.id] === 'publica'
                ? t('RAMON.MARKETING.COMENTARIOS.RESPOSTA_PUBLICA')
                : t('RAMON.MARKETING.COMENTARIOS.MENSAGEM_DIRECT')
            }}
            <textarea
              v-model="textos[chave(c)]"
              data-testid="texto"
              rows="2"
              :class="TEXTAREA"
            />
          </label>
          <p v-if="modo[c.id] === 'direct'" class="text-xs text-n-slate-10">
            {{ t('RAMON.MARKETING.COMENTARIOS.DICA_DIRECT') }}
          </p>
          <div class="flex flex-wrap items-center gap-2">
            <Button
              data-testid="enviar"
              blue
              sm
              :disabled="!livre(c)"
              :is-loading="!!enviando[c.id]"
              :label="
                modo[c.id] === 'publica'
                  ? t('RAMON.MARKETING.COMENTARIOS.PUBLICAR')
                  : t('RAMON.MARKETING.COMENTARIOS.ENVIAR_DIRECT')
              "
              @click="pedirEnvio(c)"
            />
            <Button
              data-testid="fechar-caixa"
              ghost
              slate
              sm
              :disabled="!!enviando[c.id]"
              :label="t('RAMON.MODAL.CANCEL')"
              @click="fecharCaixa(c)"
            />
          </div>
        </div>
      </div>
    </article>

    <section :class="CARTAO" class="flex flex-col gap-3">
      <h2 class="text-base font-medium text-n-slate-12">
        {{ t('RAMON.MARKETING.COMENTARIOS.REGRAS.TITLE') }}
      </h2>
      <p v-if="!dmAuto" data-testid="aviso-dm-auto" :class="[AVISO, TOM.amber]">
        {{ t('RAMON.MARKETING.COMENTARIOS.REGRAS.DESLIGADO') }}
      </p>
      <p class="text-xs text-n-slate-10">
        {{ t('RAMON.MARKETING.COMENTARIOS.REGRAS.DICA_ATIVA') }}
      </p>
      <p v-if="!regras.length" class="text-sm text-n-slate-10">
        {{ t('RAMON.MARKETING.COMENTARIOS.REGRAS.VAZIO') }}
      </p>
      <div
        v-for="r in regras"
        :key="r.id"
        data-testid="regra"
        class="flex flex-wrap items-center gap-3 rounded-md border border-n-weak p-3 text-sm"
      >
        <span class="font-medium text-n-slate-12">{{ r.palavra }}</span>
        <span class="min-w-0 flex-1 text-n-slate-11">{{ r.texto }}</span>
        <label class="flex items-center gap-2 text-xs text-n-slate-11">
          <input
            type="checkbox"
            data-testid="regra-ativa"
            :checked="r.ativa"
            @change="alternarRegra(r, $event)"
          />
          {{ t('RAMON.MARKETING.COMENTARIOS.REGRAS.ATIVA') }}
        </label>
        <Button
          data-testid="regra-apagar"
          ghost
          ruby
          sm
          :label="t('RAMON.MARKETING.COMENTARIOS.REGRAS.APAGAR')"
          @click="apagando = r"
        />
      </div>
      <div class="flex flex-col gap-2">
        <label :class="ROTULO">
          {{ t('RAMON.MARKETING.COMENTARIOS.REGRAS.PALAVRA') }}
          <input
            v-model="novaRegra.palavra"
            data-testid="nova-palavra"
            :class="CAMPO"
          />
        </label>
        <label :class="ROTULO">
          {{ t('RAMON.MARKETING.COMENTARIOS.REGRAS.TEXTO') }}
          <textarea
            v-model="novaRegra.texto"
            data-testid="nova-texto"
            rows="2"
            :class="TEXTAREA"
          />
        </label>
        <Button
          data-testid="nova-regra"
          blue
          sm
          class="self-start"
          :disabled="!regraValida"
          :label="t('RAMON.MARKETING.COMENTARIOS.REGRAS.ADICIONAR')"
          @click="adicionarRegra"
        />
      </div>
    </section>

    <ConfirmModal
      v-if="aConfirmar"
      :title="
        aConfirmar.destino === 'publica'
          ? t('RAMON.MARKETING.COMENTARIOS.CONFIRMA_PUBLICA_TITULO')
          : t('RAMON.MARKETING.COMENTARIOS.CONFIRMA_DIRECT_TITULO')
      "
      :message="
        aConfirmar.destino === 'publica'
          ? t('RAMON.MARKETING.COMENTARIOS.CONFIRMA_PUBLICA_TEXTO', {
              autor: arroba(aConfirmar.c),
            })
          : t('RAMON.MARKETING.COMENTARIOS.CONFIRMA_DIRECT_TEXTO', {
              autor: arroba(aConfirmar.c),
            })
      "
      :confirm-label="
        aConfirmar.destino === 'publica'
          ? t('RAMON.MARKETING.COMENTARIOS.PUBLICAR')
          : t('RAMON.MARKETING.COMENTARIOS.ENVIAR_DIRECT')
      "
      confirm-color="blue"
      @confirm="enviar"
      @cancel="aConfirmar = null"
    >
      <p
        data-testid="confirma-texto"
        class="whitespace-pre-line border-s-2 border-n-weak ps-3 text-sm text-n-slate-12"
      >
        {{ aConfirmar.texto }}
      </p>
    </ConfirmModal>
    <ConfirmModal
      v-if="apagando"
      :title="
        t('RAMON.MARKETING.COMENTARIOS.REGRAS.APAGAR_TITULO', {
          palavra: apagando.palavra,
        })
      "
      :message="t('RAMON.MARKETING.COMENTARIOS.REGRAS.APAGAR_TEXTO')"
      :confirm-label="t('RAMON.MARKETING.COMENTARIOS.REGRAS.APAGAR')"
      @confirm="apagarRegra"
      @cancel="apagando = null"
    />
  </div>
</template>
