require 'rails_helper'

RSpec.describe Ramon::SugestaoDeEncerramentoJob do
  it 'conta com erro não aborta as demais' do
    ruim = create(:account)
    boa = create(:account)
    servico = instance_double(Ramon::SugestaoDeEncerramento, perform: 0)
    allow(Ramon::SugestaoDeEncerramento).to receive(:new).with(ruim).and_raise(StandardError, 'erro')
    allow(Ramon::SugestaoDeEncerramento).to receive(:new).with(boa).and_return(servico)

    expect { described_class.perform_now }.not_to raise_error
    expect(servico).to have_received(:perform)
  end
end
