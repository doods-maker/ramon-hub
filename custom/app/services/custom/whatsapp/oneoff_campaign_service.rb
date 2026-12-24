# Campanha em massa só sai para quem consentiu (LGPD). O gestor pode desligar o filtro na campanha (consentimento via
# contrato/procuração): trigger_rules.only_with_marketing_consent = false. Quem recusou nunca recebe.
#
# ATENÇÃO no merge do 4.21.0: lá o enterprise envia por process_contacts e não chama process_contact, e process_audience
# não existe. Sem mudar o filtro para process_contacts(contacts), a campanha sai para quem recusou, sem erro nenhum.
module Custom::Whatsapp::OneoffCampaignService
  private

  def process_contact(contact)
    return super if pode_receber?(contact)

    @pulados_sem_consentimento = @pulados_sem_consentimento.to_i + 1
    Rails.logger.info "Skipping contact #{contact.name} - no marketing consent (LGPD)"
  end

  def process_audience(audience_labels)
    super
    Rails.logger.info "Campaign #{campaign.id}: #{@pulados_sem_consentimento.to_i} contact(s) skipped without marketing consent (LGPD)"
  end

  def pode_receber?(contact)
    return true if Ramon::ConsentimentoMarketing.concedido?(contact)

    campaign.trigger_rules&.dig('only_with_marketing_consent') == false && !Ramon::ConsentimentoMarketing.recusado?(contact)
  end
end
