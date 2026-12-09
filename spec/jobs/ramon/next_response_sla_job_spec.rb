require 'rails_helper'

RSpec.describe Ramon::NextResponseSlaJob do
  def described_class = Ramon::NextResponseSlaJob

  let(:account) { create(:account) }
  let(:inbox) { create(:inbox, account: account, auto_create_lead: true) }
  let(:atendente) { create(:user, account: account, role: :agent, name: 'Ana Atendente') }
  let!(:gestor) { create(:user, account: account, role: :administrator, name: 'Gil Gestor') }
  let(:conversation) { create(:conversation, account: account, inbox: inbox, assignee: atendente) }
  let!(:lead) { create(:lead, account: account, conversation_id: conversation.id, name: 'Maria Fictícia') }
  # 13:00 UTC = 10:00 em São Paulo, dentro do expediente (07h–21h)
  let(:dez) { Time.zone.parse('2026-12-07 13:00:00 UTC') }

  before { conversation.update_columns(first_reply_created_at: dez - 1.hour) } # rubocop:disable Rails/SkipsModelValidations

  def mensagem(tipo = :incoming, quando = dez, **attrs)
    travel_to(quando) { create(:message, account: account, inbox: inbox, conversation: conversation, message_type: tipo, **attrs) }
  end

  def rodar(message, escalada: false, quando: dez + 30.minutes)
    travel_to(quando) { described_class.perform_now(message.id, escalada) }
  end

  def avisados = Notification.where(notification_type: 'ramon_sla_proxima').pluck(:user_id)

  it 'avisa quem atende a conversa quando o cliente segue sem resposta humana' do
    rodar(mensagem)

    expect(avisados).to eq([atendente.id])
  end

  it 'sem atendente avisa o Closer do lead; sem ninguém, os gestores', :aggregate_failures do
    closer = create(:user, account: account, role: :agent)
    conversation.update!(assignee: nil)
    lead.update!(closer: closer)
    cliente = mensagem
    rodar(cliente)
    expect(avisados).to eq([closer.id])

    Notification.delete_all
    lead.update!(closer: nil)
    rodar(cliente)
    expect(avisados).to eq([gestor.id])
  end

  it 'não avisa se alguém da equipe respondeu depois' do
    cliente = mensagem
    mensagem(:outgoing, dez + 5.minutes, sender: atendente)
    rodar(cliente)

    expect(avisados).to be_empty
  end

  it 'resposta de bot não conta como resposta humana' do
    cliente = mensagem
    mensagem(:outgoing, dez + 5.minutes, sender: create(:agent_bot))
    rodar(cliente)

    expect(avisados).to eq([atendente.id])
  end

  it 'com a IA atendendo (conversa pendente) não avisa: quem responde é a IA' do
    cliente = mensagem
    conversation.update_columns(status: Conversation.statuses[:pending]) # rubocop:disable Rails/SkipsModelValidations
    rodar(cliente)

    expect(avisados).to be_empty
  end

  it 'antes da 1ª resposta é o SLA do 1º contato que cuida, não este' do
    cliente = mensagem
    conversation.update_columns(first_reply_created_at: nil) # rubocop:disable Rails/SkipsModelValidations
    rodar(cliente)

    expect(avisados).to be_empty
  end

  it 'só a mensagem que abriu a espera avisa (as seguintes não repetem o aviso)' do
    mensagem
    segunda = mensagem(:incoming, dez + 2.minutes)
    rodar(segunda)

    expect(avisados).to be_empty
  end

  # 01:00 UTC = 22:00 em São Paulo
  it 'fora do expediente não avisa' do
    rodar(mensagem, quando: Time.zone.parse('2026-12-08 01:00:00 UTC'))

    expect(avisados).to be_empty
  end

  it 'agenda a escalada para 60 min de expediente depois da mensagem' do
    cliente = mensagem

    expect { rodar(cliente) }.to have_enqueued_job(described_class).with(cliente.id, true).at(dez + 60.minutes)
  end

  it 'escalada vai para os gestores, com 60 min, sem nova escalada', :aggregate_failures do
    cliente = mensagem

    expect { rodar(cliente, escalada: true, quando: dez + 60.minutes) }.not_to have_enqueued_job(described_class)
    notificacao = Notification.find_by(notification_type: 'ramon_sla_proxima')
    expect(notificacao.user_id).to eq(gestor.id)
    expect(notificacao.meta['minutos']).to eq('60')
  end
end
