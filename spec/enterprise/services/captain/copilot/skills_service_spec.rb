require 'rails_helper'

RSpec.describe Captain::Copilot::SkillsService do
  let(:account) { create(:account) }
  let(:user) { create(:user, account: account) }
  let(:copiloto) { create(:captain_assistant, account: account) }
  let(:thread) { create(:captain_copilot_thread, account: account, user: user, assistant: copiloto) }
  let(:runner) { instance_double(Captain::Assistant::AgentRunnerService) }

  before do
    perguntar('Situação do processo?')
    allow(Captain::Assistant::AgentRunnerService).to receive(:new)
      .with(assistant: copiloto, run_options: have_attributes(source: 'copiloto_painel')).and_return(runner)
  end

  def perguntar(texto)
    create(:captain_copilot_message, copilot_thread: thread, message_type: :user, message: { content: texto })
  end

  # A vez do painel já com a trava deste job, como o Captain::Copilot::TurnJob entrega.
  def vez
    CopilotRun::Turn.create!(copilot_message: thread.copilot_messages.user.last, copilot_thread: thread, account: account, user: user,
                             status: :running, lease_token: 'trava', lease_until: 2.minutes.from_now)
  end

  def responder = described_class.new(vez, 'trava').responder

  it 'roda o agente com o contexto na pergunta e grava a resposta no painel', :aggregate_failures do
    allow(runner).to receive(:generate_response).and_return({ 'response' => 'Processo em perícia.' })

    expect(responder).to have_attributes(message_type: 'assistant', message: include('content' => 'Processo em perícia.'))
    expect(CopilotRun::Turn.last).to be_completed
    expect(runner).to have_received(:generate_response) do |message_history:|
      expect(message_history.last[:content]).to start_with('Contexto: hoje é')
    end
  end

  it 'erro do agente vira mensagem no painel (o "pensando" não fica girando)' do
    allow(runner).to receive(:generate_response).and_return({ 'response' => 'conversation_handoff', 'reasoning' => 'Error occurred: x' })

    expect(responder.message['content']).to eq(described_class::ERRO)
  end

  it 'guarda a skill dona da resposta e devolve o turno a ela (prévia → confirma? → sim)', :aggregate_failures do
    allow(runner).to receive(:generate_response).and_return({ 'response' => 'Prévia. Confirma?', 'agent_name' => 'Processos' })
    expect(responder.message).to include('content' => 'Prévia. Confirma?', 'agent_name' => 'Processos')

    perguntar('sim')
    responder

    expect(runner).to have_received(:generate_response).with(
      message_history: [
        { role: 'user', content: 'Situação do processo?' },
        { role: 'assistant', content: 'Prévia. Confirma?', agent_name: 'Processos' },
        { role: 'user', content: a_string_starting_with('Contexto: hoje é').and(a_string_ending_with("\n\nsim")) }
      ]
    ).once
  end

  it 'resposta vazia do agente vira o aviso de erro' do
    allow(runner).to receive(:generate_response).and_return({ 'response' => '' })

    expect(responder.message['content']).to eq(described_class::ERRO)
  end

  it 'erro fora do runner também vira mensagem no painel e não sobe para o Sidekiq', :aggregate_failures do
    allow(Ramon::CopilotoPainel).to receive(:com_contexto).and_raise(StandardError, 'falhou')

    expect { responder }.not_to raise_error
    expect(thread.copilot_messages.reorder(:id).last.message['content']).to eq(described_class::ERRO)
  end

  it 'outro job já assumiu a vez: não grava resposta', :aggregate_failures do
    allow(runner).to receive(:generate_response).and_return({ 'response' => 'Processo em perícia.' })

    expect { described_class.new(vez, 'trava-antiga').responder }.to raise_error(Captain::Copilot::LeaseLostError)
    expect(thread.copilot_messages.assistant).to be_empty
  end

  it '.usa? só para assistente da equipe (sem caixa) com skills ligadas', :aggregate_failures do
    create(:captain_scenario, assistant: copiloto, account: account, enabled: true)
    expect(described_class.usa?(copiloto.reload)).to be(true)

    create(:captain_inbox, captain_assistant: copiloto, inbox: create(:inbox, account: account))
    expect(described_class.usa?(copiloto.reload)).to be(false)
  end
end
