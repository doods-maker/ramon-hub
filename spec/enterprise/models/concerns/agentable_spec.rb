# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Concerns::Agentable do
  let(:dummy_class) do
    Class.new do
      include Concerns::Agentable

      attr_accessor :temperature

      def initialize(name: 'Test Agent', temperature: 0.8)
        @name = name
        @temperature = temperature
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

  let(:dummy_instance) { dummy_class.new }
  let(:mock_agents_agent) { instance_double(Agents::Agent) }
  let(:mock_installation_config) { instance_double(InstallationConfig, value: 'gpt-4-turbo') }

  before do
    allow(Agents::Agent).to receive(:new).and_return(mock_agents_agent)
    allow(InstallationConfig).to receive(:find_by).with(name: 'CAPTAIN_OPEN_AI_MODEL').and_return(mock_installation_config)
    allow(Captain::PromptRenderer).to receive(:render).and_return('rendered_template')
  end

  describe '#agent' do
    it 'creates an Agents::Agent with correct parameters' do
      expect(Agents::Agent).to receive(:new).with(
        name: 'Test Agent',
        instructions: instance_of(Proc),
        tools: [],
        model: 'gpt-4-turbo',
        temperature: 0.8,
        response_schema: Captain::ResponseSchema
      )

      dummy_instance.agent
    end

    it 'converts nil temperature to 0.0' do
      dummy_instance.temperature = nil

      expect(Agents::Agent).to receive(:new).with(
        hash_including(temperature: 0.0)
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
    it 'returns value from InstallationConfig when present' do
      expect(dummy_instance.send(:agent_model)).to eq('gpt-4-turbo')
    end

    it 'returns default model when config not found' do
      allow(InstallationConfig).to receive(:find_by).and_return(nil)

      expect(dummy_instance.send(:agent_model)).to eq('gpt-4.1')
    end

    it 'returns default model when config value is nil' do
      allow(mock_installation_config).to receive(:value).and_return(nil)

      expect(dummy_instance.send(:agent_model)).to eq('gpt-4.1')
    end

    # FORK-PONTO (ramon): CAPTAIN_OPEN_AI_MODEL guarda o modelo do whisper local nesta
    # instalacao, entao o agente precisa de env propria. Ver comentario no concern.
    it 'prefere RAMON_CAPTAIN_MODEL ao InstallationConfig quando a env esta setada' do
      with_modified_env RAMON_CAPTAIN_MODEL: 'deepseek-v4-pro' do
        expect(dummy_instance.send(:agent_model)).to eq('deepseek-v4-pro')
      end
    end

    it 'ignora RAMON_CAPTAIN_MODEL vazia e cai no InstallationConfig' do
      with_modified_env RAMON_CAPTAIN_MODEL: '' do
        expect(dummy_instance.send(:agent_model)).to eq('gpt-4-turbo')
      end
    end

    # ramon: provedor e modelo por função (tela Uso e custo) — a escolha da conta vence o env.
    it 'usa o modelo escolhido para Atendimento na conta' do
      allow(InstallationConfig).to receive(:find_by).with(name: 'ACCOUNT_LEVEL_FEATURE_DEFAULTS').and_call_original
      account = create(:account, captain_models: { 'assistant' => 'claude-haiku-4-5' })
      dummy_instance.define_singleton_method(:account) { account }

      with_modified_env RAMON_CAPTAIN_MODEL: 'deepseek-v4-pro', ANTHROPIC_API_KEY: 'k' do
        expect(dummy_instance.send(:agent_model)).to eq('claude-haiku-4-5')
      end
    end
  end

  describe '#agent_response_schema' do
    it 'returns Captain::ResponseSchema' do
      expect(dummy_instance.send(:agent_response_schema)).to eq(Captain::ResponseSchema)
    end

    # ramon: o deepseek recusa response_format json_schema e devolve resposta vazia
    it 'returns nil when the model is a deepseek one' do
      with_modified_env RAMON_CAPTAIN_MODEL: 'deepseek-v4-pro' do
        expect(dummy_instance.send(:agent_response_schema)).to be_nil
      end
    end

    it 'keeps the schema for any other provider' do
      with_modified_env RAMON_CAPTAIN_MODEL: 'gpt-4.1-mini' do
        expect(dummy_instance.send(:agent_response_schema)).to eq(Captain::ResponseSchema)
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
