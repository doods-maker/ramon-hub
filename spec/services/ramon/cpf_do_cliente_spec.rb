require 'rails_helper'

RSpec.describe Ramon::CpfDoCliente do
  let(:account) { create(:account) }
  let(:agente) { create(:user, account: account, role: :agent) }
  let(:conversa) { create(:conversation, account: account) }
  let(:advbox) { class_double(Ramon::AdvboxClient) }
  let(:trilha) { Audited.audit_class.where(auditable_type: 'Conversation', auditable_id: conversa.id, action: 'ver_cpf') }

  before { Current.user = agente }
  after { Current.reset }

  def revelar(resposta)
    allow(advbox).to receive(:customer).with(9).and_return(resposta)
    described_class.revelar(conversa, 9, advbox: advbox)
  end

  it 'devolve o CPF formatado e grava quem viu, qual conversa e qual cliente, sem o CPF', :aggregate_failures do
    expect(revelar({ 'id' => 9, 'identification' => '11144477735' })).to eq('111.444.777-35')

    audit = trilha.sole
    expect(audit.user).to eq(agente)
    expect(audit.associated).to eq(account)
    expect(audit.comment).to eq('advbox_cliente:9')
    expect(audit.audited_changes).to eq({})
    expect(audit.attributes.values.map(&:to_s).join).not_to include('11144477735', '111.444.777-35')
  end

  it 'aceita a resposta com o envelope data' do
    expect(revelar({ 'data' => { 'id' => 9, 'identification' => '111.444.777-35' } })).to eq('111.444.777-35')
  end

  it 'sem CPF de 11 dígitos (CNPJ ou vazio): nil e nada no registro', :aggregate_failures do
    expect(revelar({ 'identification' => '12.345.678/0001-90' })).to be_nil
    expect(revelar({ 'identification' => nil })).to be_nil
    expect(trilha).to be_empty
  end

  it 'cliente que não existe mais no ADVBOX: nil e nada no registro', :aggregate_failures do
    allow(advbox).to receive(:customer).and_raise(Ramon::AdvboxClient::NotFoundError)
    expect(described_class.revelar(conversa, 9, advbox: advbox)).to be_nil
    expect(trilha).to be_empty
  end

  it 'ADVBOX fora: o erro sobe e nada no registro', :aggregate_failures do
    allow(advbox).to receive(:customer).and_raise(Ramon::AdvboxClient::UnavailableError)
    expect { described_class.revelar(conversa, 9, advbox: advbox) }.to raise_error(Ramon::AdvboxClient::UnavailableError)
    expect(trilha).to be_empty
  end
end
