import { mount } from '@vue/test-utils';
import LeadListView from '../LeadListView.vue';
import { SELECIONADO_LINHA } from '../../../helpers/ui';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (key, p) => (p ? `${key} ${JSON.stringify(p)}` : key) }),
}));

const stages = [
  { id: 1, name: 'Novo', color: '#a00', stalled_after_days: 5 },
  { id: 2, name: 'Triagem', color: '#0a0' },
];

const diasAtras = n => new Date(Date.now() - n * 86400000).toISOString();
const emDias = n => new Date(Date.now() + n * 86400000).toISOString();

const leads = [
  {
    id: 10,
    name: 'Bia',
    lead_stage_id: 1,
    position: 1,
    value: 4800,
    sdr_name: 'Edu',
    closer_name: 'Ramon',
    thesis_name: 'Auxílio-acidente',
    conversation_id: 77,
    stage_entered_at: diasAtras(3),
    next_task_due_at: emDias(2),
    next_task_title: 'Retomar',
  },
  {
    id: 11,
    name: 'Ana',
    lead_stage_id: 2,
    position: 1,
    value: null,
    sdr_name: null,
    thesis_name: null,
    stage_entered_at: new Date().toISOString(),
  },
  {
    id: 12,
    name: 'Caio',
    lead_stage_id: 1,
    position: 0,
    value: 300,
    sdr_name: 'Edu',
    closer_name: null,
    stage_entered_at: diasAtras(9),
    next_task_due_at: diasAtras(1),
    next_task_title: 'Ligar',
    sla: { due_at: diasAtras(1), replied_at: null },
    stalled: true,
  },
];

const mountList = (props = {}) =>
  mount(LeadListView, {
    props: { leads, stages, selectedLeadIds: [11], ...props },
    global: { mocks: { $t: (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k) } },
  });

const rows = w => w.findAll('[data-testid="list-row"]');
const nomes = w => rows(w).map(r => r.find('[data-testid="list-nome"]').text());
const sort = (w, k) => w.find(`[data-testid="list-sort-${k}"]`);

