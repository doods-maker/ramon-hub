require 'rails_helper'

# Uma regra só de "resposta humana": o SQL de Ramon::Cadencia.respostas_humanas (SLA da próxima resposta) tem que
# escolher exatamente as mensagens que o Message#human_response? do core escolhe (nota privada fora, como no core).
RSpec.describe Ramon::Cadencia do
  def described_class = Ramon::Cadencia

  let(:account) { create(:account) }
  let(:conversation) { create(:conversation, account: account) }
  let(:agente) { create(:user, account: account) }

  def mensagem(tipo, **attrs)
    create(:message, account: account, conversation: conversation, inbox: conversation.inbox, message_type: tipo, **attrs)
  end

  it 'respostas_humanas escolhe as mesmas mensagens que Message#human_response?' do
    mensagem(:incoming)
    mensagem(:outgoing, sender: agente)
    mensagem(:outgoing, sender: agente, private: true)
    mensagem(:outgoing, sender: create(:agent_bot))
    mensagem(:outgoing, sender: agente, content_attributes: { 'automation_rule_id' => 1 })
    mensagem(:outgoing, sender: agente, additional_attributes: { 'campaign_id' => 1 })
    mensagem(:outgoing, sender: nil, content_attributes: { 'external_echo' => true }).tap { |m| m.update_columns(sender_id: nil, sender_type: nil) } # rubocop:disable Rails/SkipsModelValidations

    do_core = conversation.messages.reload.select { |m| !m.private? && m.send(:human_response?) }.map(&:id)

    expect(described_class.respostas_humanas(conversation).pluck(:id)).to match_array(do_core)
  end
end
