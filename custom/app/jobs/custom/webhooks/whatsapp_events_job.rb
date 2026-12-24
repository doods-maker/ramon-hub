# Coexistência completa: a sincronização do app WhatsApp Business é importada em silêncio.
module Custom::Webhooks::WhatsappEventsJob
  IMPORTADORES = {
    'history' => 'Whatsapp::Coexistencia::ImportarHistoricoService',
    'smb_app_state_sync' => 'Whatsapp::Coexistencia::ImportarContatosService'
  }.freeze

  def perform(params = {})
    mudanca = params.dig(:entry, 0, :changes, 0) || {}
    # account_update não tem metadata (o canal sai do WABA id): não passa pela busca pelo número.
    return Whatsapp::Coexistencia::ContaAtualizadaService.new(params).perform if mudanca[:field] == 'account_update'

    importador = IMPORTADORES[mudanca[:field]]
    canal = find_channel_from_whatsapp_business_payload(params) if importador
    # Canal inativo segue no super, que registra e para. Importação vai sem o lock por remetente: não é mensagem nova
    # (nem o value.messages[] de mídia do history).
    return super if importador.nil? || channel_is_inactive?(canal)

    importador.constantize.new(channel: canal, value: mudanca[:value]).perform
  end
end
