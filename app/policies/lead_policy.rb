# Quem vê qual lead: admin e os times do comercial e do balcão veem o funil todo; os demais (ex.: advogados)
# veem o lead do cliente cuja conversa eles veem (mesma regra das conversas: caixa, atribuída ou time — ADR 0004),
# o cliente já ganho (passagem pro jurídico) e os casos da tela Cálculos (fora do funil). Lead sem conversa e
# ainda no funil: só a visão total.
class LeadPolicy < ApplicationPolicy
  EQUIPES_VISAO_TOTAL = [Ramon::Papeis::SDR, Ramon::Papeis::CLOSER, 'comercial', Chegada::RECEPCAO, 'controladoria'].freeze

  class Scope < ApplicationPolicy::Scope
    def resolve
      return scope if LeadPolicy.visao_total?(user, account, account_user)

      conversas = Conversations::PermissionFilterService.new(account.conversations, user, account).perform
      scope.where(conversation_id: conversas.select(:id))
           .or(scope.where(contact_id: conversas.select(:contact_id)))
           .or(scope.where.not(won_at: nil))
           .or(scope.where(source: Lead::FONTE_CALCULO))
    end
  end

  def self.visao_total?(user, account, account_user)
    account_user&.administrator? || user.teams.exists?(account_id: account.id, name: EQUIPES_VISAO_TOTAL)
  end

  # Usuários da conta que têm o lead no Scope (tempo real e sino do lead).
  # ponytail: 1–2 consultas por usuário da conta (~20 hoje); se a conta crescer, resolver o Scope em lote.
  def self.quem_ve(lead)
    lead.account.account_users.includes(:user).filter_map do |account_user|
      contexto = { user: account_user.user, account: lead.account, account_user: account_user }
      account_user.user if Scope.new(contexto, Lead.where(id: lead.id)).resolve.exists?
    end
  end

  def index?
    @account_user.administrator? || @account_user.agent?
  end

  # Por registro (record = Lead) o lead tem que estar no Scope; pela classe (lista, criar) não há registro.
  def show?
    index? && (!record.is_a?(Lead) || scope.exists?(id: record.id))
  end

  def for_conversation?
    @account_user.administrator? || @account_user.agent?
  end

  def create?
    @account_user.administrator? || @account_user.agent?
  end

  # Vendedor (time sdr/closer) vê o funil todo, mas só altera o lead dele; o lead ainda sem dono naquele papel segue
  # aberto a quem é do papel (decisão 10/11/2026). Quem não é vendedor altera o que vê.
  def update?
    show? && !(record.is_a?(Lead) && lead_de_outro_vendedor?)
  end

  # Notas privadas e Resumo da IA são da conversa: só quem vê a conversa (ConversationPolicy) os lê; ver o lead
  # (ganho, ou achado pelo contato) não basta.
  def conversa?
    record.conversation.present? && ConversationPolicy.new(user_context, record.conversation).show?
  end

  def portal_link?
    show?
  end

  def follow_up_draft?
    show?
  end

  def horarios_livres?
    show?
  end

  def encaminhar_comercial?
    @account_user.administrator? || @account_user.agent?
  end

  def destroy?
    @account_user.administrator?
  end

  # Reunião qualificada é base do prêmio do SDR (regulamento §2): quem marca é o
  # Closer do lead (ou alguém do time closer, se o lead ainda não tem) ou o gestor.
  def reuniao?
    return true if @account_user.administrator?
    return record.closer_id == @user.id if record.closer_id.present?

    Ramon::Papeis.membro?(@account, @user, Ramon::Papeis::CLOSER)
  end

  private

  def lead_de_outro_vendedor?
    return false if @account_user.administrator?

    colunas = Ramon::Papeis::COLUNA.select { |papel, _| Ramon::Papeis.membro?(@account, @user, papel) }.values
    colunas.any? && colunas.none? { |coluna| [nil, @user.id].include?(record[coluna]) }
  end
end
