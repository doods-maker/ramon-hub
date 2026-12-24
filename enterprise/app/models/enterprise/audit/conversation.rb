module Enterprise::Audit::Conversation
  extend ActiveSupport::Concern

  included do
    # FORK(ramon): o RamonConversa já declara (atribuição e time); no audited 5.8 a segunda chamada apagaria a primeira.
    audited only: [], on: [:destroy] unless respond_to?(:audited_options)
  end
end
