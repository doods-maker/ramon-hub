module Custom::Message
  # Senha (gov.br e afins) nunca vai para a IA (Ramon::SenhaForaDaIa).
  def content_for_llm
    Ramon::SenhaForaDaIa.para_llm(self, super)
  end

  private

  # Mensagem importada do histórico da coexistência não reabre conversa, não dispara evento, não reenvia ao
  # WhatsApp, não roda template nem mexe na atividade (o importador define last_activity_at). Ver Ramon::Silencio.
  def execute_after_create_commit_callbacks
    super unless Current.importacao_silenciosa
  end

  # No 4.21.0 sai do callback acima e passa a rodar sozinho antes do commit.
  def set_conversation_activity
    super unless Current.importacao_silenciosa
  end

  # Intervenção pontual da equipe (Ramon): a resposta da pessoa sai e a IA segue com a conversa.
  def mark_pending_conversation_as_open_for_human_response
    super unless content_attributes.to_h.with_indifferent_access[:ramon_manter_ia]
  end

  # searchkick só é instalado no load da classe quando advanced_search_allowed?;
  # em specs a classe pode carregar sem ele (ordem de load) e should_index? ser stubado.
  def reindex_for_search
    super if respond_to?(:reindex)
  end
end
