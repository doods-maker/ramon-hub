# frozen_string_literal: true

# Criar lead da conversa e origem do lead — regra fixa (decisão do Eduardo 08/10), chamada pelo RamonLeadListener.
# É o código de sempre, que morava no ouvinte (mudou de arquivo na B5-leads, sem mudar nada).
module Ramon::LeadDaConversa
  module_function

  # Só caixas com "Criar lead" ligado e conversa com contato. Conversa que a equipe abriu pelo celular (eco da coexistência)
  # não vira lead enquanto o cliente não responde: fornecedor, familiar, cliente antigo (o RamonLeadListener cria na resposta).
  def cabe?(conversation)
    conversation.inbox&.auto_create_lead? && conversation.contact.present? && !aberta_pelo_celular?(conversation)
  end

  def aberta_pelo_celular?(conversation) = eco?(conversation.messages.first) && conversation.messages.incoming.none?

  def eco?(message) = message.present? && message.content_attributes['external_echo'].present?

  # Liga a conversa ao lead aberto do mesmo contato (pessoa ≠ caso: lead fechado não conta) ou cria o lead na 1ª etapa.
  def criar_ou_ligar(conversation)
    account = conversation.account
    contact = conversation.contact
    lead = account.leads.open.find_by(contact_id: contact.id)
    return lead.tap { |l| l.update!(conversation_id: conversation.id) } if lead

    account.leads.create!(
      name: contact.name.presence || contact.phone_number || contact.identifier,
      lead_stage: account.lead_stages.order(:position).first,
      contact_id: contact.id,
      conversation_id: conversation.id
    )
  end

  def origem(lead, message)
    apply_meta_referral(lead, message)
    Ramon::OrigemPostInstagram.aplicar(lead, message)
    derive_channel_from_first_contact(lead, message)
    Ramon::TeseAutomatica.definir(lead, message)
  end

  def referral_da(message) = message.content_attributes.with_indifferent_access[:referral]

  # Atribuição: o referral da Meta (click-to-WhatsApp) chega na primeira mensagem, depois do conversation_created.
  def apply_meta_referral(lead, message)
    referral = referral_da(message)
    return if referral.blank?

    meta = referral.slice('source_id', 'source_type', 'source_url', 'headline', 'ctwa_clid')
                   .merge('inbox_id' => message.inbox_id,
                          'waba_id' => message.inbox&.channel.try(:provider_config)&.dig('business_account_id')).compact_blank
    attrs = { custom_attributes: lead.custom_attributes.merge('meta_referral' => meta) }
    if lead.source.blank?
      attrs[:source] = referral_source_label(referral)
      attrs[:channel] = 'meta_ads'
    end
    lead.update!(attrs)
  end

  def referral_source_label(referral)
    detail = referral['source_id'].presence || referral['headline'].presence
    ['anuncio-meta', detail].compact.join(': ').truncate(255)
  end

  # Regra de negócio (13/08, design funil-estrategico): nos números da banca, quem chega sem anúncio e sem assinatura de
  # site/LP/bio veio por indicação. 'outro' é o sentinela de "não derivado" — canal manual ou já derivado (landing_page,
  # meta_ads) nunca é sobrescrito.
  def derive_channel_from_first_contact(lead, message)
    return unless lead.channel == 'outro'

    channel, source = Ramon::SourceCatalog.derive_from_message(message.content)
    channel ||= message.inbox&.channel_type == 'Channel::Instagram' ? 'instagram' : 'indicacao'
    attrs = { channel: channel }
    attrs[:source] = source if source.present? && lead.source.blank?
    lead.update!(attrs)
  end
end
