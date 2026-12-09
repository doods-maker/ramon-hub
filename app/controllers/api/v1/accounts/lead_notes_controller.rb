class Api::V1::Accounts::LeadNotesController < Api::V1::Accounts::BaseController
  # ponytail: teto das notas privadas da conversa na aba Notas; paginar se uma conversa passar disso.
  NOTAS_DA_CONVERSA = 100

  before_action :fetch_lead

  # Uma linha do tempo só (CV-10, decisão 11a): as notas do lead e as notas privadas da conversa dele.
  def index
    authorize(@lead, :show?)
    @notes = @lead.lead_notes.includes(:user)
    @notas_da_conversa = notas_da_conversa
  end

  def create
    authorize(@lead, :show?)
    @note = @lead.lead_notes.create!(account: @lead.account, user: Current.user, body: params.require(:body))
  end

  private

  def notas_da_conversa
    return [] if @lead.conversation.blank?

    @lead.conversation.messages.where(private: true).where.not(content: [nil, ''])
         .includes(:sender).reorder(:created_at).last(NOTAS_DA_CONVERSA)
  end

  def fetch_lead
    @lead = Current.account.leads.find(params[:lead_id])
  end
end
