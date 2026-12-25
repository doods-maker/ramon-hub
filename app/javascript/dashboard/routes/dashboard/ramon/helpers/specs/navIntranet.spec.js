import {
  secoesIntranet,
  grupoDaRota,
  linkDaAba,
  telasDaPessoa,
  abasNoCabecalho,
} from '../navIntranet';

const mapa = secoes =>
  secoes.map(s => [
    s.label,
    s.grupos.map(g => [g.key, g.abas.map(a => a.name)]),
  ]);

// Inteligência num lugar só (plano 2026-11-22): toda a IA do hub numa seção.
const INTELIGENCIA_ADMIN = [
  'RAMON.NAV.INTELIGENCIA',
  [
    ['ia_visao_geral', ['captain_visao_geral_index']],
    ['ia_como_atende', ['captain_como_ia_atende_index']],
    ['ia_teses', ['ramon_playbooks', 'captain_assistants_responses_index']],
    [
      'ia_assistentes',
      [
        'captain_assistants_create_index',
        'captain_assistants_settings_index',
        'captain_assistants_scenarios_index',
        'captain_ferramentas_index',
      ],
    ],
    ['ia_automacoes', ['captain_automacoes_index']],
    [
      'ia_testar',
      [
        'captain_assistants_playground_index',
        'captain_assistants_casos_teste_index',
      ],
    ],
    [
      'ia_historico',
      [
        'captain_execucoes_index',
        'captain_execucoes_automacoes',
        'captain_ia_uso_index',
        'ramon_registro_acoes',
      ],
    ],
  ],
];

describe('secoesIntranet', () => {
  it('admin: 3 seções, com todas as abas', () => {
    expect(mapa(secoesIntranet(true))).toEqual([
      [
        'RAMON.NAV.OPERACAO',
        [
          ['hoje', ['ramon_index', 'ramon_esteira']],
          ['funil', ['ramon_funil', 'ramon_radar', 'ramon_pos_venda']],
          ['agenda', ['ramon_agenda', 'ramon_reunioes']],
          [
            'clientes',
            [
              'ramon_pessoas',
              'ramon_portal_clientes',
              'ramon_conferencia_fases',
              'ramon_calculos',
              'ramon_protocolos',
              'ramon_validacao_apto',
            ],
          ],
        ],
      ],
      [
        'RAMON.NAV.GESTAO',
        [
          [
            'marketing',
            [
              'ramon_marketing_planner',
              'ramon_marketing_temas',
              'ramon_marketing_comentarios',
              'ramon_marketing_trafego',
              'ramon_marketing_custos',
              'campaigns_whatsapp_index',
            ],
          ],
          [
            'resultados',
            [
              'ramon_painel_time',
              'ramon_extrato',
              'ramon_sla',
              'ramon_relatorios',
              'ramon_bi_escritorio',
              'ramon_tv_link',
            ],
          ],
          [
            'atendimento',
            [
              'account_overview_reports',
              'conversation_reports',
              'agent_reports_index',
              'label_reports_index',
              'inbox_reports_index',
              'team_reports_index',
              'csat_reports',
              'bot_reports',
            ],
          ],
          [
            'configuracoes',
            [
              'ramon_configuracoes',
              'ramon_funil_config',
              'ramon_motivos_perda',
              'ramon_registro_acoes',
              'ramon_quem_ve',
              'ramon_conexoes',
            ],
          ],
        ],
      ],
      INTELIGENCIA_ADMIN,
    ]);
  });

  it('agente: sem Conteúdo e Configurações; Resultados com Painel do time e Extrato', () => {
    const gestao = secoesIntranet(false)[1];
    expect(mapa([gestao])).toEqual([
      [
        'RAMON.NAV.GESTAO',
        [['resultados', ['ramon_painel_time', 'ramon_extrato']]],
      ],
    ]);
    expect(secoesIntranet(false)[0].grupos).toHaveLength(4);
  });
});

describe('painel dos agentes', () => {
  const grupos = painel =>
    secoesIntranet(true, painel)[1].grupos.map(grupo => grupo.key);

  it('só aparece para quem o backend liberou, mesmo sendo admin', () => {
    expect(grupos(false)).not.toContain('agentes');
    expect(grupos(true)).toContain('agentes');
    expect(grupoDaRota('ramon_agentes', true)).toBeUndefined();
    expect(grupoDaRota('ramon_agentes', true, true).key).toBe('agentes');
  });
});

