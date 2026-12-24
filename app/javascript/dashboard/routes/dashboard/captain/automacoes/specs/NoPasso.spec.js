import { withFullI18n } from 'test-i18n';
import { mount } from '@vue/test-utils';
import en from 'dashboard/i18n/locale/en/ramon.json';
import AvatarIniciais from 'dashboard/routes/dashboard/ramon/components/AvatarIniciais.vue';
import NoPasso from '../NoPasso.vue';

withFullI18n();

const F = en.CAPTAIN_RAMON.FLUXOS;
const GETTERS = {
  'inboxes/getInboxes': [{ id: 1, name: 'Comercial' }],
  'labels/getLabels': [{ id: 1, title: 'auxilio-acidente', color: '#EA580C' }],
  'agents/getAgents': [{ id: 41, name: 'Larissa Prado' }],
  'leadConfig/getStages': [{ id: 7, name: 'Documentos' }],
};
vi.mock('dashboard/composables/store', () => ({
  useMapGetter: nome => ({ value: GETTERS[nome] ?? [] }),
}));

const montar = props =>
  mount(NoPasso, {
    props: {
      id: 'n1',
      tipo: 'se',
      config: { condicoes: [] },
      estado: 'aceso',
      somenteLeitura: true,
      ...props,
    },
    global: { stubs: { Handle: true } },
  });

describe('NoPasso — webhook', () => {
  it('mostra só o host, sem caminho nem token', () => {
    const w = montar({
      tipo: 'webhook',
      config: { url: 'https://hook.make.com/abc123?token=x' },
    });
    expect(w.text()).toContain('hook.make.com');
    expect(w.text()).not.toContain('abc123');
    expect(w.text()).not.toContain('token');
  });
});

describe('NoPasso — esperar', () => {
  it('singular com 1 (1 dia, não "1 dias")', () => {
    const um = montar({
      tipo: 'esperar',
      config: { quantidade: 1, unidade: 'dias' },
    });
    const dois = montar({
      tipo: 'esperar',
      config: { quantidade: 2, unidade: 'dias' },
    });
    expect(um.text()).toMatch(/1 day\b/);
    expect(dois.text()).toMatch(/2 days/);
  });
  it('antes da reunião diz que conta para trás', () => {
    const w = montar({
      tipo: 'esperar',
      config: { antes_de: 'reuniao', quantidade: 24, unidade: 'horas' },
    });
    expect(w.text()).toContain('24 hours before the meeting');
  });

  it('SLA da caixa e "depois da criação da conversa" (B4.2)', () => {
    const sla = montar({
      tipo: 'esperar',
      config: { desde: 'conversa', prazo: 'sla_caixa' },
    });
    const conversa = montar({
      tipo: 'esperar',
      config: { desde: 'conversa', quantidade: 60, unidade: 'minutos' },
    });
    expect(sla.text()).toContain('The inbox SLA');
    expect(conversa.text()).toContain(
      '60 minutes after the conversation was created'
    );
  });

  it('escalada da caixa no expediente diz que conta minutos de expediente (GL-17)', () => {
    const w = montar({
      tipo: 'esperar',
      config: {
        desde: 'conversa',
        prazo: 'escalada_caixa',
        calendario: 'expediente',
      },
    });
    expect(w.text()).toContain(F.PAINEL.ESPERAR_ESCALADA);
    expect(w.text()).toContain(F.NO.NO_EXPEDIENTE);
  });
});

describe('NoPasso — rotina', () => {
  it('mostra o nome da rotina escolhida', () => {
    const w = montar({
      tipo: 'rotina',
      config: { rotina: 'abrir_caso_advbox' },
    });
    expect(w.text()).toContain('Open the case in ADVBOX');
  });
});

describe('NoPasso — Horário da conta', () => {
  it('diz a hora ou o intervalo', () => {
    const dia = montar({
      tipo: 'gatilho',
      config: { tipo: 'horario_conta', hora: '08:00' },
    });
    const intervalo = montar({
      tipo: 'gatilho',
      config: { tipo: 'horario_conta', a_cada_minutos: 5 },
    });
    expect(dia.text()).toContain('08:00');
    expect(intervalo.text()).toContain('every 5 min');
  });
});

