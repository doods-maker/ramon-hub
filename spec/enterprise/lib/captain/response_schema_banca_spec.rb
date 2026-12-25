require 'rails_helper'

# O Claude responde 400 a estas restrições no formato de saída, e a IA do atendimento passaria toda conversa para humano.
RSpec.describe Captain::ResponseSchema do
  recusadas = %w[minimum maximum exclusiveMinimum exclusiveMaximum multipleOf minLength maxLength maxItems uniqueItems]

  [described_class, Captain::HandoffResponseSchema, Captain::AgentReplySchema, Captain::AssistantOverviewSummarySchema].each do |formato|
    it "#{formato} só usa o que o Claude aceita" do
      chaves = formato.new.to_json_schema.to_json.scan(/"(\w+)":/).flatten

      expect(chaves).to include('properties')
      expect(chaves & recusadas).to be_empty
    end
  end
end