describe('grupoDaRota', () => {
  it.each([
    ['ramon_esteira', 'hoje'],
    ['ramon_pos_venda', 'funil'],
    ['ramon_reuniao', 'agenda'],
    ['ramon_linha_da_vida', 'clientes'],
    ['ramon_lead_dossie', 'clientes'],
    ['ramon_calculos_lead', 'clientes'],
    ['ramon_conferencia_fases', 'clientes'],
    ['ramon_protocolo', 'clientes'],
    ['ramon_relatorios', 'resultados'],
    ['ramon_bi_escritorio', 'resultados'],
    ['ramon_sla', 'resultados'],
    ['ramon_registro_acoes', 'configuracoes'],
  ])('%s acende %s', (rota, grupo) => {
    expect(grupoDaRota(rota, true).key).toBe(grupo);
  });

  it('a aba que acende é a da rota-mãe', () => {
    const clientes = grupoDaRota('ramon_calculos_lead', false);
    const ativa = clientes.abas.find(a =>
      a.names.includes('ramon_calculos_lead')
    );
    expect(ativa.name).toBe('ramon_calculos');
  });

  it('agente não acha grupo de rota só de admin; fora da intranet = nada', () => {
    expect(grupoDaRota('ramon_funil_config', false)).toBeUndefined();
    expect(grupoDaRota('ramon_registro_acoes', false)).toBeUndefined();
    expect(grupoDaRota('ramon_extrato', false).abas).toHaveLength(2);
    expect(grupoDaRota('ramon_external_shortcuts', true)).toBeUndefined();
  });
});

describe('Inteligência', () => {
  it('agente vê FAQs, Testar e Execuções; as 5 telas de configuração somem (decisão 7a)', () => {
    const ia = secoesIntranet(false).find(
      s => s.label === 'RAMON.NAV.INTELIGENCIA'
    );
    expect(mapa([ia])).toEqual([
      [
        'RAMON.NAV.INTELIGENCIA',
        [
          ['ia_visao_geral', ['captain_visao_geral_index']],
          ['ia_teses', ['captain_assistants_responses_index']],
          ['ia_testar', ['captain_assistants_playground_index']],
          ['ia_historico', ['captain_execucoes_index']],
        ],
      ],
    ]);
  });

  it.each([
    ['ramon_playbooks', 'ia_teses'],
    ['captain_assistants_faq_suggestions', 'ia_teses'],
    ['captain_assistants_documents_index', 'ia_teses'],
    ['captain_assistants_guidelines_index', 'ia_assistentes'],
    ['captain_assistants_guardrails_index', 'ia_assistentes'],
    ['captain_tools_index', 'ia_assistentes'],
    ['captain_automacoes_editor', 'ia_automacoes'],
    ['captain_automacoes_execucao', 'ia_automacoes'],
    // IA-20: a aba Caixas saiu do menu; a tela (aberta pelo cartão do assistente) acende Assistentes
    ['captain_assistants_inboxes_index', 'ia_assistentes'],
  ])('%s acende %s', (rota, grupo) => {
    expect(grupoDaRota(rota, true).key).toBe(grupo);
  });

  it('Configurações: a página dos cartões e "Quem vê o quê" acendem o item; agente não acha', () => {
    expect(grupoDaRota('ramon_configuracoes', true).key).toBe('configuracoes');
    expect(grupoDaRota('ramon_quem_ve', true).key).toBe('configuracoes');
    expect(grupoDaRota('ramon_quem_ve', false)).toBeUndefined();
  });

  it.each(['settings_inbox_show', 'settings_teams_edit_members', 'agent_list'])(
    'tela nativa aberta por um cartão (%s) acende Configurações › Todas as configurações',
    rota => {
      const grupo = grupoDaRota(rota, true);
      expect(grupo.key).toBe('configuracoes');
      expect(grupo.abas.find(a => a.names.includes(rota)).name).toBe(
        'ramon_configuracoes'
      );
    }
  );

  it('Registro com tipo=ia é "Mudanças da IA" no Histórico; sem filtro, segue em Configurações', () => {
    const historico = grupoDaRota('ramon_registro_acoes', true, false, {
      tipo: 'ia',
    });
    expect(historico.key).toBe('ia_historico');
    expect(grupoDaRota('ramon_registro_acoes', true).key).toBe('configuracoes');
    expect(
      grupoDaRota('ramon_registro_acoes', true, false, { tipo: 'lead' }).key
    ).toBe('configuracoes');
  });
});