describe('NoPasso — pele LiderHub', () => {
  it('nó de 440 com bloco de ícone 40 na cor do tipo, sem o filete do gatilho', () => {
    const w = montar({
      tipo: 'gatilho',
      config: { tipo: 'contrato_assinado' },
      estado: '',
      somenteLeitura: false,
    });
    expect(w.get('[data-testid="no-n1"]').classes()).toEqual(
      expect.arrayContaining(['w-[440px]', 'p-4', 'rounded-xl'])
    );
    expect(w.get('[data-testid="no-n1"]').classes()).not.toContain(
      'border-l-4'
    );
    const bloco = w.get('[data-testid="no-n1-icone"]');
    expect(bloco.classes()).toEqual(
      expect.arrayContaining([
        'size-10',
        'bg-n-sunken',
        'text-[rgb(var(--ramon-no-gatilho))]',
      ])
    );
    expect(bloco.find('i').classes()).toEqual(
      expect.arrayContaining(['i-lucide-signature', 'size-5'])
    );
  });
  it('rótulo de seção em caixa alta acima do nó', () => {
    const w = montar({
      tipo: 'nota_privada',
      config: { texto: 'x' },
      secao: { secao: 'ENTAO', n: 1, compacto: false },
    });
    expect(w.get('[data-testid="no-n1-secao"]').text()).toBe('Then · 1');
  });
  it('execução: nó fora do caminho fica a 35%; o do caminho não', () => {
    expect(
      montar({ estado: 'apagado' }).get('[data-testid="no-n1"]').classes()
    ).toContain('opacity-[.35]');
    expect(
      montar({ estado: 'aceso' }).get('[data-testid="no-n1"]').classes()
    ).not.toContain('opacity-[.35]');
  });
  it('menu ⋯: aria-expanded/haspopup e Esc fecha', async () => {
    const w = montar({ somenteLeitura: false });
    const botao = w.get('[data-testid="no-n1-opcoes"]');
    expect(botao.attributes('aria-haspopup')).toBe('menu');
    expect(botao.attributes('aria-expanded')).toBe('false');
    await botao.trigger('click');
    expect(botao.attributes('aria-expanded')).toBe('true');
    await botao.trigger('keydown', { key: 'Escape' });
    expect(botao.attributes('aria-expanded')).toBe('false');
  });
  it('compacto: 204, bloco 28, sem ⋯', () => {
    const w = montar({
      tipo: 'parar',
      config: {},
      secao: { secao: 'SENAO', compacto: true },
      somenteLeitura: false,
    });
    expect(w.get('[data-testid="no-n1"]').classes()).toContain('w-[204px]');
    expect(w.get('[data-testid="no-n1-icone"]').classes()).toContain('size-7');
    expect(w.find('[data-testid="no-n1-opcoes"]').exists()).toBe(false);
  });
  it('título = nome do passo; vazio = nome da ação', () => {
    expect(
      montar({ tipo: 'nota_privada', config: { rotulo: 'Aviso' } }).text()
    ).toContain('Aviso');
    expect(
      montar({
        tipo: 'acao_chatwoot',
        config: { acoes: [{ action_name: 'assign_agent', action_params: [] }] },
      }).text()
    ).toContain(F.ACOES_CHATWOOT.assign_agent);
  });
  it('atribuir: sem pessoa "Ninguém escolhido"; com pessoa avatar 20 + nome', () => {
    expect(
      montar({
        tipo: 'acao_chatwoot',
        config: { acoes: [{ action_name: 'assign_agent', action_params: [] }] },
      }).text()
    ).toContain('No one chosen');
    const w = montar({
      tipo: 'acao_chatwoot',
      config: { acoes: [{ action_name: 'assign_agent', action_params: [41] }] },
    });
    expect(w.text()).toContain('Larissa Prado');
    expect(w.findComponent(AvatarIniciais).props()).toMatchObject({
      nome: 'Larissa Prado',
      tamanho: 20,
    });
  });
  it('SE de 1 condição: título = campo; detalhe = operador + etiqueta em chip com a cor dela', () => {
    const w = montar({
      tipo: 'se',
      config: {
        condicoes: [
          { campo: 'etiquetas', operador: 'contem', valor: 'auxilio-acidente' },
        ],
      },
    });
    expect(w.text()).toContain(F.CAMPOS.etiquetas);
    expect(w.text()).toContain(F.OPERADORES.contem);
    expect(w.get('.ramon-stage-pill').attributes('style')).toContain(
      '--stage: #EA580C'
    );
  });
  it('escolha: "pela <campo> · N casos + outro"', () => {
    const w = montar({
      tipo: 'escolha',
      config: {
        campo: 'origem',
        casos: [{ chave: 'c1' }, { chave: 'c2' }, { chave: 'c3' }],
      },
    });
    expect(w.text()).toContain('by');
    expect(w.text()).toContain(F.CAMPOS.origem);
    expect(w.text()).toContain('3 cases + other');
  });
  it('Parar diz o que faz (SENÃO × OUTRO); Mover etapa diz "para <etapa>"', () => {
    expect(
      montar({
        tipo: 'parar',
        config: {},
        secao: { secao: 'SENAO', compacto: true },
      }).text()
    ).toContain('Ends the run here.');
    expect(
      montar({
        tipo: 'parar',
        config: {},
        secao: { secao: 'OUTRO', compacto: true },
      }).text()
    ).toContain('No case matched.');
    expect(
      montar({ tipo: 'mover_etapa', config: { etapa_id: 7 } }).text()
    ).toContain('to Documentos');
  });
  it('compacto de atribuir: só o nome, sem avatar', () => {
    const w = montar({
      tipo: 'acao_chatwoot',
      config: { acoes: [{ action_name: 'assign_agent', action_params: [41] }] },
      secao: { secao: 'CASO', rotulo: 'x', compacto: true },
    });
    expect(w.text()).toContain('Larissa Prado');
    expect(w.findComponent(AvatarIniciais).exists()).toBe(false);
  });
  it('gatilho com caixa: "Só na caixa" + chip da caixa', () => {
    const w = montar({
      tipo: 'gatilho',
      config: { tipo: 'conversa_criada', caixa_ids: [1] },
    });
    expect(w.text()).toContain('Only in the inbox');
    expect(w.text()).toContain('Comercial');
  });
  it('mensagem ao cliente traz "Vai como rascunho"', () => {
    expect(
      montar({ tipo: 'rascunho_texto', config: { texto: 'Oi' } }).text()
    ).toContain('Goes as a draft: someone on the team sends it.');
  });
  it('erro: borda de perigo e o texto do erro embaixo (nunca só cor); selecionado com erro usa o anel de perigo', () => {
    const w = montar({
      tipo: 'mover_etapa',
      config: {},
      erro: 'Falta preencher a etapa.',
      selecionado: true,
      estado: '',
    });
    const no = w.get('[data-testid="no-n1"]');
    expect(no.classes()).toContain('border-[rgb(var(--ramon-perigo-texto))]');
    expect(no.classes().join(' ')).toContain('rgba(229,72,77,.12)');
    expect(no.classes()).not.toContain('ring-n-brand');
    expect(w.get('[data-testid="no-n1-erro"]').text()).toBe(
      'Falta preencher a etapa.'
    );
  });
  it('gatilho com limite: linha "até 20 por dia · 7 hoje"; sem limite, nada', () => {
    const com = montar({
      tipo: 'gatilho',
      config: { tipo: 'manual' },
      limite: { limite: 20, hoje: 7 },
    });
    expect(com.get('[data-testid="no-n1-limite"]').text()).toBe(
      'up to 20 per day · 7 today'
    );
    expect(
      montar({ tipo: 'gatilho', config: { tipo: 'manual' }, limite: null })
        .find('[data-testid="no-n1-limite"]')
        .exists()
    ).toBe(false);
  });
  it('execução: hora + ✓ no que rodou; ✗ e hora em perigo no que falhou', () => {
    const ok = montar({ rodou: { em: '2026-12-04T18:20:04Z', falhou: false } });
    expect(ok.get('[data-testid="no-n1-hora"]').text()).toBe('18:20:04');
    expect(ok.find('.i-lucide-circle-check').exists()).toBe(true);
    expect(ok.get('[data-testid="no-n1-hora"]').attributes('title')).toBe(
      'Ran at 18:20:04'
    );
    const falhou = montar({
      rodou: { em: '2026-12-04T18:20:06Z', falhou: true },
      erro: 'Não consegui atribuir.',
    });
    expect(falhou.get('[data-testid="no-n1-hora"]').classes()).toContain(
      'text-[rgb(var(--ramon-perigo-texto))]'
    );
    expect(
      falhou
        .get('[data-testid="no-n1-hora"]')
        .find('.i-lucide-circle-x')
        .exists()
    ).toBe(true);
    expect(
      falhou
        .get('[data-testid="no-n1-erro"]')
        .find('.i-lucide-circle-x')
        .exists()
    ).toBe(true);
  });
  it('⋯ abre Configurar · Duplicar · Excluir passo; no gatilho só Configurar; só leitura sem ⋯ nem "+"', async () => {
    const w = montar({
      tipo: 'nota_privada',
      config: { texto: 'x' },
      somenteLeitura: false,
      folha: true,
    });
    await w.get('[data-testid="no-n1-opcoes"]').trigger('click');
    expect(w.text()).toContain('Configure');
    expect(w.text()).toContain(F.PAINEL.DUPLICAR);
    expect(w.text()).toContain(F.PAINEL.EXCLUIR);
    const g = montar({
      tipo: 'gatilho',
      config: { tipo: 'manual' },
      somenteLeitura: false,
    });
    await g.get('[data-testid="no-n1-opcoes"]').trigger('click');
    expect(g.text()).not.toContain(F.PAINEL.EXCLUIR);
    const ro = montar({
      tipo: 'nota_privada',
      config: { texto: 'x' },
      somenteLeitura: true,
      folha: true,
    });
    expect(ro.find('[data-testid="no-n1-opcoes"]').exists()).toBe(false);
    expect(ro.find('[data-testid="no-n1-mais"]').exists()).toBe(false);
  });
  it('nó compacto (ramo lateral) não tem o "+" do fim; o cheio tem', () => {
    const props = {
      tipo: 'nota_privada',
      config: { texto: 'x' },
      folha: true,
      somenteLeitura: false,
    };
    expect(
      montar({ ...props, secao: { secao: 'SENAO', compacto: true } })
        .find('[data-testid="no-n1-mais"]')
        .exists()
    ).toBe(false);
    expect(montar(props).find('[data-testid="no-n1-mais"]').exists()).toBe(
      true
    );
  });
});
