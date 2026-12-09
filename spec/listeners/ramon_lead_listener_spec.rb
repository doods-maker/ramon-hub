# frozen_string_literal: true

require 'rails_helper'

RSpec.describe RamonLeadListener do
  let(:listener) { described_class.instance }
  let(:account) { create(:account) }
  let(:inbox) { create(:inbox, account: account, auto_create_lead: true) }
  let(:contact) { create(:contact, account: account, name: 'Maria') }
  let(:conversation) { create(:conversation, account: account, inbox: inbox, contact: contact) }
  let(:event) { Events::Base.new('conversation.created', Time.zone.now, conversation: conversation) }

  it 'cria um lead na etapa Novo linkado ao contato/conversa' do
    expect { listener.conversation_created(event) }.to change { account.leads.count }.by(1)
    lead = account.leads.last
    expect(lead.contact_id).to eq(contact.id)
    expect(lead.conversation_id).to eq(conversation.id)
    expect(lead.lead_stage).to eq(account.lead_stages.find_by(name: 'Novo'))
  end

  it 'não cria se a inbox não tem auto_create_lead' do
    inbox.update!(auto_create_lead: false)
    expect { listener.conversation_created(event) }.not_to(change { account.leads.count })
  end

  it 'a conversa nova não ganha atributo de modo (o Perfil da IA decide pela Etapa)' do
    inbox.update!(auto_create_lead: false)
    listener.conversation_created(event)
    expect(conversation.reload.custom_attributes).not_to have_key('copiloto_modo')
  end

  it 're-aponta a conversa do lead existente (dedup por contato)' do
    first = create(:conversation, account: account, inbox: inbox, contact: contact)
    listener.conversation_created(Events::Base.new('conversation.created', Time.zone.now, conversation: first))
    expect { listener.conversation_created(event) }.not_to(change { account.leads.count })
    expect(account.leads.last.conversation_id).to eq(conversation.id)
  end

  it 'cria lead NOVO quando os leads do contato estão todos fechados (pessoa ≠ caso)' do
    won_stage = account.lead_stages.find_by(is_won: true)
    old_conversation = create(:conversation, account: account, inbox: inbox, contact: contact)
    old_lead = create(:lead, account: account, contact: contact, conversation: old_conversation,
                             lead_stage: won_stage)

    expect { listener.conversation_created(event) }.to change { account.leads.count }.by(1)
    new_lead = account.leads.reorder(:id).last
    expect(new_lead.id).not_to eq(old_lead.id)
    expect(new_lead.lead_stage).to eq(account.lead_stages.order(:position).first)
    expect(old_lead.reload.conversation_id).to eq(old_conversation.id)
  end

  describe 'conversa aberta pelo celular da equipe (eco da coexistência)' do
    before do
      create(:message, :bot_message, account: account, conversation: conversation, content: 'Oi, aqui é do escritório',
                                     content_attributes: { external_echo: true })
    end

    it 'não cria lead enquanto o cliente não responde' do
      expect { listener.conversation_created(event) }.not_to(change { account.leads.count })
    end

    it 'cria o lead na 1ª resposta do cliente, só uma vez' do
      listener.conversation_created(event)
      resposta = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'oi')
      expect { listener.message_created(Events::Base.new('message.created', Time.zone.now, message: resposta)) }
        .to change { account.leads.where(conversation_id: conversation.id).count }.by(1)

      outra = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'tudo bem?')
      expect { listener.message_created(Events::Base.new('message.created', Time.zone.now, message: outra)) }
        .not_to(change { account.leads.count })
    end
  end

  describe '#message_created -> atribuição do referral da Meta' do
    let(:lead) do
      create(:lead, account: account, lead_stage: account.lead_stages.find_by(label: 'fase-novo'),
                    conversation: conversation, contact: contact)
    end
    let(:referral) do
      { 'source_id' => '12034', 'source_type' => 'ad', 'source_url' => 'https://fb.me/xyz',
        'headline' => 'Machucou no trabalho?', 'ctwa_clid' => 'clid-abc' }
    end
    let(:message) do
      create(:message, account: account, conversation: conversation, message_type: :incoming,
                       content: 'oi', content_attributes: { referral: referral })
    end

    it 'grava source e meta_referral (com ctwa_clid) no lead' do
      lead
      listener.message_created(Events::Base.new('message.created', Time.zone.now, message: message))
      lead.reload
      expect(lead.source).to eq('anuncio-meta: 12034')
      expect(lead.custom_attributes['meta_referral']).to include('ctwa_clid' => 'clid-abc', 'source_id' => '12034')
    end

    it 'grava inbox_id e waba_id da caixa WhatsApp Cloud no clique' do
      channel = create(:channel_whatsapp, account: account, provider: 'whatsapp_cloud', sync_templates: false,
                                          validate_provider_config: false)
      channel.update_column(:provider_config, channel.provider_config.merge('business_account_id' => 'waba1')) # rubocop:disable Rails/SkipsModelValidations
      wa_inbox = channel.inbox
      wa_conversation = create(:conversation, account: account, inbox: wa_inbox, contact: contact)
      wa_lead = create(:lead, account: account, lead_stage: account.lead_stages.find_by(label: 'fase-novo'),
                              conversation: wa_conversation, contact: contact)
      wa_message = create(:message, account: account, conversation: wa_conversation, inbox: wa_inbox, message_type: :incoming,
                                    content: 'oi', content_attributes: { referral: referral })
      listener.message_created(Events::Base.new('message.created', Time.zone.now, message: wa_message))
      expect(wa_lead.reload.custom_attributes['meta_referral']).to include('inbox_id' => wa_inbox.id, 'waba_id' => 'waba1')
    end

    it 'não sobrescreve source já preenchido, mas guarda o referral' do
      lead.update!(source: 'bpc-loas')
      listener.message_created(Events::Base.new('message.created', Time.zone.now, message: message))
      lead.reload
      expect(lead.source).to eq('bpc-loas')
      expect(lead.custom_attributes['meta_referral']).to include('ctwa_clid' => 'clid-abc')
    end

    it 'ignora mensagem sem referral' do
      lead
      plain = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'oi')
      expect { listener.message_created(Events::Base.new('message.created', Time.zone.now, message: plain)) }
        .not_to(change { lead.reload.custom_attributes })
    end

    context 'when deriving channel on first contact' do
      it 'turns an unsigned whatsapp lead into indicacao' do
        lead.update!(channel: 'outro', source: nil)
        incoming = create(:message, account: account, conversation: conversation, message_type: :incoming,
                                    content: 'oi, tudo bem?')
        listener.message_created(Events::Base.new('message.created', Time.zone.now, message: incoming))
        expect(lead.reload.channel).to eq('indicacao')
      end

      it 'derives channel and source from a signature message' do
        lead.update!(channel: 'outro', source: nil)
        incoming = create(:message, account: account, conversation: conversation, message_type: :incoming,
                                    content: 'Olá! Vim pelo site do escritório e gostaria de falar com a equipe.')
        listener.message_created(Events::Base.new('message.created', Time.zone.now, message: incoming))
        expect(lead.reload).to have_attributes(channel: 'google_seo', source: 'site-institucional')
      end

      it 'does not override a channel that is already derived' do
        lead.update!(channel: 'landing_page', source: 'auxilio-acidente')
        incoming = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'oi')
        listener.message_created(Events::Base.new('message.created', Time.zone.now, message: incoming))
        expect(lead.reload.channel).to eq('landing_page')
      end

      it 'derives instagram from an instagram inbox without signature' do
        instagram_inbox = create(:channel_instagram, account: account).inbox
        instagram_conversation = create(:conversation, account: account, inbox: instagram_inbox, contact: contact)
        lead.update!(channel: 'outro', source: nil, conversation: instagram_conversation)
        incoming = create(:message, account: account, conversation: instagram_conversation, message_type: :incoming,
                                    content: 'vi o perfil de vocês')
        listener.message_created(Events::Base.new('message.created', Time.zone.now, message: incoming))
        expect(lead.reload.channel).to eq('instagram')
      end
    end
  end

  describe '#message_created -> observador do funil' do
    let(:lead) do
      create(:lead, account: account, lead_stage: account.lead_stages.find_by(label: 'fase-novo'),
                    conversation: conversation, contact: contact)
    end

    def disparar(tipo, **attrs)
      message = create(:message, account: account, conversation: conversation, message_type: tipo, content: 'oi', **attrs)
      listener.message_created(Events::Base.new('message.created', Time.zone.now, message: message))
      message
    end

    before do
      lead
      Ramon::FunilAutomatico.mudar!(account, 'etapa_ia', 'ensaio')
    end

    it 'mensagem enviada (outgoing) enfileira com espera de 10 minutos' do
      freeze_time do
        expect { disparar(:outgoing) }.to have_enqueued_job(Ramon::FunilObservadorJob).at(10.minutes.from_now)
      end
    end

    it 'mensagem recebida enfileira' do
      expect { disparar(:incoming) }.to have_enqueued_job(Ramon::FunilObservadorJob)
    end

    it 'nota privada não enfileira' do
      expect { disparar(:outgoing, private: true) }.not_to have_enqueued_job(Ramon::FunilObservadorJob)
    end

    it 'mensagem de atividade não enfileira' do
      expect { disparar(:activity) }.not_to have_enqueued_job(Ramon::FunilObservadorJob)
    end

    it 'lead fechado não enfileira' do
      lead.update_columns(lost_at: Time.current) # rubocop:disable Rails/SkipsModelValidations
      expect { disparar(:incoming) }.not_to have_enqueued_job(Ramon::FunilObservadorJob)
    end

    it 'peças todas off não enfileira' do
      Ramon::FunilAutomatico.mudar!(account, 'etapa_ia', 'off')
      expect { disparar(:incoming) }.not_to have_enqueued_job(Ramon::FunilObservadorJob)
    end

    it 'só peça que não é do observador (no_show) não enfileira' do
      Ramon::FunilAutomatico.mudar!(account, 'etapa_ia', 'off')
      Ramon::FunilAutomatico.mudar!(account, 'no_show', 'on')
      expect { disparar(:incoming) }.not_to have_enqueued_job(Ramon::FunilObservadorJob)
    end
  end

  describe '#message_created -> IA casa anexo com item do checklist' do
    let(:lead) do
      create(:lead, account: account, lead_stage: account.lead_stages.find_by(label: 'fase-novo'),
                    conversation: conversation, contact: contact)
    end

    context 'when the incoming message has an image attachment' do
      it 'enqueues Ramon::DocMatchJob' do
        lead
        message = create(:message, account: account, conversation: conversation, message_type: :incoming)
        message.attachments.create!(account_id: account.id, file_type: :image,
                                    file: fixture_file_upload(Rails.root.join('spec/assets/avatar.png'), 'image/png'))
        expect { listener.message_created(Events::Base.new('message.created', Time.zone.now, message: message)) }
          .to have_enqueued_job(Ramon::DocMatchJob).with(message.id)
      end
    end

    context 'when the incoming message has no attachment' do
      it 'does not enqueue Ramon::DocMatchJob' do
        lead
        message = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'oi')
        expect { listener.message_created(Events::Base.new('message.created', Time.zone.now, message: message)) }
          .not_to have_enqueued_job(Ramon::DocMatchJob)
      end
    end
  end

  describe '#message_created -> coach de objeção' do
    let(:thesis) { account.theses.find_by!(name: 'Auxílio-acidente (B36)') }
    let(:lead) do
      create(:lead, account: account, lead_stage: account.lead_stages.find_by(label: 'fase-novo'),
                    conversation: conversation, contact: contact, thesis: thesis)
    end

    it 'enfileira Ramon::CoachObjecaoJob para incoming com texto e lead com tese' do
      lead
      message = create(:message, account: account, conversation: conversation, message_type: :incoming,
                                 content: 'vou pensar mais um pouco, tá caro pra mim')
      expect { listener.message_created(Events::Base.new('message.created', Time.zone.now, message: message)) }
        .to have_enqueued_job(Ramon::CoachObjecaoJob).with(message.id)
    end

    it 'não enfileira para incoming curta (< 20 chars)' do
      lead
      message = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'oi')
      expect { listener.message_created(Events::Base.new('message.created', Time.zone.now, message: message)) }
        .not_to have_enqueued_job(Ramon::CoachObjecaoJob)
    end
  end

  # Colheita NÃO é mais automática por mensagem (decisão 20/07: só sob demanda
  # pelo botão do painel / LeadColheitasController) — sem gatilho no message_created.
  describe '#message_created -> NÃO agenda colheita automática' do
    let(:thesis) { account.theses.find_by!(name: 'Auxílio-acidente (B36)') }
    let(:message) do
      create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'me machuquei')
    end

    it 'não enfileira o job de colheita nem para lead de auxílio-acidente' do
      create(:lead, account: account, thesis: thesis, conversation: conversation, contact: contact)
      expect { listener.message_created(Events::Base.new('message.created', Time.zone.now, message: message)) }
        .not_to have_enqueued_job(Ramon::ColheitaExtractionJob)
    end
  end

  describe '#message_updated -> envio da IA que falhou abre a conversa para a equipe' do
    let(:falhou) { { 'status' => %w[sent failed] } }

    before { conversation.update!(status: :pending) }

    def atualizada(message, changes) = Events::Base.new('message.updated', Time.zone.now, message: message, previous_changes: changes)

    it 'mensagem sem autor (IA/automação) que falhou faz o handoff' do
      enviada = create(:message, :bot_message, account: account, conversation: conversation, status: :failed)
      listener.message_updated(atualizada(enviada, falhou))
      expect(conversation.reload.status).to eq('open')
    end

    it 'mensagem de humano que falhou não mexe na conversa' do
      enviada = create(:message, account: account, conversation: conversation, message_type: :outgoing, status: :failed)
      listener.message_updated(atualizada(enviada, falhou))
      expect(conversation.reload.status).to eq('pending')
    end

    it 'outra mudança de status (entregue) não mexe na conversa' do
      enviada = create(:message, :bot_message, account: account, conversation: conversation, status: :delivered)
      listener.message_updated(atualizada(enviada, { 'status' => %w[sent delivered] }))
      expect(conversation.reload.status).to eq('pending')
    end
  end

  describe 'opt-out de marketing (LGPD)' do
    def consentimento = contact.reload.custom_attributes['consent_marketing']

    before { contact.update!(custom_attributes: { 'consent_marketing' => { 'granted' => true, 'source' => 'lp:x' } }) }

    it 'cliente responde só "PARE!": revoga o consentimento sem mandar nada' do
      msg = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'PARE!')
      expect { listener.message_created(Events::Base.new('message.created', Time.zone.now, message: msg)) }
        .not_to(change { conversation.messages.outgoing.count })
      expect(consentimento).to include('granted' => false, 'source' => 'opt_out:resposta')
    end

    it 'frase com a palavra no meio não revoga' do
      msg = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'não pare de me ajudar')
      listener.message_created(Events::Base.new('message.created', Time.zone.now, message: msg))
      expect(consentimento['granted']).to be(true)
    end

    it 'a Meta recusa o envio com 131050: revoga o consentimento' do
      enviada = create(:message, account: account, conversation: conversation, message_type: :outgoing, status: :failed,
                                 external_error: '131050: User has chosen to stop receiving marketing messages')
      listener.message_updated(Events::Base.new('message.updated', Time.zone.now, message: enviada,
                                                                                  previous_changes: { 'status' => %w[sent failed] }))
      expect(consentimento).to include('granted' => false, 'source' => 'opt_out:meta_131050')
    end
  end

  describe '#lead_updated -> etiqueta a conversa' do
    it 'aplica a fase-* da etapa do lead na conversa' do
      lead = create(:lead, account: account, lead_stage: account.lead_stages.find_by(label: 'fase-novo'),
                           conversation: conversation, contact: contact)
      lead.update!(lead_stage: account.lead_stages.find_by(label: 'fase-qualificacao'))
      ev = Events::Base.new('lead.updated', Time.zone.now, lead: lead)
      listener.lead_updated(ev)
      expect(conversation.reload.label_list).to contain_exactly('fase-qualificacao')
    end
  end

  describe '#lead_updated -> entrada em Documentos' do
    it 'com a chave ligada, entrar em Documentos chama a Entrada; desligada, nada', :aggregate_failures do
      documentos = Ramon::EtapasPosVenda.criar!(account).first
      lead = create(:lead, account: account, conversation: conversation, contact: contact)
      allow(Ramon::Documentos::Entrada).to receive(:call)
      ev = Events::Base.new('lead.updated', Time.zone.now, lead: lead,
                                                           changed_attributes: { 'lead_stage_id' => [lead.lead_stage_id, documentos.id] })

      listener.lead_updated(ev)
      expect(Ramon::Documentos::Entrada).not_to have_received(:call)

      with_modified_env(RAMON_ETAPA_DOCUMENTOS: 'on') { listener.lead_updated(ev) }
      expect(Ramon::Documentos::Entrada).to have_received(:call).with(lead).once
    end
  end

  describe '#conversation_bot_handoff -> Documentos' do
    it 'passa a conversa para o handoff de Documentos (que decide se é com ele)' do
      allow(Ramon::Documentos::Handoff).to receive(:call)
      listener.conversation_bot_handoff(Events::Base.new('conversation.bot_handoff', Time.zone.now, conversation: conversation))
      expect(Ramon::Documentos::Handoff).to have_received(:call).with(conversation)
    end
  end

  describe '#conversation_updated -> move o lead' do
    it 'move o lead pra etapa da fase-* adicionada' do
      lead = create(:lead, account: account, lead_stage: account.lead_stages.find_by(label: 'fase-novo'),
                           conversation: conversation, contact: contact)
      ev = Events::Base.new('conversation.updated', Time.zone.now,
                            conversation: conversation,
                            changed_attributes: { 'label_list' => [[], ['fase-qualificacao']] })
      listener.conversation_updated(ev)
      expect(lead.reload.lead_stage).to eq(account.lead_stages.find_by(label: 'fase-qualificacao'))
    end

    it 'ignora quando label_list não mudou' do
      lead = create(:lead, account: account, lead_stage: account.lead_stages.find_by(label: 'fase-novo'),
                           conversation: conversation, contact: contact)
      ev = Events::Base.new('conversation.updated', Time.zone.now,
                            conversation: conversation,
                            changed_attributes: { 'status' => %w[open resolved] })
      expect { listener.conversation_updated(ev) }.not_to(change { lead.reload.lead_stage_id })
    end
  end

  describe 'SLA da 1ª resposta pelo fluxo (B4.2)' do
    let(:sdr) { create(:user, account: account, role: :agent, name: 'Sara SDR') }
    let!(:gestor) { create(:user, account: account, role: :administrator, name: 'Gil Gestor') }
    let(:fluxo) { Ramon::Fluxos::Migracao.semear(account, 'sla').first }
    let(:dez) { Time.zone.parse('2026-10-05 13:00:00 UTC') } # segunda, 10h em São Paulo

    # O relógio dos fluxos (Ramon::FluxoRelogioJob) sem o resto: anda o que venceu.
    def relogio
      FluxoExecucao.where(status: 'esperando', retomar_em: ..Time.current).find_each { |e| Ramon::Fluxos::Executor.new(e).avancar! }
    end

    def avisos = Notification.where(notification_type: 'ramon_fluxo_aviso').order(:id).map { |n| [n.user_id, n.meta['label']] }

    def trilha = FluxoExecucao.where(fluxo: fluxo).order(:id).flat_map(&:trilha).pluck('resumo')

    def nascer(momento = dez)
      travel_to(momento) do
        listener.conversation_created(event)
        relogio
      end
    end

    it 'sem a chave: o código vigia como sempre e o fluxo só ensaia (nunca os dois)' do
      fluxo
      travel_to(dez) do
        expect { listener.conversation_created(event) }.to have_enqueued_job(Ramon::FirstResponseSlaJob).with(conversation.id)
        relogio
      end
      travel_to(dez + 5.minutes + 30.seconds) { relogio }
      expect(FluxoExecucao.where(fluxo: fluxo).pluck(:ensaio)).to eq([true])
      expect(trilha).to include('faria: sino para Gil Gestor: "Lead aguardando 1ª resposta há 5 min: Maria"')
      expect(avisos).to be_empty
    end

    it 'o ouvinte geral (Conversa criada) não inicia o fluxo do SLA; o disparo do SLA não inicia os fluxos comuns' do
      fluxo
      comum = fluxo_publicado(account, grafo_linear({ 'tipo' => 'conversa_criada' }, ['parar', {}]))
      travel_to(dez) do
        RamonFluxoListener.instance.conversation_created(event)
        listener.conversation_created(event)
      end
      expect(FluxoExecucao.where(fluxo: comum).count).to eq(1)
      expect(FluxoExecucao.where(fluxo: fluxo).count).to eq(1)
    end

    describe 'com a chave (RAMON_FLUXO_SLA=on + o fluxo em modo normal)' do
      around { |ex| with_modified_env(RAMON_FLUXO_SLA: 'on') { ex.run } }

      before do
        fluxo
        Ramon::Fluxos::Migracao.mudar_modo!(account, 'sla', 'normal')
      end

      it 'o fluxo vigia e o código não: SDR no prazo da caixa (com push), gestores aos 60 min (sem push)' do
        allow(Ramon::NtfyPushJob).to receive(:perform_later)
        travel_to(dez) do
          expect { listener.conversation_created(event) }.not_to have_enqueued_job(Ramon::FirstResponseSlaJob)
          account.leads.find_by!(conversation_id: conversation.id).update!(sdr_id: sdr.id)
          relogio
        end
        travel_to(dez + 5.minutes + 30.seconds) { relogio }
        travel_to(dez + 60.minutes + 30.seconds) { relogio }
        expect(avisos).to eq([[sdr.id, 'Lead aguardando 1ª resposta há 5 min: Maria'],
                              [gestor.id, 'Lead aguardando 1ª resposta há 60 min: Maria']])
        expect(Ramon::NtfyPushJob).to have_received(:perform_later)
          .with(title: 'Lead aguardando 1a resposta', body: 'Lead aguardando 1ª resposta há 5min: Lead').once
        expect(FluxoExecucao.where(fluxo: fluxo).pluck(:ensaio, :status)).to eq([[false, 'concluida']])
      end

      it 'respondeu antes do prazo: nada (nem aviso, nem escalada)' do
        nascer
        travel_to(dez + 2.minutes) { conversation.update!(first_reply_created_at: Time.current) }
        travel_to(dez + 5.minutes + 30.seconds) { relogio }
        expect(avisos).to be_empty
        expect(FluxoExecucao.where(fluxo: fluxo).pluck(:status)).to eq(['concluida'])
      end

      # GL-17: o fluxo conta no calendário único (Ramon::Expediente, seg–sex 7h–21h), como o código
      it 'os minutos só correm no expediente: nascida às 6h30, aviso às 7h05 e escalada às 8h' do
        cedo = Time.zone.parse('2026-10-05 09:30:00 UTC') # segunda, 6h30 em São Paulo
        nascer(cedo)
        travel_to(cedo + 30.minutes) { relogio }               # 7h00: ainda nada
        expect(avisos).to be_empty
        travel_to(cedo + 35.minutes + 30.seconds) { relogio }  # 7h05: aviso
        travel_to(cedo + 90.minutes + 30.seconds) { relogio }  # 8h00: escalada
        expect(avisos).to eq([[gestor.id, 'Lead aguardando 1ª resposta há 5 min: Maria'],
                              [gestor.id, 'Lead aguardando 1ª resposta há 60 min: Maria']])
      end

      it 'conversa de sábado: nada no fim de semana; o aviso sai na segunda às 7h05' do
        sabado = Time.zone.parse('2026-10-10 15:00:00 UTC') # sábado, 12h em São Paulo
        nascer(sabado)
        travel_to(sabado + 1.day) { relogio }
        expect(avisos).to be_empty
        travel_to(Time.zone.parse('2026-10-12 10:05:30 UTC')) { relogio } # segunda, 7h05
        expect(avisos).to eq([[gestor.id, 'Lead aguardando 1ª resposta há 5 min: Maria']])
      end

      it 'caixa com SLA de 60 min: aviso aos 60 e escalada aos 75, nunca pulada (como o código)' do
        inbox.update!(first_response_sla_minutes: 60)
        nascer
        travel_to(dez + 60.minutes + 30.seconds) { relogio }
        travel_to(dez + 75.minutes + 30.seconds) { relogio }
        expect(trilha.grep(/\Asino:/)).to eq(['sino: Lead aguardando 1ª resposta há 60 min: Maria',
                                              'sino: Lead aguardando 1ª resposta há 75 min: Maria'])
        expect(FluxoExecucao.where(fluxo: fluxo).pluck(:status)).to eq(['concluida'])
      end

      it 'voltar para sombra: conversa nova volta ao código na hora; a que o fluxo já vigiava termina pelo fluxo' do
        nascer
        Ramon::Fluxos::Migracao.mudar_modo!(account, 'sla', 'sombra')
        travel_to(dez + 1.minute) do
          outra = create(:conversation, account: account, inbox: inbox, contact: create(:contact, account: account, name: 'Joana'))
          nova = Events::Base.new('conversation.created', Time.zone.now, conversation: outra)
          expect { listener.conversation_created(nova) }.to have_enqueued_job(Ramon::FirstResponseSlaJob).with(outra.id)
        end
        travel_to(dez + 5.minutes + 30.seconds) { relogio }
        expect(FluxoExecucao.where(fluxo: fluxo).order(:id).pluck(:ensaio)).to eq([false, true])
        expect(avisos).to eq([[gestor.id, 'Lead aguardando 1ª resposta há 5 min: Maria']])
      end

      it 'fluxo no comando que não pega a conversa (filtro de caixa editado) devolve aquela conversa ao código' do
        desenho = fluxo.reload.rascunho.deep_dup
        desenho['nos'].first['config']['caixa_ids'] = [inbox.id + 1]
        fluxo.update!(rascunho: desenho)
        fluxo.publicar!(nil)
        travel_to(dez) { expect { listener.conversation_created(event) }.to have_enqueued_job(Ramon::FirstResponseSlaJob) }
        expect(FluxoExecucao.where(fluxo: fluxo)).to be_empty
      end
    end
  end

  describe 'a ordem de sempre (regra fixa, 08/10): o lead e a origem antes dos fluxos comuns' do
    let(:anuncio) { { 'source_id' => '12034', 'headline' => 'Machucou no trabalho?' } }

    # Os ouvintes do hub na ordem REAL do AsyncDispatcher (os nativos não mexem em lead nem em fluxo).
    def publicar(nome, dados)
      ev = Events::Base.new(nome, Time.zone.now, dados)
      AsyncDispatcher.new.listeners.select { |l| l.class.name.start_with?('Ramon') }
                     .each { |l| l.public_send(ev.method_name, ev) if l.respond_to?(ev.method_name) }
    end

    # Cada disparo de fluxo, na ordem: [gatilho, grupo que decidiu (nil = os fluxos comuns), o que `olhar` vê naquela hora].
    # Sem verificação: o verify_partial_doubles lê o Hash posicional `dados` como keywords do `origem:` (ver B5-leads).
    def gravar_disparos(&olhar)
      ver = olhar # Performance/RedundantBlockCall: o bloco é chamado depois que o método retorna
      disparos = []
      without_partial_double_verification do
        allow(Ramon::Fluxos::Disparo).to receive(:call).and_wrap_original do |original, gatilho, alvo, dados = {}, **opcoes|
          disparos << [gatilho, dados['migracao'], ver.call]
          original.call(gatilho, alvo, dados, **opcoes)
        end
      end
      disparos
    end

    def lead_da_conversa = account.leads.find_by(conversation_id: conversation.id)

    it 'o lead nasce antes do SLA e dos fluxos comuns de Conversa nova; lead.created sai 1 vez' do
      disparos = gravar_disparos { lead_da_conversa.present? }
      expect { publicar('conversation.created', conversation: conversation) }
        .to have_enqueued_job(Ramon::FirstResponseSlaJob).with(conversation.id)
        .and have_enqueued_job(EventDispatcherJob).with('lead.created', anything, anything).exactly(:once)
      expect(disparos).to eq([['conversa_criada', 'sla', true], ['conversa_criada', nil, true]])
    end

    it 'a origem é gravada antes dos fluxos comuns de Mensagem recebida' do
      create(:lead, account: account, contact: contact, conversation: conversation, channel: 'outro', source: nil)
      disparos = gravar_disparos { lead_da_conversa.source }
      msg = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'oi',
                             content_attributes: { referral: anuncio })
      publicar('message.created', message: msg)
      expect(disparos).to eq([['mensagem_recebida', nil, 'anuncio-meta: 12034']])
    end
  end

  describe '#lead_updated -> saiu de Documentos' do
    it 'o estado da cobrança sai junto' do
      documentos, juridico = Ramon::EtapasPosVenda.criar!(account)
      lead = create(:lead, account: account)
      lead.update_columns(lead_stage_id: juridico.id, custom_attributes: { 'documentos_cobranca' => { 'entrou_em' => 'x' } }) # rubocop:disable Rails/SkipsModelValidations

      mudanca = { 'lead_stage_id' => [documentos.id, juridico.id] }
      listener.lead_updated(Events::Base.new('lead.updated', Time.zone.now, lead: lead, changed_attributes: mudanca))

      expect(lead.reload.custom_attributes).not_to have_key('documentos_cobranca')
    end
  end

  describe '#conversation_updated -> devolvida à IA em Documentos' do
    it 'o ciclo da cobrança recomeça' do
      documentos = Ramon::EtapasPosVenda.criar!(account).first
      conversation.update_columns(status: :pending) # rubocop:disable Rails/SkipsModelValidations
      lead = create(:lead, account: account)
      lead.update_columns(lead_stage_id: documentos.id, conversation_id: conversation.id, # rubocop:disable Rails/SkipsModelValidations
                          custom_attributes: { 'documentos_cobranca' => { 'entrou_em' => 'x', 'silencio_em' => 'y' } })

      devolucao = { 'status' => %w[open pending] }
      evento = Events::Base.new('conversation.updated', Time.zone.now, conversation: conversation.reload, changed_attributes: devolucao)
      listener.conversation_updated(evento)

      expect(lead.reload.custom_attributes['documentos_cobranca'].keys).to include('devolvido_em')
      expect(lead.reload.custom_attributes['documentos_cobranca'].keys).not_to include('silencio_em')
    end
  end

  describe '#message_created -> tese automática (F3)' do
    it 'lead sem tese recebe a tese padrão da caixa na 1ª mensagem' do
      tese = account.theses.first
      inbox.update!(ramon_thesis_id: tese.id)
      lead = create(:lead, account: account, conversation: conversation, contact: contact)
      msg = create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'oi')
      listener.message_created(Events::Base.new('message.created', Time.zone.now, message: msg))
      expect(lead.reload.thesis).to eq(tese)
    end
  end

  describe 'SLA da próxima resposta' do
    let(:dez) { Time.zone.parse('2026-12-07 13:00:00 UTC') } # segunda, 10h em São Paulo

    before { create(:lead, account: account, conversation: conversation, contact: contact) }

    def mensagem(tipo = :incoming, quando = dez, **attrs)
      travel_to(quando) { create(:message, account: account, conversation: conversation, message_type: tipo, content: 'e aí?', **attrs) }
    end

    def evento(msg) = Events::Base.new('message.created', Time.zone.now, message: msg)

    describe '#message_created' do
      before { conversation.update_columns(first_reply_created_at: dez - 1.hour) } # rubocop:disable Rails/SkipsModelValidations

      it 'mensagem que abre a espera agenda o vigia N min de expediente depois dela (padrão 30)' do
        msg = mensagem
        expect { listener.message_created(evento(msg)) }
          .to have_enqueued_job(Ramon::NextResponseSlaJob).with(conversation.id, msg.created_at).at(dez + 30.minutes)
      end

      it 'as mensagens seguintes da mesma espera não enfileiram outro job' do
        mensagem
        segunda = mensagem(:incoming, dez + 1.minute)
        expect { listener.message_created(evento(segunda)) }.not_to have_enqueued_job(Ramon::NextResponseSlaJob)
      end

      it 'com a IA atendendo (pendente) não agenda' do
        conversation.update_columns(status: Conversation.statuses[:pending]) # rubocop:disable Rails/SkipsModelValidations
        expect { listener.message_created(evento(mensagem)) }.not_to have_enqueued_job(Ramon::NextResponseSlaJob)
      end

      it 'antes da 1ª resposta é o SLA do 1º contato que cuida' do
        conversation.update_columns(first_reply_created_at: nil) # rubocop:disable Rails/SkipsModelValidations
        expect { listener.message_created(evento(mensagem)) }.not_to have_enqueued_job(Ramon::NextResponseSlaJob)
      end

      it 'mensagem de sábado só começa a contar na segunda às 07h' do
        sabado = Time.zone.parse('2026-12-12 15:00:00 UTC')
        msg = mensagem(:incoming, sabado)
        expect { listener.message_created(evento(msg)) }
          .to have_enqueued_job(Ramon::NextResponseSlaJob).at(Time.zone.parse('2026-12-14 10:30:00 UTC'))
      end
    end

    describe '#conversation_bot_handoff' do
      before { allow(Ramon::Documentos::Handoff).to receive(:call) }

      def handoff = Events::Base.new('conversation.bot_handoff', dez, conversation: conversation)

      it 'a IA passou a conversa com o cliente falando por último: a espera conta do handoff, mesmo sem 1ª resposta humana' do
        mensagem(:outgoing, dez - 10.minutes, sender: create(:agent_bot))
        mensagem(:incoming, dez - 2.minutes)
        expect { listener.conversation_bot_handoff(handoff) }
          .to have_enqueued_job(Ramon::NextResponseSlaJob).with(conversation.id, dez).at(dez + 30.minutes)
      end

      it 'com a IA falando por último não há ninguém esperando' do
        mensagem(:incoming, dez - 10.minutes)
        mensagem(:outgoing, dez - 2.minutes, sender: create(:agent_bot))
        expect { listener.conversation_bot_handoff(handoff) }.not_to have_enqueued_job(Ramon::NextResponseSlaJob)
      end
    end
  end

  describe 'SLA da 1ª resposta no expediente (seg–sex, 07h–21h)' do
    it 'conversa nova de sábado: o vigia dispara na segunda às 07h + N' do
      travel_to(Time.zone.parse('2026-12-12 15:00:00 UTC')) do
        conversation
        expect { listener.conversation_created(event) }
          .to have_enqueued_job(Ramon::FirstResponseSlaJob).with(conversation.id).at(Time.zone.parse('2026-12-14 10:05:00 UTC'))
      end
    end
  end
end
