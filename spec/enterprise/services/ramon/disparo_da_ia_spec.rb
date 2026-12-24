require 'rails_helper'

# O que o escritório muda no disparo da IA (Enterprise::MessageTemplates::HookExecutionService).
RSpec.describe 'Enterprise::MessageTemplates::HookExecutionService' do
  let(:account) { create(:account, custom_attributes: { plan_name: 'startups' }) }
  let(:inbox) { create(:inbox, account: account) }
  let(:conversation) { create(:conversation, inbox: inbox, account: account, status: :pending) }

  before do
    account.enable_features!('captain_integration')
    create(:captain_inbox, captain_assistant: create(:captain_assistant, account: account), inbox: inbox)
  end

  def job_da_ia
    ActiveJob::Base.queue_adapter.enqueued_jobs.find { |j| j[:job] == Captain::Conversation::ResponseBuilderJob }
  end

  it 'mesmo quando a resposta pode sair sozinha, agenda sem espera (o atraso fica no envio, RespostaIaAtrasadaJob)' do
    freeze_time do
      create(:message, conversation: conversation, message_type: :incoming, account: account) # INICIAL: logística sai

      expect(job_da_ia[:at].to_f).to be <= Time.current.to_f
    end
  end

  it 'com a Pausa "só rascunho", agenda sem espera (quem envia é a pessoa)' do
    conversation.update!(custom_attributes: { 'ia_pausa' => 'rascunho' })

    freeze_time do
      create(:message, conversation: conversation, message_type: :incoming, account: account)

      expect(job_da_ia[:at].to_f).to be <= Time.current.to_f
    end
  end

  it 'fora do horário do escritório com a permissão em rascunho (Cautelosa), agenda sem espera' do
    account.update!(settings: account.settings.to_h.merge('ia_atendimento' => { 'padrao' => { 'base' => 'cautelosa' } }))
    allow(Ramon::HorarioComercial).to receive(:aberto?).and_return(false)

    freeze_time do
      create(:message, conversation: conversation, message_type: :incoming, account: account)

      expect(job_da_ia[:at].to_f).to be <= Time.current.to_f
    end
  end

  context 'when o limite de respostas da IA estourou' do
    let(:aviso_handoff) { hash_including(content: I18n.t('conversations.captain.handoff')) }

    before do
      account.update!(limits: { 'captain_responses' => 100 },
                      custom_attributes: account.custom_attributes.merge('captain_responses_usage' => 100))
    end

    it 'quando a logística sai sozinha, agenda o aviso de handoff traduzido em vez do texto fixo em inglês' do
      expect { create(:message, conversation: conversation, message_type: :incoming, account: account) }
        .to have_enqueued_job(Conversations::ActivityMessageJob).with(conversation, aviso_handoff, kind_of(Integer))
      expect(conversation.reload.status).to eq('open')
    end

    it 'com a Pausa "só rascunho", abre a conversa sem mandar aviso ao cliente' do
      conversation.update!(custom_attributes: { 'ia_pausa' => 'rascunho' })

      expect { create(:message, conversation: conversation, message_type: :incoming, account: account) }
        .not_to have_enqueued_job(Conversations::ActivityMessageJob).with(conversation, aviso_handoff, kind_of(Integer))
      expect(conversation.reload.status).to eq('open')
    end

    it 'fora do horário do escritório com a permissão em rascunho (Cautelosa), abre a conversa sem aviso' do
      account.update!(settings: account.settings.to_h.merge('ia_atendimento' => { 'padrao' => { 'base' => 'cautelosa' } }))
      allow(Ramon::HorarioComercial).to receive(:aberto?).and_return(false)

      expect { create(:message, conversation: conversation, message_type: :incoming, account: account) }
        .not_to have_enqueued_job(Conversations::ActivityMessageJob).with(conversation, aviso_handoff, kind_of(Integer))
      expect(conversation.reload.status).to eq('open')
    end
  end
end
