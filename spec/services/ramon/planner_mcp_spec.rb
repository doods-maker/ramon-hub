require 'rails_helper'

RSpec.describe Ramon::PlannerMcp do
  let(:account) { create(:account) }
  let(:conteudo) { { 'legenda' => 'Legenda do agente' } }

  around { |ex| with_modified_env(RAMON_CONTEUDO_ACCOUNT_ID: account.id.to_s, FRONTEND_URL: 'https://hub.test') { ex.run } }

  def executar(nome, args) = described_class.executar(nome, args.deep_stringify_keys)

  def slot(**attrs) = create(:conteudo_slot, account: account, **attrs)

  it 'nenhuma ferramenta do planner aprova, agenda, publica, reprova ou apaga', :aggregate_failures do
    nomes = Ramon::AdvboxMcpService::TOOLS.pluck(:name).grep(/\Aplanner_/)
    expect(nomes).to match_array(%w[planner_periodo planner_slots_livres planner_criar_rascunho planner_gravar_roteiro planner_nota])
    expect(nomes.join(' ')).not_to match(/aprov|agend|public|reprov|apag|exclu|delet|remov/)
    expect(described_class::TOOLS.map { |t| t[:inputSchema][:additionalProperties] }.uniq).to eq([false])
  end

  it 'criar_rascunho cria rascunho no slot e nunca outro status', :aggregate_failures do
    s = slot
    saida = executar('planner_criar_rascunho', slot_id: s.id, gancho: 'Quem tem direito', conteudo: conteudo, tese: 'auxilio-acidente')
    peca = Peca.find(saida[:id])
    expect(saida).to include(status: 'rascunho', link_planner: "https://hub.test/app/accounts/#{account.id}/ramon/marketing/planner?peca=#{peca.id}")
    expect(peca).to have_attributes(status: 'rascunho', slot_id: s.id, tipo: 'carrossel', tese: 'auxilio-acidente', agendado_para: nil)
  end

  it 'criar_rascunho recusa reel, slot ocupado, passado e conteúdo vazio', :aggregate_failures do
    reel = slot(formato: 'reel')
    expect { executar('planner_criar_rascunho', slot_id: reel.id, gancho: 'G', conteudo: conteudo) }
      .to raise_error(ArgumentError, 'Reel continua pelo motor.')
    ocupado = slot
    create(:peca, account: account, slot_id: ocupado.id, status: 'rascunho')
    expect { executar('planner_criar_rascunho', slot_id: ocupado.id, gancho: 'G', conteudo: conteudo) }
      .to raise_error(ArgumentError, 'Horário já tem 3 opções ou peça em andamento.')
    passado = slot(inicio: 2.days.ago)
    expect { executar('planner_criar_rascunho', slot_id: passado.id, gancho: 'G', conteudo: conteudo) }
      .to raise_error(ArgumentError, 'Horário já passou.')
    livre = slot
    expect { executar('planner_criar_rascunho', slot_id: livre.id, gancho: 'G', conteudo: {}) }
      .to raise_error(ArgumentError, 'conteudo obrigatório')
  end

  it 'aceita até 3 opções no mesmo horário e recusa a 4ª', :aggregate_failures do
    s = slot
    3.times { |i| executar('planner_criar_rascunho', slot_id: s.id, gancho: "G#{i}", conteudo: conteudo) }
    expect { executar('planner_criar_rascunho', slot_id: s.id, gancho: 'G4', conteudo: conteudo) }
      .to raise_error(ArgumentError, 'Horário já tem 3 opções ou peça em andamento.')
    expect(account.pecas.where(slot_id: s.id, status: 'rascunho').count).to eq(3)
    expect(account.pecas.count).to eq(3)
  end

  it 'recusa nova opção quando há peça aprovada ligada ao horário' do
    s = slot
    create(:peca, account: account, slot_id: s.id, status: 'aprovado')
    expect { executar('planner_criar_rascunho', slot_id: s.id, gancho: 'G', conteudo: conteudo) }
      .to raise_error(ArgumentError, 'Horário já tem 3 opções ou peça em andamento.')
  end

  it 'gravar_roteiro grava em Reel futuro e deixa o roteiro não aprovado', :aggregate_failures do
    s = slot(formato: 'reel')
    expect(executar('planner_gravar_roteiro', slot_id: s.id, roteiro: 'Cena 1', tema: 'Novo tema')).to eq(slot_id: s.id)
    expect(s.reload).to have_attributes(roteiro: 'Cena 1', roteiro_aprovado: false, tema: 'Novo tema')
  end

  it 'gravar_roteiro recusa Reel já gravado e ignora tema de horário editado à mão', :aggregate_failures do
    gravado = slot(formato: 'reel', gravado: true)
    expect { executar('planner_gravar_roteiro', slot_id: gravado.id, roteiro: 'Novo') }
      .to raise_error(ArgumentError, 'Reel já gravado — o agente não mexe.')
    editado = slot(formato: 'reel', tema: 'Meu tema', editado_em: Time.current)
    executar('planner_gravar_roteiro', slot_id: editado.id, roteiro: 'Cena', tema: 'Tema do agente')
    expect(editado.reload).to have_attributes(roteiro: 'Cena', tema: 'Meu tema')
  end

  it 'gravar_roteiro recusa não-Reel, roteiro aprovado e horário passado, sem alterar o slot', :aggregate_failures do
    aprovado = slot(formato: 'reel', roteiro: 'Original', roteiro_aprovado: true)
    {
      slot(formato: 'carrossel') => 'Roteiro só em horário de Reel.',
      aprovado => 'Roteiro já aprovado — o agente não sobrescreve.',
      slot(formato: 'reel', inicio: 2.days.ago) => 'Horário já passou.'
    }.each do |s, msg|
      expect { executar('planner_gravar_roteiro', slot_id: s.id, roteiro: 'Novo') }.to raise_error(ArgumentError, msg)
    end
    expect(aprovado.reload).to have_attributes(roteiro: 'Original', roteiro_aprovado: true)
  end

  it 'periodo devolve a fila só com chaves conhecidas', :aggregate_failures do
    fila = { dias_cobertos: 3, ate: Date.new(2026, 12, 9), faltam: 2, aviso: true, sem_plano: false, segredo: 'x' }
    allow(Ramon::Planner).to receive(:periodo).and_return(dias: [], sem_data: [], fila: fila)
    saida = executar('planner_periodo', de: '2026-12-07', ate: '2026-12-08')
    expect(saida[:fila]).to eq(dias_cobertos: 3, ate: '2026-12-09', faltam: 2, aviso: true, sem_plano: false)
  end

  it 'criar_rascunho em horário que o planner não enxerga não diz que já tem peça' do
    s = slot
    allow(Ramon::Planner).to receive(:periodo).and_return(dias: [], sem_data: [], fila: {})
    expect { executar('planner_criar_rascunho', slot_id: s.id, gancho: 'G', conteudo: conteudo) }
      .to raise_error(ArgumentError, 'Horário não encontrado no planner.')
  end

  it 'slot e peça de outra conta viram ArgumentError', :aggregate_failures do
    alheio = create(:conteudo_slot, account: create(:account), formato: 'reel')
    peca = create(:peca, account: create(:account))
    expect { executar('planner_gravar_roteiro', slot_id: alheio.id, roteiro: 'x') }.to raise_error(ArgumentError)
    expect { executar('planner_nota', peca_id: peca.id, texto: 'x') }.to raise_error(ArgumentError)
  end

  it 'nota do agente não menciona ninguém', :aggregate_failures do
    peca = create(:peca, account: account)
    saida = executar('planner_nota', peca_id: peca.id, texto: 'Revisar a capa @eduardo')
    expect(PecaNota.find(saida[:id])).to have_attributes(autor_nome: 'Agente', origem: 'hub', user_id: nil)
    expect { executar('planner_nota', peca_id: peca.id, slot_id: slot.id, texto: 'x') }.to raise_error(ArgumentError, /exatamente um/)
  end

  it 'slots_livres só traz futuros vazios do formato', :aggregate_failures do
    livre = slot(inicio: 2.days.from_now.change(hour: 12))
    slot(formato: 'estatico', inicio: 3.days.from_now.change(hour: 12))
    ocupado = slot(inicio: 4.days.from_now.change(hour: 12))
    create(:peca, account: account, slot_id: ocupado.id, status: 'rascunho')
    slot(inicio: 1.day.ago)
    achados = executar('planner_slots_livres', formato: 'carrossel')
    expect(achados.pluck(:slot_id)).to include(livre.id)
    expect(achados.pluck(:formato).uniq).to eq(['carrossel'])
    expect(achados.size).to eq(1)
  end

  it 'periodo resume dias sem capa nem permalink e recusa mais de 31 dias', :aggregate_failures do
    s = slot(inicio: Time.find_zone(Ramon::GradeConteudo::FUSO).now.change(hour: 23, min: 59) + 1.day)
    dia = s.inicio.in_time_zone(Ramon::GradeConteudo::FUSO).to_date
    saida = executar('planner_periodo', de: dia.iso8601, ate: dia.iso8601)
    expect(saida[:dias].first[:slots].first).to include(id: s.id, vazio: true, peca: nil)
    expect(saida.to_json).not_to match(/capa|permalink|token/)
    expect { executar('planner_periodo', de: dia.iso8601, ate: (dia + 31).iso8601) }.to raise_error(ArgumentError, /período inválido/)
  end
end
