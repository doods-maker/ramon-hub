require 'rails_helper'

# Cliente escreveu de novo enquanto a IA pensava: o que muda algo não roda; consulta roda.
RSpec.describe Captain::Tools::BasePublicTool do
  let(:conversation) { create(:conversation) }
  let(:assistant) { create(:captain_assistant, account: conversation.account) }
  let(:respondendo) { mensagem }
  let(:contexto) { Struct.new(:state).new({ conversation: { id: conversation.id }, responding_to_message_id: respondendo.id }) }

  def mensagem
    create(:message, conversation: conversation, account: conversation.account, inbox: conversation.inbox, message_type: :incoming)
  end

  def ferramenta(consulta:)
    Class.new(described_class) do
      description 'teste'
      define_method(:name) { 'captain-tools-teste' }
      define_method(:read_only?) { consulta }
      define_method(:perform) { |_contexto, **| 'rodou' }
    end.new(assistant)
  end

  it 'sem mensagem nova, roda' do
    expect(ferramenta(consulta: false).execute(contexto)).to eq('rodou')
  end

  it 'com mensagem nova, a que muda algo não roda e a consulta roda' do
    contexto
    mensagem

    expect(ferramenta(consulta: false).execute(contexto)).not_to eq('rodou')
    expect(ferramenta(consulta: true).execute(contexto)).to eq('rodou')
  end
end
