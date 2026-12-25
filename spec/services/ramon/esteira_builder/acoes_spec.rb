require 'rails_helper'

# "Se não responder, me lembra": chegou mensagem do cliente, o lembrete some sozinho.
RSpec.describe Ramon::EsteiraBuilder::Acoes do
  let(:account) { create(:account) }
  let(:user) { create(:user, account: account, role: :agent) }
  let(:conversation) { create(:conversation, account: account) }
  let(:lead) { create(:lead, account: account, conversation: conversation) }
  let(:hoje) { Ramon::EsteiraBuilder.hoje }

  def responder
    message = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'oi')
    RamonLeadListener.instance.message_created(Events::Base.new('message.created', Time.zone.now, message: message))
  end

  it 'o lembrete criado é concluído e deixa de segurar o lead', :aggregate_failures do
    adiamento = described_class.adiar!(lead, nil, hoje + 3.days, user)
    expect(lead.lead_tasks.open_tasks.count).to eq(1)

    responder

    expect(lead.lead_tasks.open_tasks).to be_empty
    expect(adiamento.reload.to_value).to eq(hoje.iso8601)
  end

  it 'a tarefa adiada também é concluída', :aggregate_failures do
    task = create(:lead_task, account: account, lead: lead, due_at: 1.day.ago)
    described_class.adiar!(lead, task, hoje + 3.days, user)
    responder
    expect(task.reload.completed_at).to be_present
  end

  it 'remarcada depois por alguém, a tarefa fica aberta' do
    task = create(:lead_task, account: account, lead: lead, due_at: 1.day.ago)
    described_class.adiar!(lead, task, hoje + 3.days, user)
    task.reload.update!(due_at: 10.days.from_now)
    responder
    expect(task.reload.completed_at).to be_nil
  end

  it 'no próprio dia do lembrete, a resposta também o conclui' do
    travel_to(Time.utc(2026, 12, 10, 15, 0, 0)) { described_class.adiar!(lead, nil, hoje + 1.day, user) }
    travel_to(Time.utc(2026, 12, 11, 15, 0, 0)) { responder }
    expect(lead.lead_tasks.open_tasks).to be_empty
  end

  it 'mensagem nossa não mexe no lembrete' do
    described_class.adiar!(lead, nil, hoje + 3.days, user)
    message = create(:message, account: account, conversation: conversation, message_type: :outgoing)
    RamonLeadListener.instance.message_created(Events::Base.new('message.created', Time.zone.now, message: message))
    expect(lead.lead_tasks.open_tasks.count).to eq(1)
  end
end
