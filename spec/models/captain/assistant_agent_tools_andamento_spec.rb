require 'rails_helper'

# ramon: o assistente de andamento da caixa do escritório não tem etapa, mas também leva as tools da skill ao topo.
# Depende do codigo enterprise (o CI FOSS remove a pasta), por isso o guard.
RSpec.describe 'Captain::Assistant', if: ChatwootApp.enterprise? do
  let(:account) { create(:account) }
  let(:assistant) { create(:captain_assistant, account: account) }
  let(:andamento) { create(:captain_assistant, account: account, name: Ramon::MenuEscritorio::NOME_ASSISTENTE) }

  before do
    [andamento, assistant].each do |a|
      create(:captain_scenario, assistant: a, account: account, instruction: 'Chame [Consulta](tool://consulta_andamento).')
    end
  end

  it 'carries consulta_andamento at the top only for the andamento assistant', :aggregate_failures do
    expect(andamento.send(:agent_tools).map { |tool| tool.class.name }).to include('Captain::Tools::ConsultaAndamentoTool')
    expect(assistant.send(:agent_tools).map { |tool| tool.class.name }).not_to include('Captain::Tools::ConsultaAndamentoTool')
  end
end
