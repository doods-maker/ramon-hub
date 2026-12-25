<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useMapGetter, useStore } from 'dashboard/composables/store';
import { useAlert } from 'dashboard/composables';
import { useAssistantSettings } from './useAssistantSettings';
import Button from 'dashboard/components-next/button/Button.vue';
import SettingsPageLayout from 'dashboard/components-next/captain/pageComponents/assistant/settings/SettingsPageLayout.vue';
import AssistantBasicSettingsForm from 'dashboard/components-next/captain/pageComponents/assistant/settings/AssistantBasicSettingsForm.vue';
import DeleteDialog from 'dashboard/components-next/captain/pageComponents/DeleteDialog.vue';
// FORK(ramon): passo a passo, texto final e zona de risco
import Policy from 'dashboard/components/policy.vue';
import TextoFinal from 'dashboard/components-next/captain/pageComponents/assistant/settings/TextoFinal.vue';
import PassoAPasso from 'dashboard/components-next/captain/pageComponents/assistant/settings/PassoAPasso.vue';
import {
  CAMPO,
  CARTAO_STATUS,
  FILETE,
} from 'dashboard/routes/dashboard/ramon/helpers/ui';
import { usePublicoDoAssistente } from './usePublicoDoAssistente';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const { assistantId, assistant, updateAssistant } = useAssistantSettings();

const publico = usePublicoDoAssistente(assistantId);

// I-CF5: excluir só depois de digitar o nome exato (zona de risco recolhida, só administrador).
const confirmaNome = ref('');
watch(assistantId, () => {
  confirmaNome.value = '';
});
const podeExcluir = computed(
  () =>
    !!assistant.value?.name &&
    confirmaNome.value.trim() === assistant.value.name
);

// I-CF6
const textoFinalAberto = ref(false);

const deleteAssistantDialog = ref(null);
const assistants = useMapGetter('captainAssistants/getRecords');
const store = useStore();

const handleAvatarUpload = async ({ file, url }) => {
  URL.revokeObjectURL(url);
  try {
    await store.dispatch('captainAssistants/uploadAvatar', {
      id: assistantId.value,
      file,
    });
    useAlert(t('CAPTAIN.ASSISTANTS.FORM.AVATAR.UPLOAD_SUCCESS'));
  } catch (error) {
    useAlert(
      error?.message || t('CAPTAIN.ASSISTANTS.FORM.AVATAR.UPLOAD_ERROR')
    );
  }
};

const handleAvatarDelete = async () => {
  try {
    await store.dispatch('captainAssistants/deleteAvatar', assistantId.value);
    useAlert(t('CAPTAIN.ASSISTANTS.FORM.AVATAR.DELETE_SUCCESS'));
  } catch (error) {
    useAlert(
      error?.message || t('CAPTAIN.ASSISTANTS.FORM.AVATAR.DELETE_ERROR')
    );
  }
};

const handleDelete = () => {
  deleteAssistantDialog.value.dialogRef.open();
};

const handleDeleteSuccess = () => {
  // Get remaining assistants after deletion
  const remainingAssistants = assistants.value.filter(
    a => a.id !== assistantId.value
  );

  if (remainingAssistants.length > 0) {
    // Navigate to the first available assistant's settings
    const nextAssistant = remainingAssistants[0];
    router.push({
      name: 'captain_assistants_settings_index',
      params: {
        accountId: route.params.accountId,
        assistantId: nextAssistant.id,
      },
    });
  } else {
    // No assistants left, redirect to create assistant page
    router.push({
      name: 'captain_assistants_create_index',
      params: { accountId: route.params.accountId },
    });
  }
};
</script>

<template>
  <SettingsPageLayout
    :heading="t('CAPTAIN.ASSISTANTS.SETTINGS.BASIC_SETTINGS.TITLE')"
    :description="t('CAPTAIN.ASSISTANTS.SETTINGS.BASIC_SETTINGS.DESCRIPTION')"
  >
    <AssistantBasicSettingsForm
      :assistant="assistant"
      :publico="publico"
      @submit="updateAssistant"
      @upload-avatar="handleAvatarUpload"
      @delete-avatar="handleAvatarDelete"
    />
    <Button
      variant="link"
      size="sm"
      icon="i-lucide-file-text"
      class="self-start"
      data-testid="ver-texto-final"
      :label="t('INTEL.CONFIG.TEXTO_FINAL')"
      @click="textoFinalAberto = true"
    />
    <span class="w-full h-px mt-2 bg-n-weak" />
    <Policy :permissions="['administrator']">
      <PassoAPasso :key="assistantId" :assistant-id="assistantId" />
    </Policy>
    <Policy :permissions="['administrator']">
      <details
        data-testid="zona-de-risco"
        :class="[CARTAO_STATUS, FILETE.ruby]"
      >
        <summary class="text-sm font-medium cursor-pointer text-n-ruby-11">
          {{ t('INTEL.CONFIG.ZONA_RISCO') }}
        </summary>
        <p class="mt-2 text-sm text-n-slate-11">
          {{ t('CAPTAIN.ASSISTANTS.SETTINGS.DELETE.DESCRIPTION') }}
        </p>
        <input
          v-model="confirmaNome"
          data-testid="zona-de-risco-nome"
          class="mt-3"
          :class="CAMPO"
          :placeholder="
            t('INTEL.CONFIG.DIGITE_NOME', { nome: assistant?.name })
          "
        />
        <Button
          data-testid="zona-de-risco-excluir"
          class="mt-3 max-w-56 !w-fit"
          color="ruby"
          size="sm"
          :disabled="!podeExcluir"
          :label="
            t('CAPTAIN.ASSISTANTS.SETTINGS.DELETE.BUTTON_TEXT', {
              assistantName: assistant?.name,
            })
          "
          @click="handleDelete"
        />
      </details>
    </Policy>
    <TextoFinal
      v-if="textoFinalAberto"
      :assistant-id="assistantId"
      @fechar="textoFinalAberto = false"
    />
    <DeleteDialog
      v-if="assistant"
      ref="deleteAssistantDialog"
      :entity="assistant"
      type="Assistants"
      translation-key="ASSISTANTS"
      @delete-success="handleDeleteSuccess"
    />
  </SettingsPageLayout>
</template>
