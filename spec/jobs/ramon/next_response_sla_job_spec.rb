require 'rails_helper'

RSpec.describe Ramon::NextResponseSlaJob do
  def described_class = Ramon::NextResponseSlaJob

  let(:account) { create(:account) }
  let(:inbox) { create(:inbox, account: account, auto_create_lead: true) }
  let(:atendente) { create(:user, account: account, role: :agent, name: 'Ana Atendente') }
  let!(:gestor) { create(:user, account: account, role: :administrator, name: 'Gil Gestor') }
  let(:conversation) { create(:conversation, account: account, inbox: inbox, assignee: atendente) }
  let!(:lead) { create(:lead, account: account, conversation_id: conversation.id, name: 'Maria Fictícia') }
  # 13:00 UTC = 10:00 em São Paulo de uma segunda, dentro do expediente (seg–sex, 07h–21h): a espera começa aqui
  let(:dez) { Time.zone.parse('2026-12-07 13:00:00 UTC') }

  before do
    conversation.update_columns(first_reply_created_at: dez - 1.hour) # rubocop:disable Rails/SkipsModelValidations
    allow(Ramon::NtfyPushJob).to receive(:perform_now)
    mensagem(:incoming, dez) # a mensagem do cliente que abriu a espera
  end

  def mensagem(tipo, quando, **attrs)
    travel_to(quando) { create(:message, account: account, inbox: inbox, conversation: conversation, message_type: tipo, **attrs) }
  end

  def rodar(escalada: false, quando: dez + 30.minutes, desde: dez)
    travel_to(quando) { described_class.perform_now(conversation.id, desde, escalada) }
  end

  def avisados = Notification.where(notification_type: 'ramon_sla_proxima').pluck(:user_id)

  it 'avisa quem atende a conversa quando o cliente segue sem resposta humana, só no sino', :aggregate_failures do
    rodar

    expect(avisados).to eq([atendente.id])
    expect(Ramon::NtfyPushJob).not_to have_received(:perform_now)
  end

  it 'sem atendente avisa o Closer do lead; sem ninguém, os gestores', :aggregate_failures do
    closer = create(:user, account: account, role: :agent)
    conversation.update!(assignee: nil)
    lead.update!(closer: closer)
    rodar
    expect(avisados).to eq([closer.id])

    Notification.delete_all
    lead.update!(closer: nil)
    mensagem(:outgoing, dez + 31.minutes, sender: create(:user, account: account))
    mensagem(:incoming, dez + 40.minutes) # espera nova
    rodar(desde: dez + 40.minutes, quando: dez + 70.minutes)
    expect(avisados).to eq([gestor.id])
  end

  it 'dois jobs da mesma espera (mensagem e handoff da IA): avisa e escala uma vez só', :aggregate_failures do
    rodar
    rodar(desde: dez + 10.minutes, quando: dez + 40.minutes) # o handoff agendou outro para a mesma espera
    expect(avisados).to eq([atendente.id])

    rodar(escalada: true, quando: dez + 60.minutes)
    rodar(escalada: true, quando: dez + 70.minutes, desde: dez + 10.minutes)
    expect(avisados).to eq([atendente.id, gestor.id])
    expect(conversation.reload.additional_attributes).to include('sla_proxima_avisada_msg_id' => Message.incoming.first.id,
                                                                 'sla_proxima_escalada_msg_id' => Message.incoming.first.id)
  end

  it 'fora do expediente o job não se perde: volta na abertura seguinte' do
    sabado = Time.zone.parse('2026-12-12 13:00:00 UTC')
    expect { rodar(quando: sabado) }
      .to have_enqueued_job(described_class).with(conversation.id, dez, false).at(Time.zone.parse('2026-12-14 10:00:00 UTC'))
  end

  it 'não avisa se alguém da equipe respondeu depois do início da espera' do
    mensagem(:outgoing, dez + 5.minutes, sender: atendente)
    rodar

    expect(avisados).to be_empty
  end

  it 'resposta de bot não conta como resposta humana' do
    mensagem(:outgoing, dez + 5.minutes, sender: create(:agent_bot))
    rodar

    expect(avisados).to eq([atendente.id])
  end

  it 'com a IA atendendo (conversa pendente) não avisa: quem responde é a IA' do
    conversation.update_columns(status: Conversation.statuses[:pending]) # rubocop:disable Rails/SkipsModelValidations
    rodar

    expect(avisados).to be_empty
  end

  # 01:00 UTC de terça = 22:00 de segunda em São Paulo; 12/12 = sábado
  it 'fora do expediente (noite ou fim de semana) não avisa na hora', :aggregate_failures do
    rodar(quando: Time.zone.parse('2026-12-08 01:00:00 UTC'))
    rodar(quando: Time.zone.parse('2026-12-12 13:00:00 UTC'))

    expect(avisados).to be_empty
  end

  it 'agenda a escalada para 60 min de expediente depois do início da espera' do
    expect { rodar }.to have_enqueued_job(described_class).with(conversation.id, dez, true).at(dez + 60.minutes)
  end

  it 'caixa com SLA longo: a escalada vem 15 min depois do aviso, nunca pulada' do
    inbox.update!(next_response_sla_minutes: 90)

    expect { rodar(quando: dez + 90.minutes) }.to have_enqueued_job(described_class).with(conversation.id, dez, true).at(dez + 105.minutes)
  end

  it 'escalada vai aos gestores com o push ntfy, sem nova escalada', :aggregate_failures do
    expect { rodar(escalada: true, quando: dez + 60.minutes) }.not_to have_enqueued_job(described_class)

    notificacao = Notification.find_by(notification_type: 'ramon_sla_proxima')
    expect(notificacao.user_id).to eq(gestor.id)
    expect(notificacao.meta['minutos']).to eq('60')
    expect(Ramon::NtfyPushJob).to have_received(:perform_now).with(lead.id, title: 'Lead aguardando resposta', body: include('60min'))
  end
end
