# Prioridade única do lead: a mesma escala da conversa (low/medium/high/urgent). Vazio = Sem prioridade.
# Prefixo nos predicados (priority_high?): Lead.high como escopo seria ambíguo.
module LeadPrioridade
  extend ActiveSupport::Concern

  included do
    enum :priority, Conversation.priorities, prefix: true, validate: { allow_nil: true }
  end
end
