# Consentimento de marketing do contato (LGPD), em custom_attributes.consent_marketing.
module Ramon::ConsentimentoMarketing
  # O cliente responde só uma destas palavras, ou a Meta recusa o envio com 131050 (parou de receber marketing).
  OPT_OUT = %w[parar sair pare cancelar].freeze

  module_function

  # Chamado pelo RamonLeadListener: mensagem recebida ou envio que falhou. Só registra, nada sai pro cliente.
  def registrar_opt_out(message)
    origem = origem_opt_out(message)
    contact = message.conversation.contact
    return if origem.nil? || contact.blank? || recusado?(contact)

    contact.update!(custom_attributes: contact.custom_attributes.to_h.merge(
      'consent_marketing' => { 'granted' => false, 'at' => Time.current.iso8601, 'source' => "opt_out:#{origem}" }
    ))
  end

  def concedido?(contact) = contact.custom_attributes&.dig('consent_marketing', 'granted') == true

  def recusado?(contact) = contact.custom_attributes&.dig('consent_marketing', 'granted') == false

  def origem_opt_out(message)
    return 'meta_131050' if message.external_error.to_s.include?('131050')

    'resposta' if message.incoming? && OPT_OUT.include?(I18n.transliterate(message.content.to_s.downcase).delete('^a-z'))
  end
  private_class_method :origem_opt_out
end
