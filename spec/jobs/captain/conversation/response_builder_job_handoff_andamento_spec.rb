require 'rails_helper'

# ramon: na vez do handoff, o texto da IA de andamento sai junto da mensagem de passagem, numa mensagem só.
# Depende do codigo enterprise (o CI FOSS remove a pasta), por isso o guard.
RSpec.describe 'Captain::Conversation::ResponseBuilderJob', if: ChatwootApp.enterprise?, type: :job do
  def described_class = Captain::Conversation::ResponseBuilderJob

  let(:account) { create(:account, custom_attributes: { plan_name: 'startups' }) }
  let(:inbox) { create(:inbox, account: account) }
  let(:andamento) do
    create(:captain_assistant, account: account, name: Ramon::MenuEscritorio::NOME_ASSISTENTE,
                               config: { 'handoff_message' => 'Vou te passar para a Recepção.' })
  end
  let(:conversation) { create(:conversation, inbox: inbox, account: account, status: :pending) }
  let(:runner) { instance_double(Captain::Assistant::AgentRunnerService) }

  before do
    create(:captain_inbox, captain_assistant: andamento, inbox: inbox)
    create(:message, conversation: conversation, content: 'Oi', message_type: :incoming)
    allow(inbox).to receive(:captain_active?).and_return(true)
    allow(account).to receive(:feature_enabled?).and_return(false)
    allow(account).to receive(:feature_enabled?).with('captain_integration_v2').and_return(true)
    account.update!(settings: account.settings.to_h.merge('ia_atendimento' => { 'padrao' => { 'base' => 'acelerada' } }))
    allow(Captain::Assistant::AgentRunnerService).to receive(:new).and_return(runner)
    allow(Ramon::PilotoLogisticaService).to receive(:logistica?).and_return(false)
    allow(Ramon::RespostaIaAtrasadaJob).to receive(:set).and_return(Ramon::RespostaIaAtrasadaJob)
    allow(Ramon::RespostaIaAtrasadaJob).to receive(:perform_later) { |*args, **kw| Ramon::RespostaIaAtrasadaJob.perform_now(*args, **kw) }
  end

  it 'sends the assistant text and the handoff message as a single message' do
    allow(runner).to receive(:generate_response) do
      conversation.update!(status: :open)
      { 'response' => 'Saiu uma decisão no seu processo.', 'handoff_tool_called' => true }
    end

    described_class.perform_now(conversation, andamento)

    public_messages = conversation.messages.outgoing.where(private: false)
    expect(public_messages.count).to eq(1)
    expect(public_messages.last.content).to eq("Saiu uma decisão no seu processo.\n\nVou te passar para a Recepção.")
  end
end
