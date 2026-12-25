require 'rails_helper'

RSpec.describe Llm::Config do
  describe '.initialize!' do
    before { described_class.reset! }

    after { described_class.reset! }

    it 'configura a credencial do deepseek a partir da env' do
      with_modified_env DEEPSEEK_API_KEY: 'chave-de-teste' do
        described_class.initialize!

        expect(RubyLLM.config.deepseek_api_key).to eq('chave-de-teste')
      end
    end

    it 'configura a chave da Anthropic a partir da env (Claude por API escolhido por função)' do
      with_modified_env ANTHROPIC_API_KEY: 'chave-anthropic' do
        described_class.initialize!

        expect(RubyLLM.config.anthropic_api_key).to eq('chave-anthropic')
      end
    end

    it 'nao levanta KeyError quando a env esta ausente' do
      with_modified_env DEEPSEEK_API_KEY: nil do
        expect { described_class.initialize! }.not_to raise_error
      end
    end
  end

  describe '.configure_ruby_llm' do
    it 'adds the API version to the configured OpenAI endpoint' do
      original_base = RubyLLM.config.openai_api_base
      InstallationConfig.find_or_initialize_by(name: 'CAPTAIN_OPEN_AI_ENDPOINT').update!(value: 'https://example.test/')

      described_class.send(:configure_ruby_llm)

      expect(RubyLLM.config.openai_api_base).to eq('https://example.test/v1')
    ensure
      RubyLLM.configure { |config| config.openai_api_base = original_base }
    end
  end
end