describe('linkDaAba', () => {
  const aba = (grupo, nome) =>
    secoesIntranet(true)
      .flatMap(s => s.grupos)
      .find(g => g.key === grupo)
      .abas.find(a => a.name === nome);

  it('aba comum vai direto para a rota', () => {
    expect(
      linkDaAba(aba('ia_visao_geral', 'captain_visao_geral_index'))
    ).toEqual({ name: 'captain_visao_geral_index', params: {}, query: {} });
  });

  it('aba de assistente passa pelo resolvedor do Captain (lembra o último assistente)', () => {
    const faqs = aba('ia_teses', 'captain_assistants_responses_index');
    expect(linkDaAba(faqs)).toEqual({
      name: 'captain_assistants_index',
      params: { navigationPath: 'captain_assistants_responses_index' },
      query: {},
    });
  });

  it('Mudanças da IA abre o Registro já filtrado', () => {
    expect(
      linkDaAba(aba('ia_historico', 'ramon_registro_acoes')).query
    ).toEqual({ tipo: 'ia' });
  });
});

describe('Campanhas e relatórios nativos na Intranet (2026-11-22)', () => {
  it.each([
    ['campaigns_whatsapp_index', 'marketing'],
    ['account_overview_reports', 'atendimento'],
    ['conversation_reports', 'atendimento'],
    ['agent_reports_show', 'atendimento'],
    ['inbox_reports_index', 'atendimento'],
    ['label_reports', 'atendimento'],
    ['team_reports_show', 'atendimento'],
    ['csat_reports', 'atendimento'],
    ['bot_reports', 'atendimento'],
    ['label_reports_show', 'atendimento'],
    ['agent_reports', 'atendimento'],
  ])('%s acende %s', (rota, grupo) => {
    expect(grupoDaRota(rota, true).key).toBe(grupo);
  });

  it('SLA nativo (plano pago) sai do menu: o nosso é Resultados → SLA', () => {
    expect(grupoDaRota('sla_reports', true)).toBeUndefined();
    expect(grupoDaRota('sla_list', true)).toBeUndefined();
  });

  it('agente não vê relatórios nativos nem campanhas (rotas só de admin)', () => {
    expect(grupoDaRota('conversation_reports', false)).toBeUndefined();
    expect(grupoDaRota('campaigns_whatsapp_index', false)).toBeUndefined();
  });
});

describe('Conteúdo para a advogada', () => {
  const marketing = (admin, juridico) =>
    secoesIntranet(admin, false, juridico)
      .flatMap(s => s.grupos)
      .find(g => g.key === 'marketing')
      ?.abas.map(a => a.name);

  it('agente do jurídico vê só Marketing › Planner e Temas', () => {
    expect(marketing(false, true)).toEqual([
      'ramon_marketing_planner',
      'ramon_marketing_temas',
    ]);
    expect(
      grupoDaRota('ramon_marketing_planner', false, false, {}, true).key
    ).toBe('marketing');
  });

  it('agente sem jurídico não vê Marketing; admin segue vendo tudo', () => {
    expect(marketing(false, false)).toBeUndefined();
    expect(marketing(true, false)).toHaveLength(6);
  });
});

describe('Clientes: Protocolos e Validação de apto (CL-11)', () => {
  const clientes = (admin, juridico) =>
    secoesIntranet(admin, false, juridico)
      .flatMap(s => s.grupos)
      .find(g => g.key === 'clientes')
      .abas.map(a => a.name);
  const SO_JURIDICO = ['ramon_protocolos', 'ramon_validacao_apto'];

  it('SDR/Closer (agente fora do jurídico) não vê as duas abas', () => {
    expect(clientes(false, false)).toEqual([
      'ramon_pessoas',
      'ramon_portal_clientes',
      'ramon_conferencia_fases',
      'ramon_calculos',
    ]);
    expect(grupoDaRota('ramon_protocolo', false)).toBeUndefined();
  });

  it('time advogados e admin seguem vendo', () => {
    expect(clientes(false, true)).toEqual(expect.arrayContaining(SO_JURIDICO));
    expect(clientes(true, false)).toEqual(expect.arrayContaining(SO_JURIDICO));
    expect(grupoDaRota('ramon_protocolo', false, false, {}, true).key).toBe(
      'clientes'
    );
  });
});

