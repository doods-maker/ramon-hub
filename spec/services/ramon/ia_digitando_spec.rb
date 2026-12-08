require 'rails_helper'

RSpec.describe Ramon::IaDigitando do
  let(:account) { create(:account) }
  let(:conversation) { create(:conversation, account: account) }
  let(:assistant) { create(:captain_assistant, account: account) }
  let(:listener) { ActionCableListener.instance }

  before { allow(listener).to receive(:ia_digitando) }

  it 'liga, roda o bloco e desliga, nessa ordem', :aggregate_failures do
    ordem = []
    allow(listener).to receive(:ia_digitando) { |_c, _a, ligado| ordem << ligado }

    valor = described_class.durante(conversation, assistant) do
      ordem << :bloco
      :valor
    end

    expect(valor).to eq(:valor)
    expect(ordem).to eq([true, :bloco, false])
  end

  it 'exceção no bloco: ainda desliga e a exceção sobe' do
    expect { described_class.durante(conversation, assistant) { raise ArgumentError, 'falhou' } }.to raise_error(ArgumentError)
    expect(listener).to have_received(:ia_digitando).with(conversation, assistant, false)
  end

  it 'falha no aviso não impede o bloco nem sobe; warn no log', :aggregate_failures do
    allow(listener).to receive(:ia_digitando).and_raise(StandardError, 'cable fora')
    allow(Rails.logger).to receive(:warn)

    expect(described_class.durante(conversation, assistant) { :valor }).to eq(:valor)
    expect(Rails.logger).to have_received(:warn).with(/Ramon::IaDigitando: StandardError: cable fora/).twice
  end

  it 'nunca passa pelo dispatcher (webhooks, n8n e canal não recebem)' do
    allow(listener).to receive(:ia_digitando).and_call_original
    dispatcher = Rails.configuration.dispatcher
    allow(dispatcher).to receive(:dispatch).and_call_original
    expect(dispatcher).not_to receive(:dispatch).with(Events::Types::CONVERSATION_TYPING_ON, any_args)
    expect(dispatcher).not_to receive(:dispatch).with(Events::Types::CONVERSATION_TYPING_OFF, any_args)

    described_class.durante(conversation, assistant) { :valor }
  end
end
