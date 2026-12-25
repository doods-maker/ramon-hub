require 'rails_helper'

# As conversas que o Copiloto lê: caixa Equipe nunca (ADR 0011) e só o escopo da pessoa (ADR 0004).
RSpec.describe Ramon::AcessoDoCopiloto do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agente) { create(:user, account: account, role: :agent) }
  let!(:conversa) { create(:conversation, account: account) }
  let(:leitor) { Class.new { include Captain::Copilot::ConversationAccess }.new }

  def visiveis(user) = leitor.send(:accessible_conversations, account: account, user: user)

  it 'administrador vê as conversas de clientes, nunca as da Equipe' do
    equipe = create(:inbox, account: account, equipe: true)
    interna = create(:conversation, account: account, inbox: equipe)

    expect(visiveis(admin)).to include(conversa)
    expect(visiveis(admin)).not_to include(interna)
  end

  it 'agente fora da caixa não vê a conversa' do
    expect(visiveis(agente)).to be_empty
  end

  it 'sem pessoa ou com pessoa de outra conta não vê nada' do
    expect(visiveis(nil)).to be_empty
    expect(visiveis(create(:user, account: create(:account), role: :administrator))).to be_empty
  end
end
