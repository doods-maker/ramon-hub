// Troca de etapa num lugar só: perda pede motivo, ganho pede valor (e o motivo
// de pular Documentos), o resto grava direto. A regra vale para os 4 lugares
// (cabeçalho da conversa, painel do lead, Funil e lote); o atalho Ctrl K usa
// `tipoDaTroca` (helpers/stage.js). Quem usa só entrega `salvar(lote)`, que
// grava, avisa o erro e devolve true/false:
//   lote = { ids: number[] | null (null = todos do pedido), destino, extra }
// `aoAnotar` (opcional) roda quando a nota de pular Documentos grava.
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAlert } from 'dashboard/composables';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { tipoDaTroca, proximaEtapa } from '../helpers/stage';
import { erroAoSalvarLead } from '../helpers/erro';
import { usePulaDocumentos } from './usePulaDocumentos';

// Grava um campo (ou vários) de um lead: leads/update; no erro avisa e devolve false.
// Usado pelos campos do painel do lead (valor, SDR/Closer, prioridade, tese/DCB/origem).
export const useSalvarCampoLead = lead => {
  const store = useStore();
  const { t } = useI18n();
  return async payload => {
    try {
      await store.dispatch('leads/update', { id: lead().id, ...payload });
      return true;
    } catch (e) {
      useAlert(erroAoSalvarLead(e, t));
      return false;
    }
  };
};

// `salvar` de um lead só (cabeçalho da conversa e painel do lead).
export const useSalvarUmLead = lead => {
  const salvarCampo = useSalvarCampoLead(lead);
  return ({ destino, extra }) =>
    salvarCampo({ lead_stage_id: destino.id, ...extra });
};

export const useTrocaEtapa = ({
  salvar,
  salvarDireto = salvar,
  aoAnotar = () => {},
}) => {
  const etapas = useMapGetter('leadConfig/getStages');
  const ligada = useMapGetter('leadConfig/getEtapaDocumentos');
  const { pedeMotivo, anotar, documentos } = usePulaDocumentos();

  const pedido = ref(null);
  const origemDe = lead =>
    (etapas.value || []).find(e => e.id === lead.lead_stage_id);

  const trocar = async (leads, destino) => {
    const tipos = leads.map(l => tipoDaTroca(destino, origemDe(l)));
    if (tipos.includes('perda')) {
      pedido.value = {
        tipo: 'perda',
        leads,
        destino,
        pulando: [],
        pedeMotivo: false,
        valorInicial: null,
      };
      return 'perda';
    }
    if (tipos.includes('ganho')) {
      const pulando = leads
        .filter(l => pedeMotivo(destino, origemDe(l), l))
        .map(l => l.id);
      pedido.value = {
        tipo: 'ganho',
        leads,
        destino,
        pulando,
        pedeMotivo: pulando.length > 0,
        // lida na escolha: confirmar depois não depende de o funil mudar no meio
        documentos: documentos.value,
        valorInicial: leads.length === 1 ? (leads[0].value ?? null) : null,
      };
      return 'ganho';
    }
    await salvarDireto({ ids: null, destino, extra: {} });
    return 'direto';
  };

  const confirmarPerda = async ({ lostReason }) => {
    if (pedido.value?.tipo !== 'perda') return false;
    const ok = await salvar({
      ids: null,
      destino: pedido.value.destino,
      extra: { lost_reason: lostReason },
    });
    if (ok) pedido.value = null;
    return ok;
  };

  const confirmarGanho = async ({
    value = null,
    motivo = '',
    paraDocumentos = false,
  } = {}) => {
    const p = pedido.value;
    if (p?.tipo !== 'ganho') return false;
    // Pular Documentos pede motivo: a regra vale aqui, não só na janela.
    const nota = motivo?.trim();
    if (p.pedeMotivo && !paraDocumentos && !nota) return false;
    const { destino, pulando } = p;
    const etapaDocs = p.documentos;
    const resto = p.leads.map(l => l.id).filter(id => !pulando.includes(id));
    const lotes =
      paraDocumentos && pulando.length
        ? [
            ...(resto.length ? [{ ids: resto, destino }] : []),
            { ids: pulando, destino: etapaDocs },
          ]
        : [{ ids: null, destino }];
    const extra = value != null ? { value } : {};
    const ok = (
      await Promise.all(lotes.map(l => salvar({ ...l, extra })))
    ).every(Boolean);
    if (ok && nota && !paraDocumentos) {
      const notas = await Promise.all(
        pulando.map(id => anotar(id, destino, nota))
      );
      if (notas.some(Boolean)) aoAnotar();
    }
    if (ok) pedido.value = null;
    return ok;
  };

  const cancelar = () => {
    pedido.value = null;
  };

  const proxima = lead => {
    const atual = origemDe(lead);
    return atual ? proximaEtapa(atual, etapas.value, lead, ligada.value) : null;
  };

  return { pedido, trocar, confirmarPerda, confirmarGanho, cancelar, proxima };
};
