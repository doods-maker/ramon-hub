import { useI18n } from 'vue-i18n';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import LeadsAPI from 'dashboard/api/leads';
import { brlCompact } from '../helpers/currency';
import { prescriptionInfo } from '../helpers/prescription';
import { tipoDaTroca } from '../helpers/stage';

const MAX_LEADS = 15;
const LIMITE_BUSCA = 20;
const PAGINA_DO_LEAD = /^ramon_lead_(\d+)(_move)?$/;

// Risco = prescrevendo (parcelas já perdidas ou a <6m do penhasco) OU tarefa
// vencida — esses leads sobem para o topo da seção.
const isAtRisk = lead => {
  const p = prescriptionInfo(lead);
  if (p && (p.lostInstallments > 0 || p.monthsToCliff <= 6)) return true;
  if (!lead.next_task_due_at) return false;
  const due = new Date(lead.next_task_due_at).getTime();
  return !Number.isNaN(due) && due < Date.now();
};

// Em risco primeiro, depois o de maior valor.
const porRisco = (a, b) =>
  Number(isAtRisk(b)) - Number(isAtRisk(a)) ||
  (Number(b.value) || 0) - (Number(a.value) || 0);

// "<etapa> · <tese> · R$ X" (partes vazias somem).
const resumo = lead => {
  const partes = [lead.stage_name, lead.thesis_name];
  if (lead.value !== null && lead.value !== undefined && lead.value !== '') {
    partes.push(brlCompact(lead.value));
  }
  return partes.filter(Boolean).join(' · ');
};

