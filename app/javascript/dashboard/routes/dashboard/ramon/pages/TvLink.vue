<script setup>
// Resultados → TV (RS-22, decisão 2b): o admin gera ou revoga o link só de leitura que a TV abre sem login.
// O link inteiro aparece uma vez, ao gerar (a conta guarda só o digest); gerar de novo derruba o anterior.
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useAccount } from 'dashboard/composables/useAccount';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import RamonTvLinkAPI from 'dashboard/api/ramonTvLink';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonPageHeader from '../components/RamonPageHeader.vue';
import AvisoFalha from '../components/AvisoFalha.vue';
import ConfirmModal from '../components/ConfirmModal.vue';
import {
  AVISO,
  CAMPO,
  CARTAO,
  ESQUELETO,
  LINK,
  ROTULO,
  TOM,
} from '../helpers/ui';

defineOptions({ name: 'RamonTvLink' });

const { t } = useI18n();
const { accountScopedRoute } = useAccount();
const carregando = ref(true);
const erroCarga = ref(false);
const desde = ref(null);
const url = ref('');
const ocupado = ref(false);
const confirmar = ref(''); // 'gerar' (troca o link) | 'revogar'

const formatarData = iso =>
  new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

const carregar = async () => {
  carregando.value = true;
  erroCarga.value = false;
  try {
    const { data } = await RamonTvLinkAPI.get();
    desde.value = data.desde;
  } catch {
    erroCarga.value = true;
  } finally {
    carregando.value = false;
  }
};

const gerar = async () => {
  confirmar.value = '';
  ocupado.value = true;
  try {
    const { data } = await RamonTvLinkAPI.gerar();
    url.value = data.url;
    desde.value = data.desde;
  } catch {
    useAlert(t('RAMON.TV_LINK.ERRO'));
  } finally {
    ocupado.value = false;
  }
};

const revogar = async () => {
  confirmar.value = '';
  ocupado.value = true;
  try {
    await RamonTvLinkAPI.revogar();
    url.value = '';
    desde.value = null;
    useAlert(t('RAMON.TV_LINK.REVOGADO'));
  } catch {
    useAlert(t('RAMON.TV_LINK.ERRO'));
  } finally {
    ocupado.value = false;
  }
};

// Já tem link: gerar outro derruba o da TV, então confirma antes.
const pedirGerar = () => {
  if (desde.value) confirmar.value = 'gerar';
  else gerar();
};

const copiar = async () => {
  await copyTextToClipboard(url.value);
  useAlert(t('RAMON.TV_LINK.COPIADO'));
};

onMounted(carregar);
</script>

<template>
  <div class="h-full w-full overflow-y-auto bg-n-background p-4 sm:p-8">
    <div class="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <RamonPageHeader
        class="!mb-0"
        :title="t('RAMON.TV_LINK.TITULO')"
        :subtitle="t('RAMON.TV_LINK.SUBTITULO')"
        compact
      >
        <template #actions>
          <router-link
            :to="accountScopedRoute('ramon_tv')"
            data-testid="tv-link-abrir"
            class="text-[13px] font-medium"
            :class="LINK"
          >
            {{ t('RAMON.TV_LINK.ABRIR_AQUI') }}
          </router-link>
        </template>
      </RamonPageHeader>

      <AvisoFalha
        v-if="erroCarga"
        class="self-start"
        :frase="t('RAMON.TV_LINK.ERRO_CARGA')"
        @tentar="carregar"
      />
      <span
        v-else-if="carregando"
        aria-busy="true"
        class="h-32 w-full rounded-xl"
        :class="ESQUELETO"
      />
      <section
        v-else
        data-testid="tv-link"
        :class="CARTAO"
        class="flex flex-col gap-3"
      >
        <p data-testid="tv-link-estado" class="m-0 text-sm text-n-slate-12">
          {{
            desde
              ? t('RAMON.TV_LINK.ATIVO', { data: formatarData(desde) })
              : t('RAMON.TV_LINK.SEM_LINK')
          }}
        </p>
        <label v-if="url" :class="ROTULO">
          {{ t('RAMON.TV_LINK.LINK') }}
          <span class="flex gap-2">
            <input
              data-testid="tv-link-url"
              :value="url"
              readonly
              :class="CAMPO"
              class="flex-1 font-mono text-xs"
              @focus="$event.target.select()"
            />
            <Button
              sm
              faded
              slate
              icon="i-lucide-copy"
              :label="t('RAMON.TV_LINK.COPIAR')"
              @click="copiar"
            />
          </span>
        </label>
        <p v-if="url" :class="[AVISO, TOM.amber]" class="m-0">
          {{ t('RAMON.TV_LINK.SO_AGORA') }}
        </p>
        <p class="m-0 text-xs text-n-slate-10">
          {{ t('RAMON.TV_LINK.AJUDA') }}
        </p>
        <div class="flex flex-wrap gap-2">
          <Button
            data-testid="tv-link-gerar"
            sm
            :label="
              desde ? t('RAMON.TV_LINK.GERAR_NOVO') : t('RAMON.TV_LINK.GERAR')
            "
            :is-loading="ocupado"
            :disabled="ocupado"
            @click="pedirGerar"
          />
          <Button
            v-if="desde"
            data-testid="tv-link-revogar"
            sm
            faded
            ruby
            :label="t('RAMON.TV_LINK.REVOGAR')"
            :disabled="ocupado"
            @click="confirmar = 'revogar'"
          />
        </div>
      </section>
    </div>
    <ConfirmModal
      v-if="confirmar"
      :title="
        confirmar === 'revogar'
          ? t('RAMON.TV_LINK.CONFIRMA_REVOGAR')
          : t('RAMON.TV_LINK.CONFIRMA_GERAR')
      "
      :message="t('RAMON.TV_LINK.CONFIRMA_AVISO')"
      :confirm-label="
        confirmar === 'revogar'
          ? t('RAMON.TV_LINK.REVOGAR')
          : t('RAMON.TV_LINK.GERAR_NOVO')
      "
      @confirm="confirmar === 'revogar' ? revogar() : gerar()"
      @cancel="confirmar = ''"
    />
  </div>
</template>
