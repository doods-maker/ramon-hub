require 'rails_helper'

RSpec.describe Ramon::LlmClient do
  describe 'trava LGPD' do
    it 'bloqueia deepseek quando sensitive, ANTES de qualquer chamada' do
      expect(RubyLLM).not_to receive(:context)
      expect do
        described_class.complete(provider: 'deepseek', model: 'deepseek-chat', system: 's', user: 'u', sensitive: true)
      end.to raise_error(described_class::SensitiveProviderError)
    end

    it 'permite anthropic quando sensitive' do
      with_modified_env ANTHROPIC_API_KEY: 'k' do
        chat = instance_double(RubyLLM::Chat)
        allow(RubyLLM).to receive(:context).and_return(instance_double(RubyLLM::Context, chat: chat))
        allow(chat).to receive(:with_instructions).and_return(chat)
        allow(chat).to receive(:with_max_output_tokens).and_return(chat)
        message = instance_double(RubyLLM::Message, content: 'ok', tokens: RubyLLM::Tokens.new(input: 10, output: 5))
        allow(chat).to receive(:ask).and_return(message)
        result = described_class.complete(provider: 'anthropic', model: 'claude-haiku-4-5-20251001',
                                          system: 's', user: 'u', sensitive: true)
        expect(result.content).to eq('ok')
      end
    end

    it 'libera deepseek sensitive quando o env autoriza (decisão 20/07)' do
      with_modified_env RAMON_LLM_SENSITIVE_OK_PROVIDERS: 'anthropic,openai,deepseek', DEEPSEEK_API_KEY: 'k' do
        chat = instance_double(RubyLLM::Chat)
        allow(RubyLLM).to receive(:context).and_return(instance_double(RubyLLM::Context, chat: chat))
        allow(chat).to receive(:with_instructions).and_return(chat)
        message = instance_double(RubyLLM::Message, content: 'ok', tokens: RubyLLM::Tokens.new(input: 10, output: 5))
        allow(chat).to receive(:ask).and_return(message)
        result = described_class.complete(provider: 'deepseek', model: 'deepseek-chat',
                                          system: 's', user: 'u', sensitive: true)
        expect(result.content).to eq('ok')
      end
    end
  end

  it 'falha cedo sem a API key do provider' do
    with_modified_env DEEPSEEK_API_KEY: nil do
      expect do
        described_class.complete(provider: 'deepseek', model: 'deepseek-chat', system: 's', user: 'u')
      end.to raise_error(described_class::MissingApiKeyError)
    end
  end

  describe 'retorno com usage de tokens' do
    def stub_ask(with_modified_env_key: 'k')
      with_modified_env DEEPSEEK_API_KEY: with_modified_env_key do
        chat = instance_double(RubyLLM::Chat)
        allow(RubyLLM).to receive(:context).and_return(instance_double(RubyLLM::Context, chat: chat))
        allow(chat).to receive(:with_instructions).and_return(chat)
        yield chat
      end
    end

    it 'na Anthropic sobe o teto de tokens; nos outros provedores não mexe' do
      with_modified_env ANTHROPIC_API_KEY: 'k', DEEPSEEK_API_KEY: 'k' do
        chat = instance_double(RubyLLM::Chat)
        allow(RubyLLM).to receive(:context).and_return(instance_double(RubyLLM::Context, chat: chat))
        allow(chat).to receive_messages(with_instructions: chat, with_max_output_tokens: chat,
                                        ask: instance_double(RubyLLM::Message, content: 'x', tokens: RubyLLM::Tokens.new(input: 1, output: 1)))

        described_class.complete(provider: 'deepseek', model: 'deepseek-chat', system: 's', user: 'u')
        expect(chat).not_to have_received(:with_max_output_tokens)

        described_class.complete(provider: 'anthropic', model: 'claude-haiku-5-5', system: 's', user: 'u')
        expect(chat).to have_received(:with_max_output_tokens).with(described_class::MAX_TOKENS_ANTHROPIC)
      end
    end

    it 'returns a Result with content and token usage' do
      stub_ask do |chat|
        message = instance_double(RubyLLM::Message, content: 'analise', tokens: RubyLLM::Tokens.new(input: 120, output: 45))
        allow(chat).to receive(:ask).and_return(message)
        result = described_class.complete(provider: 'deepseek', model: 'deepseek-chat', system: 's', user: 'u')
        expect(result.content).to eq('analise')
        expect(result.input_tokens).to eq(120)
        expect(result.output_tokens).to eq(45)
      end
    end

    it 'wraps a 429 from the provider as TransientError' do
      stub_ask do |chat|
        response = instance_double(Faraday::Response, status: 429)
        allow(chat).to receive(:ask).and_raise(RubyLLM::RateLimitError.new('rate limited', response: response))
        expect do
          described_class.complete(provider: 'deepseek', model: 'm', system: 's', user: 'u')
        end.to(raise_error { |error| expect(error.class.name).to eq('Ramon::LlmClient::TransientError') })
      end
    end

    it 'wraps a 5xx from the provider as TransientError' do
      stub_ask do |chat|
        response = instance_double(Faraday::Response, status: 500)
        allow(chat).to receive(:ask).and_raise(RubyLLM::ServerError.new('server error', response: response))
        expect do
          described_class.complete(provider: 'deepseek', model: 'm', system: 's', user: 'u')
        end.to(raise_error { |error| expect(error.class.name).to eq('Ramon::LlmClient::TransientError') })
      end
    end

    it 'wraps a network timeout (no status) as TransientError' do
      stub_ask do |chat|
        allow(chat).to receive(:ask).and_raise(Faraday::TimeoutError, 'timeout')
        expect do
          described_class.complete(provider: 'deepseek', model: 'm', system: 's', user: 'u')
        end.to(raise_error { |error| expect(error.class.name).to eq('Ramon::LlmClient::TransientError') })
      end
    end

    it 'does not wrap a 400 bad request' do
      stub_ask do |chat|
        response = instance_double(Faraday::Response, status: 400)
        allow(chat).to receive(:ask).and_raise(RubyLLM::BadRequestError.new('bad request', response: response))
        expect do
          described_class.complete(provider: 'deepseek', model: 'm', system: 's', user: 'u')
        end.to raise_error(RubyLLM::BadRequestError)
      end
    end
  end

  describe 'uso e custo (tela Inteligência)' do
    it 'grava a chamada com a função e a conta passadas pelo serviço' do
      account = create(:account)
      with_modified_env DEEPSEEK_API_KEY: 'k' do
        chat = instance_double(RubyLLM::Chat)
        allow(RubyLLM).to receive(:context).and_return(instance_double(RubyLLM::Context, chat: chat))
        allow(chat).to receive(:with_instructions).and_return(chat)
        allow(chat).to receive(:ask).and_return(instance_double(RubyLLM::Message, content: 'ok', tokens: RubyLLM::Tokens.new(input: 10, output: 5)))
        described_class.complete(provider: 'deepseek', model: 'deepseek-chat', system: 's', user: 'u',
                                 funcao: 'copiloto', account_id: account.id, lead_id: 9)
      end

      expect(LlmChamada.last).to have_attributes(account_id: account.id, funcao: 'copiloto', provider: 'deepseek', model: 'deepseek-chat',
                                                 lead_id: 9, input_tokens: 10, output_tokens: 5, status: 'ok')
    end
  end
end
