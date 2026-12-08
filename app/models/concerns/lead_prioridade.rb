# Prioridade única do lead: a mesma escala da conversa (low/medium/high/urgent). Vazio = Sem prioridade.
# Prefixo nos predicados (priority_high?): Lead.high como escopo seria ambíguo.
# Os ganchos mantêm lead e conversa com o mesmo valor (Ramon::PrioridadeUnica).
module LeadPrioridade
  extend ActiveSupport::Concern

  included do
    enum :priority, Conversation.priorities, prefix: true, validate: { allow_nil: true }

    before_save { Ramon::PrioridadeUnica.herdar_da_conversa(self) }
    # Uma declaração só, com lambda: dois after_*_commit com o mesmo símbolo se sobrescrevem.
    after_commit -> { Ramon::PrioridadeUnica.do_lead(self) }, on: %i[create update],
                                                              if: -> { saved_change_to_priority? || saved_change_to_conversation_id? }
  end
end