describe('LeadListView', () => {
  it('ordena por Etapa ↑ (ordem do quadro) por padrão, com aria-sort ascending no th da Etapa', () => {
    const w = mountList();
    // etapa 1: Caio (9 dias na etapa) antes de Bia (3); etapa 2: Ana
    expect(nomes(w)).toEqual(['Caio', 'Bia', 'Ana']);
    expect(
      sort(w, 'stage').element.closest('th').getAttribute('aria-sort')
    ).toBe('ascending');
    expect(
      sort(w, 'value').element.closest('th').getAttribute('aria-sort')
    ).toBe('none');
  });

  it('colunas na ordem e larguras do mockup: 40, 240, 139, auto, 96, 156, 196, 80, 44; tabela com min-w-[1051px]', () => {
    const w = mountList();
    const cols = w.findAll('col').map(c => c.classes().join(' '));
    expect(cols).toEqual([
      'w-10',
      'w-60',
      'w-[139px]',
      '',
      'w-24',
      'w-[156px]',
      'w-[196px]',
      'w-20',
      'w-11',
    ]);
    expect(w.find('table').classes()).toContain('min-w-[1051px]');
  });

  it('ordena por valor ao clicar no header (asc, depois desc)', async () => {
    const w = mountList();
    await sort(w, 'value').trigger('click');
    expect(nomes(w)[0]).toBe('Ana'); // sem valor = 0
    await sort(w, 'value').trigger('click');
    expect(nomes(w)[0]).toBe('Bia');
  });

  it('não existem colunas SDR, Closer e Telefone; o texto da linha não tem o telefone', () => {
    const w = mountList({
      leads: [{ ...leads[0], contact_phone: '+554899' }],
    });
    ['sdr', 'closer', 'phone'].forEach(k =>
      expect(sort(w, k).exists()).toBe(false)
    );
    expect(sort(w, 'responsavel').exists()).toBe(true);
    expect(rows(w)[0].text()).not.toContain('+554899');
  });

  it('Responsável é um só (Closer, senão SDR, senão IA)', () => {
    const w = mountList();
    const resp = r =>
      r.find('[data-testid="list-responsavel"] .truncate').text();
    // Caio: SDR Edu; Bia: Closer Ramon; Ana: IA
    expect(rows(w).map(resp)).toEqual(['Edu', 'Ramon', 'RAMON.KANBAN.LIST.IA']);
  });

  it('Responsável IA: avatar tipo ia + "IA"; pessoa: avatar 20 + nome', () => {
    const w = mountList();
    const avatares = r =>
      r.find('[data-testid="list-responsavel"]').findComponent({
        name: 'AvatarIniciais',
      });
    const [caio, , ana] = rows(w);
    expect(avatares(ana).props('tipo')).toBe('ia');
    expect(avatares(ana).props('tamanho')).toBe(20);
    expect(avatares(caio).props('tipo')).toBe('pessoa');
    expect(avatares(caio).props('tamanho')).toBe(20);
  });

  it('Valor: mono à direita sem centavos ("R$ 4.800"); sem valor = "Sem valor", nunca "—" nem n-blue-11', () => {
    const w = mountList();
    const valores = w.findAll('[data-testid="list-value"]');
    // Caio 300, Bia 4800, Ana sem valor
    expect(valores[1].text().replace(/\s/g, ' ')).toBe('R$ 4.800');
    expect(valores[1].classes()).toEqual(
      expect.arrayContaining(['font-mono', 'text-right', 'text-n-slate-12'])
    );
    expect(valores[2].text()).toBe('RAMON.KANBAN.CARD.SEM_VALOR');
    expect(valores[2].html()).not.toContain('n-blue-11');
    expect(valores[2].text()).not.toContain('—');
  });

  it('próximo passo atrasado em atenção-texto com "· atrasado"; sem tarefa, "Sem próximo passo"', () => {
    const w = mountList();
    const passos = w.findAll('[data-testid="list-passo"]');
    // Caio atrasado, Bia futuro, Ana vazio
    expect(passos[0].text()).toContain('PASSO_ATRASADO');
    expect(passos[0].classes()).toContain(
      'text-[rgb(var(--ramon-atencao-texto))]'
    );
    expect(passos[1].classes()).not.toContain(
      'text-[rgb(var(--ramon-atencao-texto))]'
    );
    expect(passos[2].text()).toBe('RAMON.KANBAN.CARD.SEM_PROXIMO_PASSO');
  });

  it('risco no inset da 1ª célula: perigo e alerta', () => {
    const w = mountList({
      leads: [
        leads[2], // SLA estourado = perigo
        { ...leads[0], next_task_due_at: '2020-01-01T09:00:00Z' }, // alerta
        leads[1], // nada
      ],
    });
    const primeira = r => r.find('td');
    const [perigo, alerta, nada] = rows(w);
    expect(primeira(perigo).classes().join(' ')).toContain(
      'inset_3px_0_0_rgb(var(--ramon-perigo-texto))'
    );
    expect(primeira(alerta).classes().join(' ')).toContain(
      'inset_3px_0_0_rgb(var(--ramon-atencao-texto))'
    );
    expect(primeira(nada).classes().join(' ')).not.toContain('inset_3px');
  });

  it('linha marcada com risco: o filete recua 2 px e não cobre o anel da seleção', () => {
    const w = mountList({ leads: [leads[2]], selectedLeadIds: [12] });
    const classes = rows(w)[0].find('td').classes().join(' ');
    expect(classes).not.toContain('shadow-[inset_3px');
    expect(classes).toContain(
      'linear-gradient(to_right,transparent_2px,rgb(var(--ramon-perigo-texto))_2px'
    );
  });

  it('SLA na célula Lead com a mesma pílula do cartão (sla-pill)', () => {
    const w = mountList();
    const [caio, bia] = rows(w);
    expect(caio.find('[data-testid="sla-pill"]').exists()).toBe(true);
    expect(bia.find('[data-testid="sla-pill"]').exists()).toBe(false);
  });

  it('Tese mostra thesis_name com title igual', () => {
    const w = mountList();
    const tese = rows(w)[1].find('[data-testid="list-tese"]');
    expect(tese.text()).toBe('Auxílio-acidente');
    expect(tese.attributes('title')).toBe('Auxílio-acidente');
  });

  it('Na etapa em mono à direita ("3d", "agora"); ordenar: menos dias primeiro no ↑, inverte no 2º clique', async () => {
    const w = mountList();
    const idade = r => r.find('[data-testid="list-age"]');
    // ordem por etapa: Caio(9d), Bia(3d), Ana(agora)
    expect(idade(rows(w)[1]).text()).toBe('RAMON.KANBAN.CARD.AGE {"days":3}');
    expect(idade(rows(w)[2]).text()).toBe('RAMON.KANBAN.CARD.AGE_NOW');
    expect(idade(rows(w)[1]).classes()).toEqual(
      expect.arrayContaining(['font-mono', 'text-right'])
    );
    await sort(w, 'age').trigger('click');
    expect(nomes(w)).toEqual(['Ana', 'Bia', 'Caio']);
    await sort(w, 'age').trigger('click');
    expect(nomes(w)).toEqual(['Caio', 'Bia', 'Ana']);
  });

  it('próximo passo: vazio por último no ↑', async () => {
    const w = mountList();
    await sort(w, 'next').trigger('click');
    expect(nomes(w)).toEqual(['Caio', 'Bia', 'Ana']);
  });

  it('a ação de conversa emite openConversation sem abrir o lead; sem conversa, sem botão', async () => {
    const w = mountList();
    const botoes = w.findAll('[data-testid="open-conversation"]');
    expect(botoes).toHaveLength(1); // só Bia tem conversa
    await botoes[0].trigger('click');
    expect(w.emitted().openConversation[0]).toEqual([77]);
    expect(w.emitted().openLead).toBeFalsy();
  });

  it('clicar na linha emite openLead', async () => {
    const w = mountList();
    await rows(w)[0].trigger('click');
    expect(w.emitted().openLead[0][0].name).toBe('Caio');
  });

  it('Enter na linha emite openLead', async () => {
    const w = mountList();
    expect(rows(w)[0].attributes('tabindex')).toBe('0');
    await rows(w)[0].trigger('keydown.enter');
    expect(w.emitted().openLead[0][0].name).toBe('Caio');
  });

  it('checkbox emite toggleSelect sem abrir a gaveta', async () => {
    const w = mountList();
    await w.find('[data-testid="list-select-toggle"]').trigger('click');
    expect(w.emitted().toggleSelect).toBeTruthy();
    expect(w.emitted().openLead).toBeFalsy();
  });

  it('marca o checkbox das linhas selecionadas (ordem por etapa: Ana é a 3ª)', () => {
    const w = mountList();
    const checks = w.findAll('[data-testid="list-select-toggle"]');
    expect(checks[2].classes()).toContain('bg-n-brand');
    expect(checks[0].classes()).not.toContain('bg-n-brand');
  });

  it('Selecionar todos: emite selectMany com os ids na ordem da tela; com todos marcados, emite clearSelection', async () => {
    const w = mountList({ selectedLeadIds: [] });
    await w.find('[data-testid="list-select-all"]').trigger('click');
    expect(w.emitted().selectMany[0]).toEqual([[12, 10, 11]]);
    const todos = mountList({ selectedLeadIds: [10, 11, 12] });
    await todos.find('[data-testid="list-select-all"]').trigger('click');
    expect(todos.emitted().clearSelection).toBeTruthy();
    expect(todos.emitted().selectMany).toBeFalsy();
  });

  it('Selecionar todos fica aria-checked "mixed" com parte marcada', () => {
    const attr = ids =>
      mountList({ selectedLeadIds: ids })
        .find('[data-testid="list-select-all"]')
        .attributes('aria-checked');
    expect(attr([])).toBe('false');
    expect(attr([11])).toBe('mixed');
    expect(attr([10, 11, 12])).toBe('true');
  });

  it('mostra o vazio quando não há leads', () => {
    const w = mountList({ leads: [] });
    expect(w.find('[data-testid="list-empty"]').exists()).toBe(true);
  });

  it('cabeçalho 12/16/500 numa linha: o botão não herda o text-sm do _base.scss; nowrap em todo th e td', () => {
    const w = mountList();
    w.findAll('th').forEach(th =>
      expect(th.classes()).toContain('whitespace-nowrap')
    );
    w.findAll('td').forEach(td =>
      expect(td.classes()).toContain('whitespace-nowrap')
    );
    const solto = sort(w, 'age').classes();
    expect(solto).toEqual(
      expect.arrayContaining([
        'text-xs',
        'leading-4',
        'font-medium',
        'text-n-slate-11',
      ])
    );
    const ordenado = sort(w, 'stage').classes();
    expect(ordenado).toEqual(
      expect.arrayContaining([
        'text-xs',
        'leading-4',
        'font-semibold',
        'text-n-slate-12',
      ])
    );
    expect(ordenado).not.toContain('font-medium');
    expect(ordenado).not.toContain('text-n-slate-11');
  });

  // entre etapas diferentes o desempate é a ordem das etapas, nos dois sentidos de entrada (comparador simétrico)
  it('desempate entre etapas: a ordem das etapas, não o tempo, seja qual for a ordem de entrada', async () => {
    const etapas = [
      { id: 1, name: 'Novo' },
      { id: 7, name: 'Fechado', is_won: true },
    ];
    const novo = {
      id: 1,
      name: 'Ana',
      lead_stage_id: 1,
      stage_entered_at: diasAtras(9),
      value: 10,
    };
    const fechado = {
      id: 2,
      name: 'Bia',
      lead_stage_id: 7,
      stage_entered_at: diasAtras(1),
      value: 10,
    };
    // empate no valor: só o desempate decide
    const ordem = async lista => {
      const w = mountList({
        leads: lista,
        stages: etapas,
        selectedLeadIds: [],
      });
      await sort(w, 'value').trigger('click');
      return nomes(w);
    };
    expect(await ordem([novo, fechado])).toEqual(['Ana', 'Bia']);
    expect(await ordem([fechado, novo])).toEqual(['Ana', 'Bia']);
  });

  // FU-02: o desempate é a ordem da coluna (tempo na etapa), não a posição antiga
  it('desempate pela ordem da coluna sempre ↑, também com a ordem principal ↓', async () => {
    const lead = (id, name, dias, position, value) => ({
      id,
      name,
      lead_stage_id: 1,
      stage_entered_at: diasAtras(dias),
      position,
      value,
    });
    const empate = [
      lead(1, 'Zé', 1, 0, 100),
      lead(2, 'Yara', 2, 5, 100),
      lead(3, 'Xavier', 3, 9, 50),
    ];
    const w = mountList({ leads: empate, selectedLeadIds: [] });
    await sort(w, 'value').trigger('click');
    expect(nomes(w)).toEqual(['Xavier', 'Yara', 'Zé']);
    await sort(w, 'value').trigger('click');
    expect(nomes(w)).toEqual(['Yara', 'Zé', 'Xavier']);
  });

  describe('fila aberta (ordemDoServidor)', () => {
    const naFila = [leads[2], leads[0], leads[1]];

    it('mantém a ordem recebida até a pessoa clicar numa coluna', async () => {
      const w = mountList({
        leads: [leads[1], leads[2], leads[0]],
        ordemDoServidor: true,
      });
      expect(nomes(w)).toEqual(['Ana', 'Caio', 'Bia']);
      w.findAll('th[aria-sort]').forEach(th =>
        expect(th.attributes('aria-sort')).toBe('none')
      );
      await sort(w, 'name').trigger('click');
      expect(nomes(w)).toEqual(['Ana', 'Bia', 'Caio']);
    });

    it('diz por que o caso está ali: prescrição (por longe que esteja) e documentos', () => {
      const caso = {
        ...leads[0],
        dcb_em: diasAtras(365 * 4).slice(0, 10),
        docs_received: 2,
        docs_total: 6,
      };
      const linha = mountList({
        leads: [caso, ...naFila.slice(2)],
        ordemDoServidor: true,
      });
      expect(linha.find('[data-testid="list-prescricao"]').text()).toContain(
        'RAMON.KANBAN.CARD.PRESCRIPTION_SOON'
      );
      expect(linha.find('[data-testid="list-docs"]').text()).toBe(
        'RAMON.FUNIL.FILAS.DOCS {"received":2,"total":6}'
      );
      expect(
        rows(linha)[1].find('[data-testid="list-prescricao"]').exists()
      ).toBe(false);
      // fora da fila a lista continua como era
      const comum = mountList({ leads: [caso] });
      expect(comum.find('[data-testid="list-prescricao"]').exists()).toBe(
        false
      );
      expect(comum.find('[data-testid="list-docs"]').exists()).toBe(false);
    });
  });

  it('na fila, ganho sem tese mostra o selo "Sem tese"; aberto sem tese, não', () => {
    const etapas = [stages[0], { id: 7, name: 'Fechado', is_won: true }];
    const w = mountList({
      ordemDoServidor: true,
      stages: etapas,
      leads: [
        { ...leads[1], lead_stage_id: 7 },
        { ...leads[0], lead_stage_id: 7 },
        { ...leads[1], id: 13, lead_stage_id: 1 },
      ],
    });
    const selos = rows(w).filter(r =>
      r.find('[data-testid="list-sem-tese"]').exists()
    );
    expect(selos).toHaveLength(1);
    expect(selos[0].text()).toContain('RAMON.FUNIL.FILAS.SEM_TESE');
    expect(selos[0].find('[data-testid="list-nome"]').text()).toBe('Ana');
  });

  it('mostra o selo da validação do jurídico', () => {
    const w = mountList({
      leads: [
        { ...leads[0], apto_situacao: 'aguardando', apto_dias_restantes: 0 },
      ],
    });
    expect(w.find('[data-testid="selo-validacao"]').text()).toContain(
      'RAMON.APTO.SELO.HOJE'
    );
  });

  it('FU-13: a linha marcada para o lote muda de cara (fundo + anel)', () => {
    const w = mountList({ selectedLeadIds: [11] });
    const marcada = rows(w).find(
      r =>
        r
          .find('[data-testid="list-select-toggle"]')
          .attributes('aria-checked') === 'true'
    );
    const solta = rows(w).find(
      r =>
        r
          .find('[data-testid="list-select-toggle"]')
          .attributes('aria-checked') === 'false'
    );
    expect(marcada.classes()).toEqual(
      expect.arrayContaining(SELECIONADO_LINHA.split(' '))
    );
    // smoke 10/12: pseudo-elemento num <tr> vira célula anônima da tabela; a linha
    // anda ~190 px e sobra uma célula no fim. Na linha, nada de ::before/::after.
    expect(
      marcada.classes().filter(c => /(^|:)(before|after):/.test(c))
    ).toEqual([]);
    expect(marcada.classes().some(c => c.startsWith('shadow-[inset_'))).toBe(
      true
    );
    // mesma quantidade de células da linha solta (e do cabeçalho)
    expect(marcada.findAll('td')).toHaveLength(solta.findAll('td').length);
    expect(marcada.findAll('td')).toHaveLength(w.findAll('thead th').length);
    expect(solta.classes()).not.toContain('bg-n-blue-9/[0.08]');
    // o hover cinza não apaga o azul da marcada; a solta continua com ele
    expect(marcada.classes()).not.toContain('hover:bg-n-hover');
    expect(solta.classes()).toContain('hover:bg-n-hover');
  });
});
