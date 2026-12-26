<script setup>
// Um compromisso da Agenda: ícone do tipo + hora, quem, assunto, aviso e responsável. O mesmo cartão
// na semana e na lista dos vencidos (em pé) e no dia (`largo`, deitado).
// Do hub e aberto = botão que abre as ações; do Google ou já feito = linha fixa, sem hover.
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AvatarIniciais from '../AvatarIniciais.vue';
import IconeCheio from '../IconeCheio.vue';
import {
  TIPOS,
  assuntoDe,
  sinalDoCompromisso,
  tipoDoCompromisso,
} from '../../helpers/agenda';
import {
  CHIP,
  FOCO_ANEL,
  LINHA,
  LINHA_FIXA,
  LINK,
  TEXTO_META,
  TEXTO_UI,
  TOM,
  textoFeito,
} from '../../helpers/ui';

const props = defineProps({
  task: { type: Object, required: true },
  agora: { type: Number, required: true },
  responsavel: { type: String, default: '' },
  hora: { type: String, required: true },
  largo: { type: Boolean, default: false },
  // na lista dos vencidos a própria lista já diz
  semAviso: { type: Boolean, default: false },
});
const emit = defineEmits(['abrir']);
const { t } = useI18n();

const SINAIS = {
  vencida: { tom: TOM.ruby, icone: 'i-lucide-triangle-alert' },
  agora: { tom: TOM.blue, icone: 'i-lucide-clock' },
  breve: { tom: TOM.blue, icone: 'i-lucide-clock' },
};

const tipo = computed(() => tipoDoCompromisso(props.task));
const nomeDoTipo = computed(() =>
  t(`RAMON.AGENDA.TIPO.${tipo.value.toUpperCase()}`)
);
const fixo = computed(() => !!props.task.google || !!props.task.completed_at);
const nome = computed(() => props.task.lead_name || props.task.title);
const assunto = computed(() =>
  props.task.lead_name ? assuntoDe(props.task) : ''
);
const sinal = computed(() =>
  props.semAviso ? null : sinalDoCompromisso(props.task, props.agora)
);
const textoDoSinal = computed(() => {
  if (sinal.value.tipo === 'vencida') return t('RAMON.AGENDA.OVERDUE');
  if (sinal.value.tipo === 'agora') return t('RAMON.AGENDA.AGORA');
  return t('RAMON.AGENDA.EM_MINUTOS', { min: sinal.value.minutos });
});
// O link da chamada só interessa na hora dela; antes disso está na janela do compromisso.
const temMeet = computed(
  () =>
    tipo.value === 'video' &&
    props.task.meet_url &&
    ['agora', 'breve'].includes(sinal.value?.tipo)
);
const abrirMeet = () => window.open(props.task.meet_url, '_blank', 'noopener');
</script>

<template>
  <component
    :is="fixo ? 'div' : 'button'"
    :type="fixo ? undefined : 'button'"
    :data-testid="fixo ? 'agenda-item' : 'agenda-task'"
    class="flex !py-2.5"
    :class="[
      fixo ? LINHA_FIXA : [LINHA, FOCO_ANEL],
      largo ? 'items-center gap-3' : 'flex-col items-start gap-1.5',
    ]"
    @click="!fixo && emit('abrir', task.id)"
  >
    <span
      class="flex shrink-0 items-center gap-2"
      :class="largo && 'min-w-[88px]'"
    >
      <IconeCheio
        v-if="TIPOS[tipo].cor"
        class="!size-6"
        :title="nomeDoTipo"
        :cor="TIPOS[tipo].cor"
        :icone="TIPOS[tipo].icone"
      />
      <span
        v-else
        aria-hidden="true"
        :title="nomeDoTipo"
        class="grid size-6 shrink-0 place-items-center rounded-lg bg-n-alpha-2 text-n-slate-11"
      >
        <span class="size-4" :class="TIPOS[tipo].icone" />
      </span>
      <span class="sr-only">{{ nomeDoTipo }}</span>
      <span
        class="font-mono tabular-nums"
        :class="[
          TEXTO_UI,
          task.completed_at ? 'text-n-slate-10' : 'text-n-slate-12',
        ]"
      >
        {{ hora }}
      </span>
    </span>
    <span
      class="flex min-w-0 flex-col gap-1"
      :class="largo ? 'flex-1' : 'w-full'"
    >
      <span
        data-testid="agenda-titulo"
        class="break-words font-medium line-clamp-2"
        :class="[
          TEXTO_UI,
          textoFeito(task.completed_at),
          task.completed_at && 'line-through',
        ]"
      >
        {{ nome }}
      </span>
      <span
        v-if="assunto"
        data-testid="agenda-assunto"
        :title="assunto"
        class="break-words line-clamp-3"
        :class="[
          TEXTO_META,
          task.completed_at ? 'text-n-slate-10' : 'text-n-slate-11',
        ]"
      >
        {{ assunto }}
      </span>
      <a
        v-if="task.google && task.link"
        :href="task.link"
        target="_blank"
        rel="noopener noreferrer"
        data-testid="agenda-google-link"
        class="self-start"
        :class="[LINK, TEXTO_META]"
      >
        {{ t('RAMON.AGENDA.COMPROMISSO.ABRIR_GOOGLE') }}
      </a>
    </span>
    <span v-if="sinal" class="flex shrink-0 flex-wrap items-center gap-1">
      <span
        :data-testid="`agenda-sinal-${sinal.tipo}`"
        class="whitespace-nowrap"
        :class="[CHIP, SINAIS[sinal.tipo].tom]"
      >
        <span class="size-3 shrink-0" :class="SINAIS[sinal.tipo].icone" />
        {{ textoDoSinal }}
      </span>
      <span
        v-if="temMeet"
        class="cursor-pointer"
        :class="[CHIP, TOM.blue, FOCO_ANEL]"
        role="link"
        tabindex="0"
        data-testid="agenda-meet"
        @click.stop="abrirMeet"
        @keydown.enter.stop.prevent="abrirMeet"
      >
        {{ t('RAMON.AGENDA.MEET') }}
      </span>
    </span>
    <span
      v-if="responsavel && !task.completed_at"
      data-testid="agenda-responsavel"
      class="inline-flex shrink-0 items-center gap-1.5 text-n-slate-11"
      :class="TEXTO_META"
    >
      <AvatarIniciais :nome="responsavel" :tamanho="16" />
      {{ responsavel.split(' ')[0] }}
    </span>
  </component>
</template>
