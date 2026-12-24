require 'rails_helper'

RSpec.describe Ramon::LlmUsoInstrumentacao do
  let(:account) { create(:account) }
  let(:params) { { account_id: account.id, feature_name: 'summarize', model: 'gpt-4.1-mini' } }
  # como o Captain::BaseTaskService: inclui os dois módulos do Chatwoot
  let(:servico) do
    Class.new do
      include Integrations::LlmInstrumentation
      include Captain::ToolInstrumentation
    end.new
  end

  it 'chamada simples grava uma linha e devolve o resultado intacto', :aggregate_failures do
    expect { expect(servico.instrument_llm_call(params) { 'resposta' }).to eq('resposta') }.to change(LlmChamada, :count).by(1)
    expect(LlmChamada.last).to have_attributes(account_id: account.id, funcao: 'resumo')
  end

  it 'sessão com ferramentas grava uma linha e devolve o resultado intacto', :aggregate_failures do
    expect { expect(servico.send(:instrument_tool_session, params) { 'resposta' }).to eq('resposta') }.to change(LlmChamada, :count).by(1)
    expect(LlmChamada.last).to have_attributes(account_id: account.id, funcao: 'resumo')
  end
end
