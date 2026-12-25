<script setup>
import { computed, nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { vOnClickOutside } from '@vueuse/components';
import Button from 'dashboard/components-next/button/Button.vue';
import AvatarIniciais from '../AvatarIniciais.vue';
import IconeDoGrupo from './IconeDoGrupo.vue';
import {
  motivoDoItem,
  opcoesDeLembrete,
  outrosMotivos,
} from '../../helpers/esteira';
import { navegarMenu } from '../../helpers/navegarMenu';
import {
  ATALHO,
  ITEM_MENU,
  MENU,
  RAIO_BOLHA,
  TEXTO_CORPO,
  TEXTO_DESTAQUE,
  TEXTO_META,
  TEXTO_UI,
  TOQUE_CELULAR,
} from '../../helpers/ui';

// O lead da vez: por que ele está aqui, o que disse por último e o que fazer.
const props = defineProps({
  item: { type: Object, required: true },
  temProxima: { type: Boolean, default: false },
  agindo: { type: Boolean, default: false },
  agora: { type: Number, required: true },
});
const emit = defineEmits(['abrir', 'feito', 'lembrar', 'proxima', 'remarcar']);
const { t } = useI18n();

const motivo = computed(() => motivoDoItem(t, props.item, props.agora));
const apoio = computed(() =>
  [
    props.item.thesis_name || t('RAMON.HOJE.SEM_TESE'),
    props.item.stage_name,
    ...outrosMotivos(t, props.item),
  ]
    .filter(Boolean)
    .join(' · ')
);
// Reunião não se adia (perderia os lembretes e o horário no Google): remarca no painel do lead.
const reuniao = computed(() => props.item.task_kind === 'meeting');
const rotuloAbrir = computed(() => {
  if (props.item.conversation_id) return t('RAMON.HOJE.ABRIR_CONVERSA');
  return t(
    props.item.contact_id
      ? 'RAMON.HOJE.ABRIR_HISTORICO'
      : 'RAMON.HOJE.ABRIR_LEAD'
  );
});

const lembrete = ref(null);
const menuAberto = ref(false);
const opcoes = computed(() => opcoesDeLembrete(new Date(props.agora)));
const alternarLembrete = async () => {
  if (reuniao.value) {
    emit('remarcar');
    return;
  }
  menuAberto.value = !menuAberto.value;
  if (!menuAberto.value) return;
  await nextTick();
  lembrete.value?.querySelector('[role="menuitem"]')?.focus();
};
const aoTeclar = evento => {
  if (evento.key !== 'Escape' || !menuAberto.value) {
    navegarMenu(evento);
    return;
  }
  evento.stopPropagation();
  menuAberto.value = false;
  lembrete.value?.querySelector('button')?.focus();
};
const escolher = opcao => {
  menuAberto.value = false;
  emit('lembrar', opcao);
};
defineExpose({ alternarLembrete, menuAberto });
</script>

<template>
  <section
    data-testid="agora"
    class="ramon-agora rounded-xl border border-solid bg-n-solid-1"
    :class="`ramon-grupo-${item.grupo}`"
    :aria-label="item.name"
  >
    <header
      class="ramon-agora-topo flex min-h-[52px] items-center gap-3 rounded-t-[11px] px-5 py-2"
    >
      <IconeDoGrupo :grupo="item.grupo" />
      <p
        data-testid="agora-motivo"
        class="m-0 min-w-0 flex-1 font-semibold text-n-slate-12"
        :class="TEXTO_UI"
      >
        {{ motivo }}
      </p>
      <Button
        v-if="temProxima"
        data-testid="agora-proxima"
        :class="TOQUE_CELULAR"
        sm
        ghost
        slate
        @click="emit('proxima')"
      >
        {{ t('RAMON.HOJE.PROXIMA') }}
        <kbd :class="ATALHO" class="hidden md:inline">
          {{ t('RAMON.HOJE.TECLA.PROXIMA') }}
        </kbd>
      </Button>
    </header>
    <div class="flex flex-col gap-4 p-5">
      <div class="flex items-center gap-4">
        <AvatarIniciais :nome="item.name" :tamanho="56" forte />
        <div class="min-w-0">
          <h2 class="m-0 text-n-slate-12" :class="TEXTO_DESTAQUE">
            {{ item.name }}
          </h2>
          <p
            data-testid="agora-apoio"
            class="m-0 text-n-slate-11"
            :class="TEXTO_UI"
          >
            {{ apoio }}
          </p>
        </div>
      </div>
      <div v-if="item.last_message?.content" data-testid="agora-mensagem">
        <p
          class="m-0 w-fit max-w-[60ch] whitespace-pre-line break-words border border-solid border-n-weak px-4 py-2.5 text-n-slate-12"
          :class="[
            RAIO_BOLHA,
            TEXTO_CORPO,
            item.last_message.incoming ? 'rounded-ss-md' : 'bg-n-sunken',
          ]"
        >
          <span
            v-if="!item.last_message.incoming"
            class="block text-n-slate-11"
            :class="TEXTO_META"
          >
            {{ t('RAMON.HOJE.NOSSA_MENSAGEM') }}
          </span>
          {{ item.last_message.content }}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <Button
          data-testid="agora-abrir"
          :class="TOQUE_CELULAR"
          icon="i-lucide-message-square"
          @click="emit('abrir')"
        >
          {{ rotuloAbrir }}
          <kbd :class="ATALHO" class="hidden md:inline">
            {{ t('RAMON.HOJE.TECLA.ABRIR') }}
          </kbd>
        </Button>
        <Button
          data-testid="agora-feito"
          :class="TOQUE_CELULAR"
          outline
          slate
          icon="i-lucide-check"
          :disabled="agindo"
          @click="emit('feito')"
        >
          {{ t('RAMON.HOJE.FEITO') }}
          <kbd :class="ATALHO" class="hidden md:inline">
            {{ t('RAMON.HOJE.TECLA.FEITO') }}
          </kbd>
        </Button>
        <div
          ref="lembrete"
          v-on-click-outside="() => (menuAberto = false)"
          class="relative"
          @keydown="aoTeclar"
        >
          <Button
            data-testid="agora-lembrar"
            :class="TOQUE_CELULAR"
            outline
            slate
            :icon="reuniao ? 'i-lucide-calendar-sync' : 'i-lucide-clock'"
            :disabled="agindo"
            :aria-haspopup="reuniao ? undefined : 'menu'"
            :aria-expanded="reuniao ? undefined : menuAberto"
            @click="alternarLembrete"
          >
            {{ t(reuniao ? 'RAMON.HOJE.REMARCAR' : 'RAMON.HOJE.LEMBRAR') }}
            <kbd :class="ATALHO" class="hidden md:inline">
              {{ t('RAMON.HOJE.TECLA.LEMBRAR') }}
            </kbd>
          </Button>
          <div
            v-if="menuAberto"
            data-testid="lembrete-menu"
            class="absolute start-0 top-full mt-1 w-64"
            :class="MENU"
          >
            <div role="menu" :aria-label="t('RAMON.HOJE.LEMBRAR')">
              <button
                v-for="opcao in opcoes"
                :key="opcao.nome"
                type="button"
                role="menuitem"
                :data-testid="`lembrete-${opcao.nome}`"
                class="justify-between"
                :class="[ITEM_MENU, TOQUE_CELULAR]"
                @click="escolher(opcao)"
              >
                {{ t(`RAMON.HOJE.LEMBRETE.${opcao.nome}`) }}
                <span class="text-n-slate-11" :class="TEXTO_META">
                  {{ opcao.rotulo }}
                </span>
              </button>
            </div>
            <p class="m-0 px-2 py-1.5 text-n-slate-11" :class="TEXTO_META">
              {{ t('RAMON.HOJE.LEMBRETE.AJUDA') }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
