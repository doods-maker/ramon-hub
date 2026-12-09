# Intranet → Configurações → Motivos de perda (FU-11). Renomear leva o nome novo aos leads (LostReason);
# excluir só apaga sem uso, com uso arquiva.
class Api::V1::Accounts::LostReasonsController < Api::V1::Accounts::BaseController
  before_action :current_account
  before_action :fetch_record, only: [:update, :destroy]

  def index
    authorize LostReason
    @records = Current.account.lost_reasons
  end

  def create
    authorize LostReason
    @record = Current.account.lost_reasons.new(params.permit(:name))
    @record.position = (Current.account.lost_reasons.maximum(:position) || -1) + 1
    @record.save!
    render :show
  end

  def update
    authorize @record
    @record.update!(params.permit(:name, :archived))
    render :show
  end

  def destroy
    authorize @record
    render json: { resultado: @record.remover! }
  end

  def reorder
    authorize LostReason, :reorder?
    ActiveRecord::Base.transaction do
      Array(params[:ids]).each_with_index do |id, i|
        Current.account.lost_reasons.find(id).update!(position: i)
      end
    end
    head :ok
  end

  private

  def fetch_record
    @record = Current.account.lost_reasons.find(params[:id])
  end
end
