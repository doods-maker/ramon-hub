require 'rails_helper'

RSpec.describe Ramon::EscritorioConferirAvisoJob do
  let(:account) { create(:account) }
  let(:inbox) { create(:inbox, account: account, portaria_enabled: true) }
  let(:gabriela) { create(:user, account: account) }
  let(:thais) { create(:user, account: account) }
  let(:contato) { create(:contact, account: account, name: 'Carla Exemplo') }

  before do
    create(:inbox_member, inbox: inbox, user: gabriela)
    create(:inbox_member, inbox: inbox, user: thais)
  end

  def conversa(status: :pending, estado: 'meu_processo', parada_ha: 25.hours)
    create(:conversation, account: account, inbox: inbox, contact: contato, status: status,
                          additional_attributes: { 'ramon_escritorio' => estado }.compact).tap do |c|
      c.update_columns(last_activity_at: parada_ha.ago) # rubocop:disable Rails/SkipsModelValidations
    end
  end

  def avisos
    Notification.where(notification_type: 'ramon_fluxo_aviso')
  end

  it 'avisa os membros da caixa uma vez' do
    conversation = conversa
    2.times { described_class.perform_now }
    expect(avisos.count).to eq(2)
    expect(avisos.pluck(:user_id)).to contain_exactly(gabriela.id, thais.id)
    expect(avisos.first.push_message_title).to eq('Automation: Conferir andamento há mais de 24h (Carla Exemplo)')
    expect(conversation.reload.additional_attributes['ramon_escritorio_aviso']).to eq(conversation.last_activity_at.to_i)
  end

  it 'não avisa antes de 24h' do
    conversa(parada_ha: 23.hours)
    expect { described_class.perform_now }.not_to change(Notification, :count)
  end

  it 'não avisa conversa aberta ou fora de meu_processo' do
    conversa(status: :open)
    conversa(estado: 'recepcao')
    conversa(estado: nil)
    expect { described_class.perform_now }.not_to change(Notification, :count)
  end

  it 'não age em caixa que não é do escritório' do
    inbox.update!(portaria_enabled: false)
    conversa
    expect { described_class.perform_now }.not_to change(Notification, :count)
  end

  it 'não avisa nem grava se a conversa já foi para a recepção (estado relido sob lock)' do
    conversation = conversa
    conversation.update!(additional_attributes: { 'ramon_escritorio' => 'recepcao' })
    stale = Conversation.find(conversation.id)
    stale.additional_attributes = { 'ramon_escritorio' => 'meu_processo' } # cópia velha do lote
    described_class.new.send(:avisar, inbox, stale)
    expect(avisos.count).to eq(0)
    expect(conversation.reload.additional_attributes).to eq('ramon_escritorio' => 'recepcao')
  end

  it 'rearma quando o cliente volta a escrever' do
    conversation = conversa
    described_class.perform_now
    conversation.update_columns(last_activity_at: 25.hours.ago - 1.day) # rubocop:disable Rails/SkipsModelValidations
    expect { described_class.perform_now }.to change(avisos, :count).by(2)
  end
end
