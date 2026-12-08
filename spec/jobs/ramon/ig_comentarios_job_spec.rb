require 'rails_helper'

RSpec.describe Ramon::IgComentariosJob do
  let(:account) { create(:account) }

  before { allow(GlobalConfigService).to receive(:load).and_call_original }

  def com_token(valor) = allow(GlobalConfigService).to receive(:load).with('RAMON_IG_PUBLISH_TOKEN', nil).and_return(valor)

  it 'sem token não chama o Instagram' do
    com_token(nil)
    with_modified_env(RAMON_CONTEUDO_ACCOUNT_ID: account.id.to_s) { described_class.perform_now }
    expect(a_request(:any, /graph\.instagram\.com/)).not_to have_been_made
  end

  it 'sem a conta do conteúdo não chama o Instagram' do
    com_token('tk')
    with_modified_env(RAMON_CONTEUDO_ACCOUNT_ID: '0') { described_class.perform_now }
    expect(a_request(:any, /graph\.instagram\.com/)).not_to have_been_made
  end

  it 'com token e conta, sincroniza com o token do super admin' do
    com_token('tk')
    allow(Ramon::IgComentarios).to receive(:sincronizar)
    with_modified_env(RAMON_CONTEUDO_ACCOUNT_ID: account.id.to_s) { described_class.perform_now }
    expect(Ramon::IgComentarios).to have_received(:sincronizar).with(account, token: 'tk')
  end

  it 'erro da Meta não derruba o job' do
    com_token('tk')
    stub_request(:get, %r{graph\.instagram\.com/v26\.0/me}).to_return(status: 400, body: { error: { message: 'token vencido' } }.to_json)
    expect { with_modified_env(RAMON_CONTEUDO_ACCOUNT_ID: account.id.to_s) { described_class.perform_now } }.not_to raise_error
  end
end
