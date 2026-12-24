# Campanha em massa só sai para quem consentiu (LGPD). O gestor pode desligar o filtro na campanha (consentimento via
# contrato/procuração): trigger_rules.only_with_marketing_consent = false. Quem recusou nunca recebe.
module Custom::Whatsapp::OneoffCampaignService
  private

  # Antes de qualquer outra checagem: no 4.21.0 a campanha alcança também contato sem telefone (BSUID).
  def process_contact(contact)
    return super if pode_receber?(contact)

    @sem_consentimento = @sem_consentimento.to_i + 1
    Rails.logger.info "Skipping contact #{contact.name} - no marketing consent (LGPD)"
  end

  def process_audience(audience_labels)
    super
    Rails.logger.info "Campaign #{campaign.id}: #{@sem_consentimento.to_i} contact(s) skipped without marketing consent (LGPD)"
  end

  def pode_receber?(contact)
    return true if Ramon::ConsentimentoMarketing.concedido?(contact)

    campaign.trigger_rules&.dig('only_with_marketing_consent') == false && !Ramon::ConsentimentoMarketing.recusado?(contact)
  end
end
