class Api::V1::Accounts::CopilotSuggestionsController < Api::V1::Accounts::BaseController
  before_action :current_account
  before_action :check_authorization
  before_action :fetch_suggestion, only: [:apply, :dismiss]
  # Aplicar move etapa, marca Perdido ou gera contrato: é alterar o lead (LeadPolicy#update?).
  before_action -> { authorize(@copilot_suggestion.lead, :update?) }, only: :apply

  def index
    @copilot_suggestions = pending_scope.includes(:lead)
    # "revisou N leads": o universo que o job noturno varre (leads parados) — dos que a pessoa vê
    @reviewed_count = Ramon::LeadRadar.stalled_leads(Current.account).where(id: leads_visiveis.select(:id)).count
  end

  def apply
    return if @copilot_suggestion.apply!(user: Current.user)

    # ação não executada (etapa que não resolve, ZapSign fora do ar, caso ainda
    # não ganho) = sugestão continua pendente; olho humano decide
    render_could_not_create_error(@copilot_suggestion.motivo_da_recusa || 'Não foi possível aplicar esta sugestão')
  end

  def dismiss
    @copilot_suggestion.dismiss!
    render :apply
  end

  # Só draft (vira nota RASCUNHO, nada vai ao cliente). move_stage mexe no funil e alert pede decisão (subir na
  # Esteira ou dispensar): os dois são cartão a cartão (HJ-04). Lead que a pessoa não pode alterar fica de fora.
  def apply_all
    @copilot_suggestions = pending_scope.where(kind: 'draft').includes(:lead).select { |s| policy(s.lead).update? }
    @copilot_suggestions.each { |suggestion| suggestion.apply!(user: Current.user) }
    render :index
  end

  private

  # Cada pessoa vê só a sugestão de lead que ela vê no Funil (LeadPolicy::Scope).
  def visiveis
    Current.account.copilot_suggestions.where(lead_id: leads_visiveis.select(:id))
  end

  def leads_visiveis
    @leads_visiveis ||= policy_scope(Current.account.leads)
  end

  def pending_scope
    visiveis.pending.order(:id)
  end

  def fetch_suggestion
    @copilot_suggestion = visiveis.find(params[:id])
  end

  def check_authorization
    authorize(CopilotSuggestion)
  end
end
