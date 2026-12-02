require 'rails_helper'

RSpec.describe RamonEscritorioListener do
  let(:listener) { described_class.instance }
  let(:account) { create(:account) }
  let(:inbox) { create(:inbox, account: account, portaria_enabled: true) }
  let(:conversation) { create(:conversation, account: account, inbox: inbox) }
  let(:message) { create(:message, account: account, inbox: inbox, conversation: conversation, message_type: :incoming, content: 'oi') }

  it 'message_created chama processar com a mensagem' do
    expect(Ramon::MenuEscritorio).to receive(:processar).with(message)
    listener.message_created(Events::Base.new('message.created', Time.zone.now, message: message))
  end

  it 'conversation_resolved chama reiniciar com a conversa' do
    expect(Ramon::MenuEscritorio).to receive(:reiniciar).with(conversation)
    listener.conversation_resolved(Events::Base.new('conversation.resolved', Time.zone.now, conversation: conversation))
  end

  it 'conversation_bot_handoff delega para para_recepcao' do
    expect(Ramon::MenuEscritorio).to receive(:para_recepcao).with(conversation)
    listener.conversation_bot_handoff(Events::Base.new('conversation.bot_handoff', Time.zone.now, conversation: conversation))
  end

  it 'assignee_changed com responsável delega para para_recepcao' do
    conversation.update!(assignee: create(:user, account: account, role: :agent))
    expect(Ramon::MenuEscritorio).to receive(:para_recepcao).with(conversation)
    listener.assignee_changed(Events::Base.new('assignee.changed', Time.zone.now, conversation: conversation))
  end

  it 'assignee_changed sem responsável não faz nada' do
    expect(Ramon::MenuEscritorio).not_to receive(:para_recepcao)
    listener.assignee_changed(Events::Base.new('assignee.changed', Time.zone.now, conversation: conversation))
  end
end
