import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStore, useMapGetter } from 'dashboard/composables/store';
import { useRouter } from 'vue-router';
import { useAlert } from 'dashboard/composables';
import LeadsAPI from 'dashboard/api/leads';
import { brlCompact } from 'dashboard/routes/dashboard/ramon/helpers/currency';
import { prescriptionInfo } from 'dashboard/routes/dashboard/ramon/helpers/prescription';
import { tipoDaTroca } from 'dashboard/routes/dashboard/ramon/helpers/stage';
import { corDoNome } from 'dashboard/routes/dashboard/ramon/helpers/corDoNome';
import {
  ICON_ASSIGN_TEAM,
  ICON_SNOOZE_UNTIL_TOMORRROW,
  ICON_SEND_TRANSCRIPT,
  ICON_REPORTS_OVERVIEW,
} from 'dashboard/helper/commandbar/icons';

// Avatar de pessoa (D7/D21): círculo pastel pela cor do nome, letra neutra na
// cor do ícone do palette (vale claro e escuro). Só letras/números entram nas
// iniciais — nome vira HTML via unsafeHTML.
const initials = name =>
  (name || '')
    .trim()
    .split(/\s+/)
    .map(word => (word.match(/[\p{L}\p{N}]/u) || [''])[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

const leadIcon = lead =>
  `<svg role="img" class="ninja-icon" width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="12" fill="${corDoNome(lead.name)}" fill-opacity="0.22"/><text x="12" y="12.5" text-anchor="middle" dominant-baseline="central" font-family="Geist, sans-serif" font-size="9" font-weight="600" fill="currentColor">${initials(lead.name)}</text></svg>`;

const MAX_LEADS = 15;
// FU-07: a partir de 3 letras a seção busca em todos os leads no servidor (o
// mesmo endpoint da busca do Funil); antes disso, os 15 "em risco" do quadro.
const MIN_BUSCA = 3;
const LIMITE_BUSCA = 20;
const ESPERA_BUSCA_MS = 300;

// Risco = prescrevendo (parcelas já perdidas ou a <6m do penhasco) OU tarefa
// vencida — esses leads sobem para o topo da seção.
const isAtRisk = lead => {
  const p = prescriptionInfo(lead);
  if (p && (p.lostInstallments > 0 || p.monthsToCliff <= 6)) return true;
  if (!lead.next_task_due_at) return false;
  const due = new Date(lead.next_task_due_at).getTime();
  return !Number.isNaN(due) && due < Date.now();
};

// "<nome> — <etapa> · <tese> · R$ X" (partes vazias somem).
// Com termo: quem começa com ele primeiro (sem olhar acento), o resto pelo nome.
const semAcento = texto =>
  String(texto || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
const porRelevancia = termo => {
  const alvo = semAcento(termo);
  return (a, b) =>
    Number(semAcento(b.name).startsWith(alvo)) -
      Number(semAcento(a.name).startsWith(alvo)) ||
    String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR');
};
const porRisco = (a, b) =>
  Number(isAtRisk(b)) - Number(isAtRisk(a)) ||
  (Number(b.value) || 0) - (Number(a.value) || 0);

const leadTitle = lead => {
  const meta = [lead.stage_name, lead.thesis_name];
  if (lead.value !== null && lead.value !== undefined && lead.value !== '') {
    meta.push(brlCompact(lead.value));
  }
  const metaText = meta.filter(Boolean).join(' · ');
  return metaText ? `${lead.name} — ${metaText}` : lead.name;
};

export function useRamonLeadHotKeys() {
  const { t } = useI18n();
  const store = useStore();
  const router = useRouter();

  const leads = useMapGetter('leads/getLeads');
  const stages = useMapGetter('leadConfig/getStages');
  const accountId = useMapGetter('getCurrentAccountId');

  // O lead pode ter vindo da busca no servidor (fora do filtro do quadro): vai
  // pela regra do store (quadro ou foraDoQuadro) antes de selecionar, para a
  // gaveta abrir na hora; ela busca o lead completo em seguida.
  const openFunnelWithLead = lead => {
    router.push({
      name: 'ramon_funil',
      params: { accountId: accountId.value },
    });
    store.dispatch('leads/hydrateSelected', lead);
    store.dispatch('leads/select', lead.id);
  };

  // null = sem busca (lista inicial); [] = busca sem resultado.
  const encontrados = ref(null);
  const termo = ref('');
  let espera = null;
  let controle = null;

  const buscarNoServidor = async q => {
    controle?.abort();
    controle = new AbortController();
    try {
      const { data } = await LeadsAPI.get(
        { q, closed_all: true, limit: LIMITE_BUSCA },
        { signal: controle.signal }
      );
      encontrados.value = data.payload || [];
      termo.value = q;
    } catch (e) {
      // cancelada por uma busca nova ou falhou: fica a lista que já está na tela
    }
  };

  const buscarLeads = search => {
    const q = (search || '').trim();
    clearTimeout(espera);
    if (q.length < MIN_BUSCA) {
      controle?.abort();
      encontrados.value = null;
      termo.value = '';
      return;
    }
    espera = setTimeout(() => buscarNoServidor(q), ESPERA_BUSCA_MS);
  };

  const moveLead = async (lead, stage) => {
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
      router.push({
        name: 'ramon_funil',
        params: { accountId: accountId.value },
      });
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

  const createFollowUpTask = async lead => {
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

  const openDossie = lead => {
    router.push({
      name: 'ramon_lead_dossie',
      params: { accountId: accountId.value, leadId: lead.id },
    });
  };

  // A calculadora saiu do painel do lead (08/12): o atalho abre a tela de Cálculos.
  const openSimulator = lead => {
    router.push({
      name: 'ramon_calculos_lead',
      params: { accountId: accountId.value, leadId: lead.id },
    });
  };

  const buildLeadActions = (lead, targetStages, section) => {
    const base = `ramon_lead_${lead.id}`;
    const stageActions = targetStages.map(stage => ({
      id: `${base}_move_${stage.id}`,
      parent: `${base}_move`,
      section,
      title: stage.name,
      icon: ICON_ASSIGN_TEAM,
      handler: () => moveLead(lead, stage),
    }));
    // Atalhos M/T/D/S ficam só no rótulo: o `hotkey` do ninja-keys registra
    // binding GLOBAL (hotkeys-js), ativo mesmo com o palette fechado — uma
    // letra solta por lead seria um desastre.
    return [
      {
        id: base,
        section,
        title: leadTitle(lead),
        // o termo da busca vai junto: o ninja-keys filtra por título/keywords e
        // esconderia o lead achado pelo nome do contato ou pelo telefone
        keywords: [lead.name, lead.contact_phone, termo.value]
          .filter(Boolean)
          .join(' '),
        icon: leadIcon(lead),
        children: [
          `${base}_move`,
          `${base}_task`,
          `${base}_dossie`,
          `${base}_sim`,
        ],
        // ↵ já abre a gaveta no funil; keepOpen mantém o palette aberto
        // mostrando as ações do lead (Esc cai direto na gaveta).
        handler: () => {
          openFunnelWithLead(lead);
          return { keepOpen: true };
        },
      },
      {
        id: `${base}_move`,
        parent: base,
        section,
        title: t('RAMON.CMDK.MOVE'),
        icon: ICON_ASSIGN_TEAM,
        children: stageActions.map(action => action.id),
      },
      ...stageActions,
      {
        id: `${base}_task`,
        parent: base,
        section,
        title: t('RAMON.CMDK.TASK'),
        icon: ICON_SNOOZE_UNTIL_TOMORRROW,
        handler: () => createFollowUpTask(lead),
      },
      {
        id: `${base}_dossie`,
        parent: base,
        section,
        title: t('RAMON.CMDK.DOSSIE'),
        icon: ICON_SEND_TRANSCRIPT,
        handler: () => openDossie(lead),
      },
      {
        id: `${base}_sim`,
        parent: base,
        section,
        title: t('RAMON.CMDK.SIMULATE'),
        icon: ICON_REPORTS_OVERVIEW,
        handler: () => openSimulator(lead),
      },
    ];
  };

  const ramonLeadHotKeys = computed(() => {
    const busca = encontrados.value;
    const records = busca ?? leads.value ?? [];
    if (!records.length) return [];
    // ponytail: etapas de perda ficam fora do submenu — perder exige motivo
    // (LostReasonModal do funil), complexo demais para o palette.
    const targetStages = (stages.value || [])
      .filter(stage => !stage.is_lost)
      .sort((a, b) => a.position - b.position);
    const section = t('RAMON.CMDK.SECTION');
    // Sem busca: os 15 "em risco" do quadro. Com busca: o servidor já limita.
    const lista = busca
      ? busca.slice().sort(porRelevancia(termo.value))
      : records.slice().sort(porRisco).slice(0, MAX_LEADS);
    return lista.flatMap(lead => buildLeadActions(lead, targetStages, section));
  });

  // Chamado na abertura do palette: hidrata funil/etapas se ainda não houver.
  // ponytail: re-tenta a cada abertura enquanto vazio — custo irrisório.
  const ensureLeadsLoaded = () => {
    if (
      !leads.value?.length &&
      !store.getters['leads/getUIFlags']?.isFetching
    ) {
      store.dispatch('leads/get');
    }
    if (!stages.value?.length) store.dispatch('leadConfig/get');
  };

  return { ramonLeadHotKeys, ensureLeadsLoaded, buscarLeads };
}
