# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Concerns::Agentable do
  let(:dummy_class) do
    Class.new do
      include Concerns::Agentable

      attr_reader :account
      attr_accessor :temperature

      def initialize(name: 'Test Agent', temperature: 0.8, account: nil)
        @name = name
        @temperature = temperature
        @account = account
      end

      def self.name
        'DummyClass'
      end

      private

      def agent_name
        @name
      end

      def prompt_context
        { base_key: 'base_value' }
      end
    end
  end

  let(:account) { create(:account) }
  let(:dummy_instance) { dummy_class.new(account: account) }
  let(:mock_agents_agent) { instance_double(Agents::Agent) }

  before do
    InstallationConfig.where(name: 'CAPTAIN_OPEN_AI_MODEL').destroy_all
    allow(Agents::Agent).to receive(:new).and_return(mock_agents_agent)
    allow(Captain::PromptRenderer).to receive(:render).and_return('rendered_template')
  end

  describe '#agent' do
    it 'uses the account model override' do
      account.update!(captain_models: { 'assistant' => 'gpt-5.1' })

      expect(Agents::Agent).to receive(:new).with(
        name: 'Test Agent',
        instructions: instance_of(Proc),
        tools: [],
        model: 'gpt-5.1',
        temperature: 0.8,
        thinking: { effort: :none },
        protocol: :responses,
        response_schema: Captain::HandoffResponseSchema
      )

      with_modified_env(OPENAI_API_KEY: 'k') { dummy_instance.agent } # FORK(ramon): a escolha só vale com a chave do provedor
    end

    # FORK(ramon): sem isto a API recusa a conversa quando o assistente passa para um cenário no meio do turno.
    { 'claude-haiku-5-5' => 'drop_block', 'claude-haiku-4-5' => nil }.each do |modelo, esperado|
      it "no #{modelo}, #{esperado ? 'manda descartar' : 'não mexe em'} o raciocínio que não vale na passagem" do
        allow(Ramon::LlmEscolha).to receive(:para).and_return(provider: 'anthropic', model: modelo)

        dummy_instance.agent

        expect(Agents::Agent).to have_received(:new) do |opcoes|
          expect(opcoes.dig(:params, :thinking, :block_binding, :prefix_mismatch_behavior)).to eq(esperado)
          expect(opcoes.dig(:headers, 'anthropic-beta')).to eq(esperado && 'thinking-binding-controls-2026-08-01')
        end
      end
    end

    it 'uses default temperature when temperature is nil' do
      dummy_instance.temperature = nil

      expect(Agents::Agent).to receive(:new).with(
        hash_including(temperature: 0.5)
      )

      dummy_instance.agent
    end

    it 'converts temperature to float' do
      dummy_instance.temperature = '0.5'

      expect(Agents::Agent).to receive(:new).with(
        hash_including(temperature: 0.5)
      )

      dummy_instance.agent
    end
  end

  describe '#agent_instructions' do
    it 'calls Captain::PromptRenderer with base context' do
      expect(Captain::PromptRenderer).to receive(:render).with(
        'dummy_class',
        hash_including(base_key: 'base_value')
      )

      dummy_instance.agent_instructions
    end

    it 'merges context state when provided' do
      context_double = instance_double(Agents::RunContext,
                                       context: {
                                         state: {
                                           assistant_config: { 'feature_contact_attributes' => true },
                                           conversation: { id: 123 },
                                           contact: { name: 'John' }
                                         }
                                       })

      expected_context = {
        base_key: 'base_value',
        conversation: { id: 123 },
        contact: { name: 'John' },
        campaign: {}
      }

      expect(Captain::PromptRenderer).to receive(:render).with(
        'dummy_class',
        hash_including(expected_context)
      )

      dummy_instance.agent_instructions(context_double)
    end

    it 'merges campaign data from context state' do
      context_double = instance_double(Agents::RunContext,
                                       context: {
                                         state: {
                                           conversation: { id: 123 },
                                           contact: { name: 'John' },
                                           campaign: { id: 10, title: 'Summer Sale', message: 'Check it out' }
                                         }
                                       })

      expect(Captain::PromptRenderer).to receive(:render).with(
        'dummy_class',
        hash_including(
          campaign: { id: 10, title: 'Summer Sale', message: 'Check it out' }
        )
      )

      dummy_instance.agent_instructions(context_double)
    end

    it 'soma os gatilhos de equipe (state[:ramon_gatilhos]) às response_guidelines' do
      allow(dummy_instance).to receive(:prompt_context).and_return(response_guidelines: ['Tom de médico'])
      context_double = instance_double(Agents::RunContext, context: { state: { ramon_gatilhos: ['Passe para humano.'] } })

      expect(Captain::PromptRenderer).to receive(:render).with(
        'dummy_class',
        hash_including(response_guidelines: ['Tom de médico', 'Passe para humano.'])
      )

      dummy_instance.agent_instructions(context_double)
    end

    it 'handles context without state' do
      context_double = instance_double(Agents::RunContext, context: {})

      expect(Captain::PromptRenderer).to receive(:render).with(
        'dummy_class',
        hash_including(
          base_key: 'base_value',
          conversation: {},
          contact: nil,
          campaign: {}
        )
      )

      dummy_instance.agent_instructions(context_double)
    end

    it 'can render a caller-specific prompt without changing the default prompt' do
      expect(Captain::PromptRenderer).to receive(:render).with(
        'copilot_reply_suggestion',
        hash_including(base_key: 'base_value')
      )

      dummy_instance.agent_instructions(nil, prompt_template: 'copilot_reply_suggestion')
    end
  end

  describe '#template_name' do
    it 'returns underscored class name' do
      expect(dummy_instance.send(:template_name)).to eq('dummy_class')
    end
  end

  describe '#agent_tools' do
    it 'returns empty array by default' do
      expect(dummy_instance.send(:agent_tools)).to eq([])
    end
  end

  describe '#agent_model' do
    it 'returns the assistant feature default model' do
      expect(dummy_instance.send(:agent_model)).to eq(Llm::Models.default_model_for('assistant'))
    end

    it 'returns account override model when present' do
      create(:installation_config, name: 'CAPTAIN_OPEN_AI_MODEL', value: 'gpt-5.1')
      account.update!(captain_models: { 'assistant' => 'gpt-5.2' })

      # FORK(ramon): a escolha da conta só vale com a chave do provedor no servidor
      with_modified_env(OPENAI_API_KEY: 'k') { expect(dummy_instance.send(:agent_model)).to eq('gpt-5.2') }
    end

    it 'returns the installation model when account override is absent' do
      create(:installation_config, name: 'CAPTAIN_OPEN_AI_MODEL', value: 'gpt-5.1')

      expect(dummy_instance.send(:agent_model)).to eq('gpt-5.1')
    end

    it 'keeps the installation model when Captain V2 is enabled' do # FORK(ramon): sem o padrão do V2 (Ramon::LlmEscolha)
      create(:installation_config, name: 'CAPTAIN_OPEN_AI_MODEL', value: 'gpt-5.1')
      account.enable_features!('captain_integration')

      expect(dummy_instance.send(:agent_model)).to eq('gpt-5.1')
      expect(account.reload.captain_models).to be_nil
    end

    it 'returns the assistant feature default model when account is nil' do
      agent = dummy_class.new(account: nil)

      expect(agent.send(:agent_model)).to eq(Llm::Models.default_model_for('assistant'))
    end

    # FORK-PONTO (ramon): CAPTAIN_OPEN_AI_MODEL guarda o modelo do whisper local nesta
    # instalacao, entao o agente precisa de env propria. Ver comentario no concern.
    it 'prefere RAMON_CAPTAIN_MODEL ao InstallationConfig quando a env esta setada' do
      with_modified_env RAMON_CAPTAIN_MODEL: 'deepseek-v4-pro' do
        expect(dummy_instance.send(:agent_model)).to eq('deepseek-v4-pro')
      end
    end

    it 'ignora RAMON_CAPTAIN_MODEL vazia e cai no InstallationConfig' do
      create(:installation_config, name: 'CAPTAIN_OPEN_AI_MODEL', value: 'gpt-5.1')

      with_modified_env RAMON_CAPTAIN_MODEL: '' do
        expect(dummy_instance.send(:agent_model)).to eq('gpt-5.1')
      end
    end

    # ramon: provedor e modelo por função (tela Uso e custo) — a escolha da conta vence o env.
    it 'usa o modelo escolhido para Atendimento na conta' do
      account = create(:account, captain_models: { 'assistant' => 'claude-haiku-4-5' })
      dummy_instance.define_singleton_method(:account) { account }

      with_modified_env RAMON_CAPTAIN_MODEL: 'deepseek-v4-pro', ANTHROPIC_API_KEY: 'k' do
        expect(dummy_instance.send(:agent_model)).to eq('claude-haiku-4-5')
      end
    end
  end

  describe '#agent_response_schema' do
    it 'returns Captain::HandoffResponseSchema' do
      expect(dummy_instance.send(:agent_response_schema)).to eq(Captain::HandoffResponseSchema)
    end

    it 'defines complete structured response parts with nested citation indexes' do
      schema = Captain::ResponseSchema.new.to_json_schema
      response_parts = schema.dig('properties', 'response_parts')
      response_part = response_parts.dig('items', 'properties')

      expect(schema['required']).to contain_exactly('response_parts', 'reasoning')
      expect(schema['properties'].keys).to eq(%w[reasoning response_parts])
      expect(response_parts).to include('type' => 'array', 'minItems' => 1)
      expect(response_part.dig('text', 'type')).to eq('string')
      expect(response_part.dig('citation_indexes', 'items', 'type')).to eq('integer')
      expect(response_part.dig('citation_indexes', 'items')).not_to have_key('minimum') # FORK(ramon): o Claude recusa
      expect(schema['properties']).not_to have_key('response')
    end

    it 'requires a boolean handoff decision before the response parts in the handoff schema' do
      schema = Captain::HandoffResponseSchema.new.to_json_schema

      expect(schema['required']).to contain_exactly('reasoning', 'handoff', 'response_parts')
      expect(schema['properties'].keys).to eq(%w[reasoning handoff response_parts])
    end

    # ramon: o deepseek recusa response_format json_schema e devolve resposta vazia
    it 'returns nil when the model is a deepseek one' do
      with_modified_env RAMON_CAPTAIN_MODEL: 'deepseek-v4-pro' do
        expect(dummy_instance.send(:agent_response_schema)).to be_nil
      end
    end

    it 'keeps the schema for any other provider' do
      with_modified_env RAMON_CAPTAIN_MODEL: 'gpt-6-luna' do
        expect(dummy_instance.send(:agent_response_schema)).to eq(Captain::HandoffResponseSchema)
      end
    end
  end

  describe 'required methods' do
    let(:incomplete_class) do
      Class.new do
        include Concerns::Agentable
      end
    end

    let(:incomplete_instance) { incomplete_class.new }

    describe '#agent_name' do
      it 'raises NotImplementedError when not implemented' do
        expect { incomplete_instance.send(:agent_name) }
          .to raise_error(NotImplementedError, /must implement agent_name/)
      end
    end

    describe '#prompt_context' do
      it 'raises NotImplementedError when not implemented' do
        expect { incomplete_instance.send(:prompt_context) }
          .to raise_error(NotImplementedError, /must implement prompt_context/)
      end
    end
  end
end
