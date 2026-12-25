import { shallowMount, flushPromises } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import i18nMessages from 'dashboard/i18n';
import LeadCard from '../LeadCard.vue';
import AvatarIniciais from '../../AvatarIniciais.vue';
import MiniEsteira from '../../lead/MiniEsteira.vue';
import AcoesDoCartao from '../AcoesDoCartao.vue';
import { useAlert } from 'dashboard/composables';
import { copyTextToClipboard } from 'shared/helpers/clipboard';
import {
  FILETE_RISCO,
  SOMBRA_XS,
  ANEL,
  FOCO_ANEL,
  SELECIONADO,
} from '../../../helpers/ui';

vi.mock('dashboard/composables', async importOriginal => ({
  ...(await importOriginal()),
  useAlert: vi.fn(),
}));
vi.mock('shared/helpers/clipboard', () => ({
  copyTextToClipboard: vi.fn(),
}));

const lead = {
  id: 10,
  name: 'João',
  conversation_id: 99,
  lead_stage_id: 1,
  thesis_name: 'Auxílio-acidente',
  value: '12000.50',
  closer_name: 'Eduardo Schlata',
  stage_entered_at: new Date().toISOString(),
};

const MIN = 60000;
const HORA = 3600000;
const STAGES = [
  { id: 1, name: 'Novo', position: 1, color: '#737373' },
  { id: 2, name: 'Qualificação', position: 2, stalled_after_days: 3 },
  { id: 3, name: 'Fechado', position: 3, is_won: true },
];

// A i18n global do vitest é `en`: o cartão fala PT, então monta com pt_BR.
const mountCard = (props = {}, { stages, store } = {}) =>
  shallowMount(LeadCard, {
    props: { lead, ...props },
    global: {
      stubs: { PilulaSla: false, SeloValidacao: false },
      plugins: [
        createI18n({
          legacy: false,
          locale: 'pt_BR',
          messages: i18nMessages,
        }),
        // sem store próprio, vai o mínimo (o cartão lê getCurrentRole)
        {
          install: app => {
            app.config.globalProperties.$store = store ?? {
              getters: {
                'leadConfig/getStages': stages ?? [],
                getCurrentRole: 'agent',
              },
            };
          },
        },
      ],
    },
  });

const byId = (w, id) => w.find(`[data-testid="${id}"]`);

