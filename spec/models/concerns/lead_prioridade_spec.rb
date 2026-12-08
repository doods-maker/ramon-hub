require 'rails_helper'

RSpec.describe LeadPrioridade do
  # Lição do Zeitwerk no CI: buscar a classe na hora acha a recarregada.
  def described_class = Lead

  let(:account) { create(:account) }
  let(:conversation) { create(:conversation, account: account) }

  it 'mudar a prioridade do lead muda a da conversa' do
    lead = create(:lead, account: account, conversation: conversation)
    lead.update!(priority: 'high')
    expect(conversation.reload.priority).to eq('high')
  end

  it 'tirar a prioridade do lead tira a da conversa' do
    lead = create(:lead, account: account, conversation: conversation, priority: 'high')
    lead.update!(priority: nil)
    expect(conversation.reload.priority).to be_nil
  end

  it 'lead sem conversa salva a prioridade sem erro' do
    lead = create(:lead, account: account)
    expect { lead.update!(priority: 'low') }.not_to raise_error
    expect(lead.reload.priority).to eq('low')
  end

  it 'lead novo de conversa com prioridade herda a da conversa' do
    conversation.update!(priority: :urgent)
    lead = create(:lead, account: account, conversation: conversation)
    expect(lead.reload.priority).to eq('urgent')
  end

  it 'ligar conversa a lead que já tem prioridade: o lead vence (regra de conflito)' do
    lead = create(:lead, account: account, priority: 'high')
    nova = create(:conversation, account: account, priority: :low)
    lead.update!(conversation: nova)
    expect([nova.reload.priority, lead.reload.priority]).to eq(%w[high high])
  end

  it 'ligar conversa com prioridade a lead sem prioridade: o lead herda (regra de conflito)' do
    lead = create(:lead, account: account)
    nova = create(:conversation, account: account, priority: :medium)
    lead.update!(conversation: nova)
    expect(lead.reload.priority).to eq('medium')
  end

  it 'prioridade trocada no mesmo save que ganha o lead ainda chega à conversa' do
    # o ganhou faz update! aninhado no lead; se o gancho rodasse depois dele, veria o saved_changes do aninhado
    allow(Ramon::Fluxos::LeadGanho).to receive(:ganhou) { |l| l.update!(value: 1) }
    lead = create(:lead, account: account, conversation: conversation)
    lead.update!(priority: 'high', won_at: Time.current)
    expect(conversation.reload.priority).to eq('high')
  end

  it 'erro ao propagar para a conversa não derruba o save nem os after_commit seguintes do lead' do
    allow_any_instance_of(Conversation).to receive(:update!).and_raise(StandardError) # rubocop:disable RSpec/AnyInstance
    allow(Ramon::Fluxos::LeadGanho).to receive(:ganhou)
    lead = create(:lead, account: account, conversation: conversation)
    expect { lead.update!(priority: 'high', won_at: Time.current) }.not_to raise_error
    expect(Ramon::Fluxos::LeadGanho).to have_received(:ganhou)
    expect(lead.reload.priority).to eq('high')
  end

  it 'Urgente funciona sem nenhuma linha em lead_priorities' do
    LeadPriority.where(account: account).delete_all
    lead = create(:lead, account: account, conversation: conversation)
    lead.update!(priority: 'urgent')
    expect(conversation.reload.priority).to eq('urgent')
  end

  it 'registra a troca no histórico uma vez só, com o rótulo' do
    lead = create(:lead, account: account, conversation: conversation)
    expect { lead.update!(priority: 'high') }.to change { lead.lead_activities.where(kind: 'priority_changed').count }.by(1)
    expect(lead.lead_activities.where(kind: 'priority_changed').last.to_value).to eq('Alta')
  end

  it 'lead sem conversa também registra o histórico uma vez' do
    lead = create(:lead, account: account)
    expect { lead.update!(priority: 'low') }.to change { lead.lead_activities.where(kind: 'priority_changed').count }.by(1)
    expect(lead.lead_activities.where(kind: 'priority_changed').last.to_value).to eq('Baixa')
  end
end
