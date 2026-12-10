class Api::V1::Accounts::LeadConfigController < Api::V1::Accounts::BaseController
  before_action :current_account

  def show
    authorize(Lead, :index?)
    @stages = Current.account.lead_stages
    # arquivado sai da lista de escolha (FU-11); os leads continuam com ele
    @lost_reasons = Current.account.lost_reasons.ativos
    @priorities = Current.account.lead_priorities
    @channels = Ramon::SourceCatalog::CHANNELS
    # reorder(nil) anula o default_scope do Lead — DISTINCT + ORDER BY de coluna
    # fora do SELECT é erro no Postgres
    @sources = Current.account.leads.where.not(source: [nil, '']).reorder(nil).distinct.pluck(:source).sort
  end
end
