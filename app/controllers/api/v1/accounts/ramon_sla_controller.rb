# Relatório de SLA (Resultados → SLA; GL-17): % no prazo do 1º contato e da próxima resposta, estourados e os minutos
# de cada caixa de lead. Só administrador. ?periodo=hoje|semana|mes|mes_passado (padrão mes).
# Os minutos se editam pela API das caixas (first_response_sla_minutes / next_response_sla_minutes), também só admin.
class Api::V1::Accounts::RamonSlaController < Api::V1::Accounts::BaseController
  before_action :check_authorization

  def show
    render json: Ramon::SlaRelatorio.new(account: Current.account, periodo: periodo).perform
  end

  private

  def periodo
    Ramon::Periodo::TODOS.include?(params[:periodo]) ? params[:periodo] : 'mes'
  end

  def check_authorization
    authorize(:ramon_sla, :show?)
  end
end