// Quem vê o quê (Configurações): as telas de cada pessoa saem do mesmo filtro do menu.
const pessoa = extra => ({
  id: 1,
  nome: 'Fulana',
  admin: false,
  juridico: false,
  painel: false,
  times: [],
  caixas: [],
  ...extra,
});
const abas = p => telasDaPessoa(p).flatMap(g => g.abas.map(a => a.name));

describe('telasDaPessoa (o mesmo filtro do menu da Intranet)', () => {
  it('admin vê as mesmas abas que o menu mostra a um admin', () => {
    const menu = secoesIntranet(true, true, false)
      .flatMap(s => s.grupos)
      .flatMap(g => g.abas.map(a => a.name));
    expect(abas(pessoa({ admin: true, painel: true }))).toEqual(menu);
  });

  it('agente não vê Configurações; jurídico ganha Protocolos; painel só para quem foi liberado', () => {
    const agente = abas(pessoa());
    expect(agente).not.toContain('ramon_configuracoes');
    expect(agente).not.toContain('ramon_protocolos');
    expect(abas(pessoa({ juridico: true }))).toContain('ramon_protocolos');
    expect(abas(pessoa({ admin: true }))).not.toContain('ramon_agentes');
    expect(abas(pessoa({ admin: true, painel: true }))).toContain(
      'ramon_agentes'
    );
  });

  it('agrupa por item do menu, com o rótulo de cada aba', () => {
    const hoje = telasDaPessoa(pessoa()).find(g => g.key === 'hoje');
    expect(hoje).toEqual({
      key: 'hoje',
      label: 'RAMON.NAV.HOJE',
      abas: [
        { name: 'ramon_index', label: 'RAMON.NAV.OVERVIEW' },
        { name: 'ramon_esteira', label: 'RAMON.NAV.ESTEIRA' },
      ],
    });
  });
});

// 7.1: onde moram as abas do item. Item só com telas nossas (todas com a PaginaIntranet):
// no cabeçalho da página. Item com qualquer tela nativa: na faixa do topo, em todas as telas
// dele, para as abas não pularem de lugar dentro do mesmo item. Decide pela rota, sem estado.
describe('abasNoCabecalho', () => {
  it.each([
    ['ramon_funil'],
    ['ramon_radar'],
    ['ramon_lead_dossie'],
    ['ramon_esteira'],
    ['ramon_extrato'],
    ['captain_execucoes_index'],
  ])('%s: item só com telas nossas, abas no cabeçalho', rota => {
    expect(abasNoCabecalho(rota)).toBe(true);
  });

  it.each([
    // Marketing tem Campanhas WhatsApp (nativa)
    ['ramon_marketing_planner'],
    ['campaigns_whatsapp_index'],
    // Configurações abre as telas nativas pelos cartões
    ['ramon_funil_config'],
    ['agent_list'],
    // Teses tem FAQs (Captain nativo); Ações tem as telas do assistente
    ['ramon_playbooks'],
    ['captain_ferramentas_index'],
    // Atendimento: relatórios nativos
    ['conversation_reports'],
  ])('%s: item com tela nativa, abas na faixa do topo', rota => {
    expect(abasNoCabecalho(rota)).toBe(false);
  });

  it('Registro com tipo=ia é do Histórico da IA (só telas nossas); sem query, de Configurações', () => {
    expect(abasNoCabecalho('ramon_registro_acoes', { tipo: 'ia' })).toBe(true);
    expect(abasNoCabecalho('ramon_registro_acoes', {})).toBe(false);
  });

  it('rota fora do menu da Intranet (Funil das Conversas) não leva abas', () => {
    expect(abasNoCabecalho('kanban_board')).toBe(false);
    expect(abasNoCabecalho(undefined)).toBe(false);
  });
});