describe('LeadCard.vue', () => {
  afterEach(() => vi.useRealTimers());

  it('valor inteiro em mono: "R$ 7.200"', () => {
    const w = mountCard({ lead: { ...lead, value: 7200 } });
    const valor = byId(w, 'lead-value');
    expect(valor.text()).toBe('R$ 7.200');
    expect(valor.classes()).toContain('font-mono');
  });

  it('sem valor: "Sem valor" em Geist e nenhum "—" no cartão', () => {
    const w = mountCard({ lead: { ...lead, value: null } });
    const valor = byId(w, 'lead-value');
    expect(valor.text()).toBe('Sem valor');
    expect(valor.classes()).not.toContain('font-mono');
    expect(w.text()).not.toContain('—');
  });

  it('lead pelado: IA responsável, "Sem próximo passo", sem tese, sem conversa, sem sinais', () => {
    const w = mountCard({ lead: { id: 1, name: 'Pelado', lead_stage_id: 1 } });
    expect(byId(w, 'lead-responsavel').attributes('aria-label')).toBe(
      'Responsável: IA'
    );
    expect(byId(w, 'no-next-action').text()).toBe('Sem próximo passo');
    expect(byId(w, 'next-action').exists()).toBe(false);
    expect(byId(w, 'open-conversation').exists()).toBe(false);
    expect(byId(w, 'sinal-prioridade').exists()).toBe(false);
    expect(byId(w, 'sinais-mais').exists()).toBe(false);
    expect(byId(w, 'sinais').exists()).toBe(false);
    expect(w.text()).not.toContain('—');
    expect(w.text()).not.toContain('Auxílio');
  });

  it.each([
    [{ apto_dias_restantes: 1 }, 'Validar · falta 1 dia'],
    [{ apto_dias_restantes: 3 }, 'Validar · faltam 3 dias'],
    [{ apto_dias_restantes: 0 }, 'Validar · vence hoje'],
    [{ apto_dias_restantes: -1 }, 'Validar · atrasado há 1 dia'],
    [{ apto_dias_restantes: -2 }, 'Validar · atrasado há 2 dias'],
    [
      {
        apto_situacao: 'devolvido',
        apto_dias_restantes: null,
        devolvido_motivo: 'Falta o laudo',
      },
      'Devolvido',
      'Falta o laudo',
    ],
  ])('selo da validação do jurídico: %o', (extra, texto, titulo) => {
    const w = mountCard({
      lead: { ...lead, apto_situacao: 'aguardando', ...extra },
    });
    const selo = byId(w, 'selo-validacao');
    expect(selo.text()).toBe(texto);
    expect(selo.attributes('title')).toBe(titulo);
  });

  it('sem validação pendente, sem selo', () => {
    expect(byId(mountCard(), 'selo-validacao').exists()).toBe(false);
  });

  it('"agora" com menos de 1 dia e "3d" com 3 dias', () => {
    const agora = mountCard();
    expect(byId(agora, 'stage-age').text()).toBe('agora');
    const tres = mountCard({
      lead: {
        ...lead,
        stage_entered_at: new Date(
          Date.now() - 3 * 86400000 - 1000
        ).toISOString(),
      },
    });
    expect(byId(tres, 'stage-age').text()).toBe('3d');
    expect(byId(tres, 'stage-age').attributes('title')).toBe(
      'Tempo nesta etapa'
    );
  });

  it('próximo passo atrasado em vermelho com "· atrasado"', () => {
    const w = mountCard({
      lead: {
        ...lead,
        next_task_due_at: '2020-01-01T09:00:00Z',
        next_task_title: 'Retomar',
      },
    });
    const passo = byId(w, 'next-action');
    expect(passo.classes()).toContain('text-[rgb(var(--ramon-perigo-texto))]');
    expect(passo.text()).toMatch(/· atrasado$/);
  });

  it('próximo passo normal não é vermelho', () => {
    const w = mountCard({
      lead: {
        ...lead,
        next_task_due_at: new Date(Date.now() + 3 * 86400000).toISOString(),
        next_task_title: 'Retomar',
      },
    });
    const passo = byId(w, 'next-action');
    expect(passo.classes()).toContain('text-n-slate-10');
    expect(passo.classes()).not.toContain(
      'text-[rgb(var(--ramon-perigo-texto))]'
    );
  });

  it('reunião como próximo passo: "Reunião 10/12 14h · Eduardo"', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 6, 10, 0));
    const w = mountCard({
      lead: {
        ...lead,
        next_task_kind: 'meeting',
        next_task_title: 'Reunião',
        next_task_due_at: new Date(2026, 11, 10, 14, 0).toISOString(),
      },
    });
    expect(byId(w, 'next-action').text()).toBe('Reunião 10/12 14h · Eduardo');
  });

  it('prioridade Urgente como 1º sinal; Média não aparece', () => {
    const urgente = mountCard({ lead: { ...lead, priority: 'urgent' } });
    const sinal = byId(urgente, 'sinal-prioridade');
    expect(sinal.text()).toBe('Urgente');
    expect(sinal.find('span').classes()).toContain(
      'bg-[rgb(var(--ramon-perigo-texto))]'
    );
    const alta = mountCard({ lead: { ...lead, priority: 'high' } });
    expect(byId(alta, 'sinal-prioridade').text()).toBe('Alta');
    expect(byId(alta, 'sinal-prioridade').find('span').classes()).toContain(
      'bg-[rgb(var(--ramon-atencao-texto))]'
    );
    const media = mountCard({ lead: { ...lead, priority: 'medium' } });
    expect(byId(media, 'sinal-prioridade').exists()).toBe(false);
  });

  it('no máximo 3 ícones + "+N"', () => {
    const w = mountCard({
      lead: {
        ...lead,
        docs_total: 5,
        docs_received: 2,
        follow_up_count: 2,
        zapsign_status: 'refused',
        temperatura: 'quente',
        reuniao_registrada_em: '2026-12-05T10:00:00Z',
      },
    });
    expect(byId(w, 'docs-badge').exists()).toBe(true);
    expect(byId(w, 'follow-up-badge').exists()).toBe(true);
    expect(byId(w, 'zapsign-seal').exists()).toBe(true);
    expect(byId(w, 'temperatura-chip').exists()).toBe(false);
    expect(byId(w, 'sinais-mais').text()).toBe('+3');
    expect(byId(w, 'sinais-mais').attributes('title')).toContain(' · ');
  });

  it('sinal docs mostra o número e o rótulo no title e no aria-label', () => {
    const w = mountCard({ lead: { ...lead, docs_total: 5, docs_received: 2 } });
    const docs = byId(w, 'docs-badge');
    expect(docs.text()).toBe('2/5');
    expect(docs.attributes('title')).toBe(docs.attributes('aria-label'));
    expect(docs.attributes('role')).toBe('img');
    expect(docs.attributes('title')).toBeTruthy();
  });

  it('Closer atribuído mostra user-round-check com o nome no title', () => {
    const w = mountCard({ lead: { ...lead, closer_name: 'Bruno Teixeira' } });
    const apoio = byId(w, 'sinal-closer');
    expect(apoio.exists()).toBe(true);
    expect(apoio.find('.i-lucide-user-round-check').exists()).toBe(true);
    expect(apoio.attributes('title')).toBe('Closer atribuído: Bruno Teixeira');
  });

  it('nome longo trunca; pílula de SLA e botão de conversa não encolhem', () => {
    const w = mountCard({
      lead: {
        ...lead,
        name: 'Antônio Carlos Bez de Oliveira Júnior',
        sla: { due_at: new Date(Date.now() - 2 * HORA).toISOString() },
      },
    });
    expect(byId(w, 'lead-card-body').find('p').classes()).toContain('truncate');
    expect(byId(w, 'sla-pill').classes()).toContain('shrink-0');
    expect(byId(w, 'open-conversation').classes()).toContain('shrink-0');
  });

  it('pílula de SLA: "12 min" restando e "há 2h" estourado; respondido não mostra pílula', () => {
    const restam = mountCard({
      lead: {
        ...lead,
        sla: { due_at: new Date(Date.now() + 12 * MIN + 1000).toISOString() },
      },
    });
    const pill = byId(restam, 'sla-pill');
    expect(pill.text()).toBe('12 min');
    expect(pill.attributes('title')).toBe('SLA · restam 12 min');
    expect(pill.classes()).toContain('text-[rgb(var(--ramon-atencao-texto))]');

    const estourado = mountCard({
      lead: {
        ...lead,
        sla: { due_at: new Date(Date.now() - 125 * MIN).toISOString() },
      },
    });
    const vencida = byId(estourado, 'sla-pill');
    expect(vencida.text()).toBe('há 2h');
    expect(vencida.attributes('title')).toBe('SLA estourado há 2h');
    expect(vencida.classes()).toContain('bg-n-ruby-9/10');

    const respondido = mountCard({
      lead: {
        ...lead,
        sla: {
          due_at: new Date(Date.now() - HORA).toISOString(),
          replied_at: new Date().toISOString(),
        },
      },
    });
    expect(byId(respondido, 'sla-pill').exists()).toBe(false);
  });

  it('SLA só na etapa de entrada', () => {
    const sla = { due_at: new Date(Date.now() - 2 * HORA).toISOString() };
    const entrada = mountCard(
      { lead: { ...lead, sla, lead_stage_id: 1 } },
      { stages: STAGES }
    );
    expect(byId(entrada, 'sla-pill').exists()).toBe(true);
    const depois = mountCard(
      { lead: { ...lead, sla, lead_stage_id: 2 } },
      { stages: STAGES }
    );
    expect(byId(depois, 'sla-pill').exists()).toBe(false);
    expect(depois.classes().join(' ')).not.toContain('inset_3px');
  });

  describe('checkbox de lote', () => {
    it('sem selectable não renderiza', () => {
      expect(byId(mountCard(), 'select-toggle').exists()).toBe(false);
    });

    it('sempre visível com lote, só no hover sem lote; some no clone do arraste', () => {
      const sem = mountCard({ selectable: true });
      const box = byId(sem, 'select-toggle');
      expect(box.classes()).toEqual(
        expect.arrayContaining(['hidden', 'group-hover:grid'])
      );
      expect(box.classes()).toContain('[.ramon-drag-lift_&]:!hidden');
      expect(sem.findComponent(AvatarIniciais).classes()).not.toContain(
        'invisible'
      );

      const com = mountCard({ selectable: true, lote: true });
      expect(byId(com, 'select-toggle').classes()).toContain('grid');
      expect(byId(com, 'select-toggle').classes()).not.toContain('hidden');
      expect(byId(com, 'select-toggle').classes()).toContain(
        '[.ramon-drag-lift_&]:!hidden'
      );
      expect(com.findComponent(AvatarIniciais).classes()).toContain(
        'invisible'
      );
      expect(com.findComponent(AvatarIniciais).classes()).toContain(
        '[.ramon-drag-lift_&]:!visible'
      );
    });

    it('Enter no checkbox não abre o lead', async () => {
      const w = mountCard({ selectable: true });
      await byId(w, 'select-toggle').trigger('keydown.enter');
      expect(w.emitted('openLead')).toBeFalsy();
    });

    it('emite toggleSelect sem abrir o lead; marcado = bg-n-brand', async () => {
      const w = mountCard({ selectable: true, selected: true });
      expect(byId(w, 'select-toggle').classes()).toContain('bg-n-brand');
      await byId(w, 'select-toggle').trigger('click');
      expect(w.emitted('toggleSelect')[0][0]).toEqual(lead);
      expect(w.emitted('openLead')).toBeFalsy();
    });
  });

  it('responsável: rótulo no invólucro, iniciais do nome puro', () => {
    const w = mountCard({ lead: { ...lead, closer_name: 'Bruno Teixeira' } });
    const resp = byId(w, 'lead-responsavel');
    expect(resp.attributes('aria-label')).toBe('Responsável: Bruno Teixeira');
    expect(resp.attributes('title')).toBe('Responsável: Bruno Teixeira');
    const avatar = resp.findComponent(AvatarIniciais);
    expect(avatar.props('nome')).toBe('Bruno Teixeira');
    expect(avatar.props('tamanho')).toBe(20);
    expect(avatar.props('tipo')).toBe('pessoa');
  });

  it('sem Closer nem SDR o avatar do responsável é a IA', () => {
    const w = mountCard({ lead: { ...lead, closer_name: null } });
    const avatar = byId(w, 'lead-responsavel').findComponent(AvatarIniciais);
    expect(avatar.props('tipo')).toBe('ia');
  });

  it('ícone de conversa emite openConversation sem abrir o lead', async () => {
    const w = mountCard();
    await byId(w, 'open-conversation').trigger('click');
    expect(w.emitted('openConversation')[0]).toEqual([99]);
    expect(w.emitted('openLead')).toBeFalsy();
  });

  it('emite openLead ao clicar no corpo', async () => {
    const w = mountCard();
    await byId(w, 'lead-card-body').trigger('click');
    expect(w.emitted('openLead')[0][0]).toEqual(lead);
  });

  it('a linha 4 é a mini esteira do lead', () => {
    const w = mountCard({}, { stages: STAGES });
    const esteira = w.findComponent(MiniEsteira);
    expect(esteira.props('currentId')).toBe(1);
    expect(esteira.props('stages')).toEqual(STAGES);
  });

  it('sem ações no rosto: nada de "responder agora", sino nem dossiê', () => {
    const w = mountCard({
      lead: {
        ...lead,
        sla: { due_at: new Date(Date.now() - 2 * HORA).toISOString() },
      },
    });
    expect(byId(w, 'sla-respond-now').exists()).toBe(false);
    expect(byId(w, 'open-dossie').exists()).toBe(false);
  });

  describe('risco e foco', () => {
    it('filete de risco por box-shadow no lugar da sombra xs, sem border-l-4', () => {
      const w = mountCard({
        lead: { ...lead, dcb_em: '2019-01-01', benefit_monthly_value: 1412 },
      });
      expect(w.classes()).toEqual(
        expect.arrayContaining(FILETE_RISCO.perigo.split(' '))
      );
      expect(w.classes()).not.toContain(SOMBRA_XS.split(' ')[0]);
      expect(w.classes()).not.toContain('border-l-4');
    });

    it('SLA estourado na etapa de entrada = filete de perigo', () => {
      const w = mountCard({
        lead: {
          ...lead,
          sla: { due_at: new Date(Date.now() - 2 * HORA).toISOString() },
        },
      });
      expect(w.classes()).toEqual(
        expect.arrayContaining(FILETE_RISCO.perigo.split(' '))
      );
    });

    it('apodrecido (> 2x stalled_after_days) = perigo', () => {
      const w = mountCard(
        {
          lead: {
            ...lead,
            lead_stage_id: 2,
            stage_entered_at: new Date(Date.now() - 7 * 86400000).toISOString(),
          },
        },
        { stages: STAGES }
      );
      expect(w.classes()).toEqual(
        expect.arrayContaining(FILETE_RISCO.perigo.split(' '))
      );
    });

    it('parado (stalled) = filete de alerta', () => {
      const w = mountCard({ lead: { ...lead, stalled: true } });
      expect(w.classes()).toEqual(
        expect.arrayContaining(FILETE_RISCO.alerta.split(' '))
      );
    });

    it('sem risco: sombra xs, sem filete', () => {
      const w = mountCard();
      expect(w.classes()).toEqual(expect.arrayContaining(SOMBRA_XS.split(' ')));
      expect(w.classes().join(' ')).not.toContain('inset_3px');
    });

    it('focado no j/k: ANEL no lugar da sombra e do filete, nunca os dois', () => {
      const w = mountCard({ lead: { ...lead, stalled: true }, focused: true });
      expect(w.classes()).toEqual(expect.arrayContaining(ANEL.split(' ')));
      expect(w.classes().join(' ')).not.toContain('inset_3px');
      expect(w.classes()).not.toContain(SOMBRA_XS.split(' ')[0]);
    });

    it('FU-13: no lote, o cartão marcado muda de cara (fundo + anel), sem perder o filete de risco', () => {
      const marcado = mountCard({
        lead: { ...lead, stalled: true },
        selectable: true,
        selected: true,
      });
      expect(marcado.classes()).toEqual(
        expect.arrayContaining(SELECIONADO.split(' '))
      );
      expect(marcado.classes()).not.toContain('bg-n-solid-1');
      expect(marcado.classes().join(' ')).toContain('inset_3px');
      const solto = mountCard({ selectable: true });
      expect(solto.classes()).toContain('bg-n-solid-1');
      expect(solto.classes()).not.toContain('bg-n-blue-9/[0.08]');
      // no foco do j/k o ANEL fica e a seleção também (o anel dela mora no ::before)
      const focado = mountCard({
        selectable: true,
        selected: true,
        focused: true,
      });
      expect(focado.classes()).toEqual(
        expect.arrayContaining([...SELECIONADO.split(' '), ...ANEL.split(' ')])
      );
    });
  });

  describe('chip "IA moveu"', () => {
    const funil_acao = { id: 7, texto: 'moveu para Qualificação' };

    it('mostra "IA moveu ·" com Desfazer e o texto da ação no title', () => {
      const w = mountCard({ lead: { ...lead, funil_acao } });
      const chip = byId(w, 'funil-acao-chip');
      expect(chip.text()).toContain('IA moveu ·');
      expect(chip.attributes('title')).toBe('IA: moveu para Qualificação');
      expect(byId(w, 'funil-acao-desfazer').text()).toBe('Desfazer');
    });
  });

  it('selo do ZapSign: refused = perigo; signed vira o sinal de contrato', () => {
    const refused = mountCard({ lead: { ...lead, zapsign_status: 'refused' } });
    expect(byId(refused, 'zapsign-seal').exists()).toBe(true);
    const assinado = mountCard({
      lead: {
        ...lead,
        zapsign_status: 'signed',
        zapsign_assinado_em: '2026-10-03T14:00:00Z',
      },
    });
    expect(byId(assinado, 'zapsign-seal').exists()).toBe(false);
    expect(byId(assinado, 'contrato-limpo-badge').exists()).toBe(true);
  });

  it('follow-up: número e title com a data da última retomada', () => {
    const w = mountCard({
      lead: {
        ...lead,
        follow_up_count: 2,
        follow_up_last_at: '2026-07-20T12:00:00Z',
      },
    });
    const badge = byId(w, 'follow-up-badge');
    expect(badge.text()).toBe('2');
    expect(badge.attributes('title')).toContain('20/07');
  });

  it('o cartão não cria setInterval', () => {
    const spy = vi.spyOn(window, 'setInterval');
    mountCard();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  describe('barra de ações (P13)', () => {
    const barra = w => w.findComponent(AcoesDoCartao);
    const fakeStore = (role = 'administrator') => ({
      getters: {
        'leadConfig/getStages': STAGES,
        'agents/getAgents': [{ id: 7, name: 'Gabriela' }],
        getCurrentRole: role,
      },
      dispatch: vi.fn().mockResolvedValue({}),
    });

    beforeEach(() => vi.clearAllMocks());

    it('renderiza a barra e repassa move { id, leadStageId, lead }', () => {
      const w = mountCard();
      const payload = { id: 10, leadStageId: 2, lead };
      barra(w).vm.$emit('move', payload);
      expect(w.emitted('move')[0][0]).toEqual(payload);
    });

    it('openConversation e openDossie da barra chegam ao pai', () => {
      const w = mountCard();
      barra(w).vm.$emit('openConversation', 99);
      barra(w).vm.$emit('openDossie', lead);
      expect(w.emitted('openConversation')[0]).toEqual([99]);
      expect(w.emitted('openDossie')[0]).toEqual([lead]);
    });

    it('com menu aberto: barra e checkbox à vista, borda forte e pe-[84px]', async () => {
      const w = mountCard({ selectable: true });
      await barra(w).vm.$emit('menuChange', true);
      expect(w.classes()).toContain('!border-n-strong');
      expect(byId(w, 'select-toggle').classes()).toContain('grid');
      expect(byId(w, 'select-toggle').classes()).not.toContain('hidden');
      expect(w.findComponent(AvatarIniciais).classes()).toContain('invisible');
      expect(byId(w, 'card-actions-wrap').classes()).toContain('!flex');
      expect(byId(w, 'card-title-col').classes()).toContain('pe-[84px]');
      await barra(w).vm.$emit('menuChange', false);
      expect(w.classes()).not.toContain('!border-n-strong');
      expect(byId(w, 'card-actions-wrap').classes()).not.toContain('!flex');
    });

    it('sem menu aberto: barra e pe-[84px] só no group-hover/group-has-[:focus-visible]', () => {
      const w = mountCard();
      const wrap = byId(w, 'card-actions-wrap');
      expect(wrap.classes()).toEqual(
        expect.arrayContaining([
          'hidden',
          'group-hover:flex',
          'group-has-[:focus-visible]:flex',
          'group-focus-visible:flex',
        ])
      );
      expect(wrap.classes()).toContain('[.ramon-drag-lift_&]:!hidden');
      const col = byId(w, 'card-title-col').classes();
      expect(col).toEqual(
        expect.arrayContaining([
          'group-hover:pe-[84px]',
          'group-has-[:focus-visible]:pe-[84px]',
          'group-focus-visible:pe-[84px]',
        ])
      );
      expect(col).not.toContain('pe-[84px]');
      // :has() não casa a própria raiz focável (Tab/j-k): precisa do focus-visible do grupo
      const box = byId(mountCard({ selectable: true }), 'select-toggle');
      expect(box.classes()).toContain('group-focus-visible:grid');
    });

    it('checkbox do P12: forçado com lote ou selected; não selectable = sem checkbox', () => {
      expect(
        byId(
          mountCard({ selectable: true, selected: true }),
          'select-toggle'
        ).classes()
      ).toContain('grid');
      expect(
        byId(
          mountCard({ selectable: true, lote: true }),
          'select-toggle'
        ).classes()
      ).toContain('grid');
      expect(byId(mountCard({ lote: true }), 'select-toggle').exists()).toBe(
        false
      );
    });

    it('assign despacha leads/update com sdr_id e avisa "SDR atualizado"', async () => {
      const store = fakeStore();
      const w = mountCard({}, { store });
      await barra(w).vm.$emit('assign', { campo: 'sdr', agentId: 7 });
      await Promise.resolve();
      expect(store.dispatch).toHaveBeenCalledWith('leads/update', {
        id: 10,
        sdr_id: 7,
      });
      expect(useAlert).toHaveBeenCalledWith('SDR atualizado');
    });

    it('assign de Closer despacha leads/update com closer_id e avisa "Closer atualizado"', async () => {
      const store = fakeStore();
      const w = mountCard({}, { store });
      await barra(w).vm.$emit('assign', { campo: 'closer', agentId: 7 });
      await Promise.resolve();
      expect(store.dispatch).toHaveBeenCalledWith('leads/update', {
        id: 10,
        closer_id: 7,
      });
      expect(useAlert).toHaveBeenCalledWith('Closer atualizado');
    });

    it('assign com falha avisa o erro de salvar', async () => {
      const store = fakeStore();
      store.dispatch.mockRejectedValue(new Error('x'));
      const w = mountCard({}, { store });
      await barra(w).vm.$emit('assign', { campo: 'sdr', agentId: 7 });
      await flushPromises();
      expect(useAlert).toHaveBeenCalledWith(
        expect.stringContaining('Não foi possível salvar')
      );
    });

    it('copyPhone copia o contact_phone e avisa "Telefone copiado"', async () => {
      copyTextToClipboard.mockResolvedValue();
      const w = mountCard({
        lead: { ...lead, contact_phone: '+5548999990000' },
      });
      await barra(w).vm.$emit('copyPhone');
      await flushPromises();
      expect(copyTextToClipboard).toHaveBeenCalledWith('+5548999990000');
      expect(useAlert).toHaveBeenCalledWith('Telefone copiado');
    });

    it('copyPhone com falha avisa que não copiou', async () => {
      copyTextToClipboard.mockRejectedValue(new Error('x'));
      const w = mountCard({ lead: { ...lead, contact_phone: '1' } });
      await barra(w).vm.$emit('copyPhone');
      await flushPromises();
      expect(useAlert).toHaveBeenCalledWith(
        'Não foi possível copiar — tente de novo'
      );
    });

    it('schedule cria a tarefa de follow-up e avisa', async () => {
      const store = fakeStore();
      const w = mountCard({}, { store });
      await barra(w).vm.$emit('schedule', { dueAt: 'D', title: 'T' });
      await flushPromises();
      expect(store.dispatch).toHaveBeenCalledWith('leadTasks/create', {
        leadId: 10,
        title: 'T',
        kind: 'follow_up',
        dueAt: 'D',
      });
      expect(useAlert).toHaveBeenCalledWith('Follow-up agendado');
    });

    it('pode-atribuir só para administrador; agente não', () => {
      expect(
        barra(mountCard({}, { store: fakeStore('administrator') })).props(
          'podeAtribuir'
        )
      ).toBe(true);
      expect(
        barra(mountCard({}, { store: fakeStore('agent') })).props(
          'podeAtribuir'
        )
      ).toBe(false);
      expect(
        barra(mountCard({}, { store: fakeStore() })).props('agents')
      ).toEqual([{ id: 7, name: 'Gabriela' }]);
    });

    it('sla-estourado vem do estadoSla', () => {
      const estourado = {
        ...lead,
        sla: { due_at: new Date(Date.now() - 2 * HORA).toISOString() },
      };
      expect(barra(mountCard({ lead: estourado })).props('slaEstourado')).toBe(
        true
      );
      expect(barra(mountCard()).props('slaEstourado')).toBe(false);
    });

    it('raiz focável: tabindex, testid, data-lead-id, FOCO_ANEL; Enter abre o lead', async () => {
      const w = mountCard();
      expect(w.attributes('tabindex')).toBe('0');
      expect(w.attributes('data-testid')).toBe('lead-card');
      expect(w.attributes('data-lead-id')).toBe('10');
      expect(w.classes()).toEqual(expect.arrayContaining(FOCO_ANEL.split(' ')));
      await w.trigger('keydown.enter');
      expect(w.emitted('openLead')[0][0]).toEqual(lead);
    });
  });

  describe('tecla impressa (GL-16)', () => {
    it('cartão do J/K: "E" no nome (abre a ficha) e a barra à vista com a tecla da conversa', () => {
      const w = mountCard({ focused: true });
      expect(byId(w, 'tecla-ficha').text()).toBe('E');
      expect(byId(w, 'lead-card-body').attributes('aria-keyshortcuts')).toBe(
        'E'
      );
      expect(byId(w, 'card-actions-wrap').classes()).toContain('!flex');
      expect(w.findComponent(AcoesDoCartao).props('teclas')).toBe(true);
    });

    it('cartão fora do J/K: sem tecla (ela agiria em outro cartão)', () => {
      const w = mountCard();
      expect(byId(w, 'tecla-ficha').exists()).toBe(false);
      expect(w.findComponent(AcoesDoCartao).props('teclas')).toBe(false);
    });
  });
});
