require 'rails_helper'

RSpec.describe Captain::BaseTaskService do
  let(:account) { create(:account) }
  let(:enviado) { [] }

  before do
    InstallationConfig.find_or_initialize_by(name: 'CAPTAIN_OPEN_AI_API_KEY').update!(value: 'test-key')
    chat = instance_double(RubyLLM::Chat)
    allow(chat).to receive(:with_instructions) { |texto| enviado << texto }
    allow(chat).to receive(:add_message) { |mensagem| enviado << mensagem[:content] }
    allow(chat).to receive(:ask) do |texto|
      enviado << texto
      instance_double(RubyLLM::Message, content: 'ok', tokens: RubyLLM::Tokens.new(input: 1, output: 1))
    end
    allow(Llm::Config).to receive(:with_api_key).and_yield(instance_double(RubyLLM::Context, chat: chat))
    allow(account).to receive(:feature_enabled?).and_call_original
    allow(account).to receive(:feature_enabled?).with('captain_tasks').and_return(true)
  end

  it 'a senha no rascunho não vai para a IA ao reescrever', :aggregate_failures do
    Captain::RewriteService.new(account: account, content: 'a senha do gov.br é Tx9#kLm2', operation: 'professional').perform

    expect(enviado.join).to include('[senha]')
    expect(enviado.join).not_to include('Tx9#kLm2')
  end

  it 'nem no pedido e no histórico do refinar', :aggregate_failures do
    contexto = { 'event_name' => 'professional', 'original_context' => 'senha: Tx9#kLm2', 'last_response' => 'senha Tx9#kLm2',
                 'conversation_history' => [{ 'role' => 'user', 'content' => 'use a senha Tx9#kLm2' }] }
    Captain::FollowUpService.new(account: account, follow_up_context: contexto, user_message: 'põe a senha Tx9#kLm2').perform

    expect(enviado.join.scan('[senha]').size).to eq(4)
    expect(enviado.join).not_to include('Tx9#kLm2')
  end
end
