# Varredura dos comentários do Instagram (a cada 5 min): sem token ou sem RAMON_CONTEUDO_ACCOUNT_ID, não faz nada.
# Webhook `comments` só com o app RA CRM publicado; até lá, varredura.
class Ramon::IgComentariosJob < ApplicationJob
  queue_as :scheduled_jobs

  def perform
    token = Ramon::IgComentarios.token
    return if token.blank?

    conta = Account.find_by(id: ENV.fetch('RAMON_CONTEUDO_ACCOUNT_ID', nil))
    return if conta.nil?

    Ramon::IgComentarios.sincronizar(conta, token: token)
  rescue StandardError => e # Meta fora, token vencido: loga e tenta na próxima rodada
    Rails.logger.warn("IgComentariosJob: #{e.class.name} #{e.message}")
  end
end
