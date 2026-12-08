<script setup>
// Teses do conteúdo: a lista (nome, foco, peso, ativa) que a varredura semanal segue.
// Soma dos pesos ativos diferente de 100 só avisa; nunca bloqueia.
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import Button from 'dashboard/components-next/button/Button.vue';
import RamonConteudoTesesAPI from 'dashboard/api/ramonConteudoTeses';
import ConfirmModal from '../ConfirmModal.vue';
import { AVISO, CAMPO, CARTAO, ROTULO, TOM } from '../../helpers/ui';
import { mensagemErro } from '../../helpers/erro';

defineOptions({ name: 'RamonTesesConteudo' });

const { t } = useI18n();
const teses = ref([]);
const podeEditar = ref(false);
const nova = ref({ nome: '', foco: '', peso: 0 });
const removendo = ref(null);

const soma = computed(() =>
  teses.value
    .filter(x => x.ativa)
    .reduce((s, x) => s + (Number(x.peso) || 0), 0)
);

const carregar = async () => {
  const { data } = await RamonConteudoTesesAPI.lista();
  teses.value = data.payload.map(x => ({ ...x }));
  podeEditar.value = !!data.pode_editar;
};
const rodar = async acao => {
  try {
    await acao();
  } catch (e) {
    useAlert(mensagemErro(e, t('RAMON.TEMAS.ERRO')));
    // ponytail: recarrega para desfazer o que foi digitado e o servidor recusou
    carregar().catch(() => {});
  }
};
const salvar = (x, campos) =>
  rodar(() => RamonConteudoTesesAPI.atualizar(x.id, campos));
const adicionar = () =>
  rodar(async () => {
    const { nome, foco, peso } = nova.value;
    await RamonConteudoTesesAPI.criar({ nome, foco, peso: Number(peso) || 0 });
    nova.value = { nome: '', foco: '', peso: 0 };
    await carregar();
  });
const confirmarRemocao = () => {
  const x = removendo.value;
  removendo.value = null;
  rodar(async () => {
    await RamonConteudoTesesAPI.remover(x.id);
    await carregar();
  });
};

onMounted(() => rodar(carregar));
</script>

<template>
  <section :class="CARTAO" class="flex flex-col gap-3">
    <div class="flex flex-col gap-1">
      <h2 class="text-base font-medium text-n-slate-12">
        {{ t('RAMON.TEMAS.TESES.TITULO') }}
      </h2>
      <p class="text-sm text-n-slate-10">{{ t('RAMON.TEMAS.TESES.AJUDA') }}</p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <span
        data-testid="teses-soma"
        class="text-sm font-medium text-n-slate-12 tabular-nums"
      >
        {{ t('RAMON.TEMAS.TESES.SOMA', { soma }) }}
      </span>
      <span
        v-if="soma !== 100"
        data-testid="teses-soma-aviso"
        :class="[AVISO, TOM.amber]"
      >
        {{ t('RAMON.TEMAS.TESES.SOMA_AVISO') }}
      </span>
    </div>

    <div v-if="podeEditar" class="flex flex-wrap items-end gap-2">
      <label :class="ROTULO">
        {{ t('RAMON.TEMAS.TESES.NOME') }}
        <input v-model="nova.nome" data-testid="nova-nome" :class="CAMPO" />
      </label>
      <label :class="ROTULO" class="flex-1">
        {{ t('RAMON.TEMAS.TESES.FOCO') }}
        <input v-model="nova.foco" data-testid="nova-foco" :class="CAMPO" />
      </label>
      <label :class="ROTULO">
        {{ t('RAMON.TEMAS.TESES.PESO') }}
        <input
          v-model.number="nova.peso"
          type="number"
          min="0"
          max="100"
          data-testid="nova-peso"
          :class="CAMPO"
          class="!w-20"
        />
      </label>
      <Button
        data-testid="tese-adicionar"
        blue
        :disabled="!nova.nome.trim()"
        :label="t('RAMON.TEMAS.TESES.ADICIONAR')"
        @click="adicionar"
      />
    </div>

    <p v-if="!teses.length" class="text-sm text-n-slate-10">
      {{ t('RAMON.TEMAS.TESES.VAZIO') }}
    </p>
    <div
      v-for="x in teses"
      :key="x.id"
      data-testid="tese-item"
      class="flex flex-wrap items-center gap-2 rounded-md border border-n-weak p-3"
    >
      <input
        v-model="x.nome"
        data-testid="tese-nome"
        :aria-label="t('RAMON.TEMAS.TESES.NOME')"
        :disabled="!podeEditar"
        :class="CAMPO"
        class="!w-48"
        @change="salvar(x, { nome: x.nome })"
      />
      <input
        v-model="x.foco"
        data-testid="tese-foco"
        :aria-label="t('RAMON.TEMAS.TESES.FOCO')"
        :disabled="!podeEditar"
        :class="CAMPO"
        class="min-w-40 flex-1"
        @change="salvar(x, { foco: x.foco })"
      />
      <input
        v-model.number="x.peso"
        type="number"
        min="0"
        max="100"
        data-testid="tese-peso"
        :aria-label="t('RAMON.TEMAS.TESES.PESO')"
        :disabled="!podeEditar"
        :class="CAMPO"
        class="!w-20"
        @change="salvar(x, { peso: Number(x.peso) || 0 })"
      />
      <label class="flex items-center gap-1 text-xs text-n-slate-10">
        <input
          v-model="x.ativa"
          type="checkbox"
          data-testid="tese-ativa"
          :disabled="!podeEditar"
          class="reset-base !mb-0"
          @change="salvar(x, { ativa: x.ativa })"
        />
        {{ t('RAMON.TEMAS.TESES.ATIVA') }}
      </label>
      <Button
        v-if="podeEditar"
        data-testid="tese-remover"
        ghost
        ruby
        sm
        :label="t('RAMON.TEMAS.TESES.REMOVER')"
        @click="removendo = x"
      />
    </div>

    <ConfirmModal
      v-if="removendo"
      :title="t('RAMON.TEMAS.TESES.REMOVER')"
      :message="removendo.nome"
      :confirm-label="t('RAMON.TEMAS.TESES.REMOVER')"
      @confirm="confirmarRemocao"
      @cancel="removendo = null"
    />
  </section>
</template>
