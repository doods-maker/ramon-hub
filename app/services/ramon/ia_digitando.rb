# "IA digitando…" só para a equipe (R8): o turno v2 da IA fica entre um typing_on e um typing_off com o assistente.
# Vai direto pela ActionCable aos tokens da equipe (ActionCableListener#ia_digitando) — nunca pelo dispatcher nem pelo
# Conversations::TypingStatusManager, que levariam o aviso ao contato do widget e aos webhooks da conta/caixa (n8n, pontes).
# Evento efêmero: não grava mensagem nem mexe no rastro do P17. Entra por prepend no ResponseBuilderJob (1 linha no fim).
module Ramon::IaDigitando
  def self.durante(conversation, assistant)
    avisar(conversation, assistant, true)
    yield
  ensure
    avisar(conversation, assistant, false)
  end

  # Falha no aviso nunca derruba o turno da IA.
  def self.avisar(conversation, assistant, ligado)
    ActionCableListener.instance.ia_digitando(conversation, assistant, ligado)
  rescue StandardError => e
    Rails.logger.warn("Ramon::IaDigitando: #{e.class}: #{e.message}")
    nil
  end

  private

  def generate_response_with_v2
    Ramon::IaDigitando.durante(@conversation, @assistant) { super }
  end
end
