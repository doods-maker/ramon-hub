# Campanha em massa só sai para quem consentiu (LGPD). O gestor pode desligar o filtro na campanha (consentimento via
# contrato/procuração): trigger_rules.only_with_marketing_consent = false. Quem recusou nunca recebe.
#
# O filtro fica em process_contacts porque é o ponto comum: o enterprise envia por ele e não chama process_contact.
module Custom::Whatsapp::OneoffCampaignService
  private

  def process_contacts(contacts)
    liberados, pulados = contacts.partition { |contact| pode_receber?(contact) }
    if pulados.any?
      ids = pulados.map(&:id).join(', ')
      Rails.logger.info "Campaign #{campaign.id}: #{pulados.size} contact(s) skipped without marketing consent (LGPD): #{ids}"
    end
    super(liberados)
  end

  def pode_receber?(contact)
    return true if Ramon::ConsentimentoMarketing.concedido?(contact)

    campaign.trigger_rules&.dig('only_with_marketing_consent') == false && !Ramon::ConsentimentoMarketing.recusado?(contact)
  end
end