// Leads no Ctrl+K. Sem busca: os 15 "em risco" do quadro. Com 3 letras ou mais
// (FU-07): todos os leads, no servidor, pelo mesmo endpoint da busca do Funil.
// Escolher um lead abre a página de ações dele.
export function useComandosDeLead() {
  const { t } = useI18n();
  const store = useStore();
  const router = useRouter();

  const leads = useMapGetter('leads/getLeads');
  const stages = useMapGetter('leadConfig/getStages');
  const accountId = useMapGetter('getCurrentAccountId');

  // O lead escolhido pode ter vindo da busca (fora do filtro do quadro).
  const encontrados = new Map();

  const irPara = (name, params = {}) =>
    router.push({ name, params: { accountId: accountId.value, ...params } });

  // Passa pela regra do store (quadro ou foraDoQuadro) antes de selecionar, para
  // a gaveta abrir na hora; ela busca o lead completo em seguida.
  const abrirNoFunil = lead => {
    irPara('ramon_funil');
    store.dispatch('leads/hydrateSelected', lead);
    store.dispatch('leads/select', lead.id);
  };

  const mover = async (lead, stage) => {
    // Entrar no ganho dispara automações (passagem, AdvBox, NPS, Drive): passa
    // pelo modal de valor do funil, igual ao arrastar o card. Ganho → ganho
    // não é ganho novo: move direto.
    const origem = stages.value?.find(s => s.id === lead.lead_stage_id);
    if (tipoDaTroca(stage, origem) === 'ganho') {
      // o lead vai junto: fora dos filtros, o funil não o acha na lista carregada
      store.dispatch('leads/requestWon', {
        id: lead.id,
        leadStageId: stage.id,
        lead,
      });
      irPara('ramon_funil');
      return;
    }
    try {
      await store.dispatch('leads/move', {
        id: lead.id,
        leadStageId: stage.id,
      });
      useAlert(t('RAMON.KANBAN.MOVE_DONE'));
    } catch (e) {
      useAlert(t('RAMON.CMDK.MOVE_ERROR'));
    }
  };

  const criarFollowUp = async lead => {
    const due = new Date();
    due.setDate(due.getDate() + 1);
    due.setHours(9, 0, 0, 0);
    try {
      await store.dispatch('leadTasks/create', {
        leadId: lead.id,
        title: t('RAMON.KANBAN.BELL.DEFAULT_TITLE'),
        kind: 'follow_up',
        dueAt: due.toISOString(),
      });
      useAlert(t('RAMON.KANBAN.CARD.TASK_SCHEDULED'));
    } catch (e) {
      useAlert(t('RAMON.TASKS.CREATE_ERROR'));
    }
  };

  const itemDoLead = lead => ({
    id: `ramon_lead_${lead.id}`,
    section: t('RAMON.CMDK.SECTION'),
    title: lead.name,
    subtitle: resumo(lead),
    keywords: lead.contact_phone || '',
    avatar: { name: lead.name },
    page: true,
  });

  const acoesDoLead = lead => {
    const base = `ramon_lead_${lead.id}`;
    const acao = (sufixo, chave, icon, run) => ({
      id: `${base}_${sufixo}`,
      parent: base,
      section: lead.name,
      title: t(`RAMON.CMDK.${chave}`),
      icon,
      ...(run ? { run } : { page: true }),
    });
    return [
      acao('abrir', 'OPEN', 'i-lucide-panel-right-open', () =>
        abrirNoFunil(lead)
      ),
      acao('move', 'MOVE', 'i-lucide-arrow-right-left'),
      acao('task', 'TASK', 'i-lucide-alarm-clock', () => criarFollowUp(lead)),
      acao('dossie', 'DOSSIE', 'i-lucide-file-text', () =>
        irPara('ramon_lead_dossie', { leadId: lead.id })
      ),
      // A calculadora saiu do painel do lead (08/12): abre a tela de Cálculos.
      acao('sim', 'SIMULATE', 'i-lucide-calculator', () =>
        irPara('ramon_calculos_lead', { leadId: lead.id })
      ),
    ];
  };

  // ponytail: etapas de perda ficam fora — perder exige motivo (LostReasonModal
  // do funil), complexo demais para o palette.
  const etapasDoLead = lead =>
    (stages.value || [])
      .filter(stage => !stage.is_lost)
      .sort((a, b) => a.position - b.position)
      .map(stage => ({
        id: `ramon_lead_${lead.id}_move_${stage.id}`,
        parent: `ramon_lead_${lead.id}_move`,
        section: lead.name,
        title: stage.name,
        icon: 'i-lucide-arrow-right',
        run: () => mover(lead, stage),
      }));

  const comandosDeLead = ({ page } = {}) => {
    if (!page) {
      return [...(leads.value || [])]
        .sort(porRisco)
        .slice(0, MAX_LEADS)
        .map(itemDoLead);
    }
    const [, id, etapas] = page.match(PAGINA_DO_LEAD) || [];
    const lead =
      id &&
      (encontrados.get(Number(id)) ||
        leads.value?.find(l => l.id === Number(id)));
    if (!lead) return [];
    return etapas ? etapasDoLead(lead) : acoesDoLead(lead);
  };

  const buscarLeads = async ({ text, signal }) => {
    try {
      const { data } = await LeadsAPI.get(
        { q: text, closed_all: true, limit: LIMITE_BUSCA },
        { signal }
      );
      const achados = data.payload || [];
      achados.forEach(lead => encontrados.set(lead.id, lead));
      return achados.map(itemDoLead);
    } catch (e) {
      // cancelada por uma busca nova ou falhou: ficam os leads do quadro
      return [];
    }
  };

  // Na abertura do palette: hidrata funil/etapas se ainda não houver.
  // ponytail: re-tenta a cada abertura enquanto vazio — custo irrisório.
  const garantirLeads = () => {
    const faltaLead =
      !leads.value?.length && !store.getters['leads/getUIFlags']?.isFetching;
    return Promise.all([
      faltaLead && store.dispatch('leads/get'),
      !stages.value?.length && store.dispatch('leadConfig/get'),
    ]);
  };

  return { comandosDeLead, buscarLeads, garantirLeads };
}
