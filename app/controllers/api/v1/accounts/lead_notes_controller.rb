class Api::V1::Accounts::LeadNotesController < Api::V1::Accounts::BaseController
  before_action :fetch_lead

  # Uma linha do tempo só (CV-10): as notas da conversa entram só para quem vê a conversa (LeadPolicy#conversa?).
  def index
    authorize(@lead, :show?)
    @notas = Ramon::NotasDoLead.new(@lead, com_conversa: policy(@lead).conversa?).perform
  end

  def create
    authorize(@lead, :show?)
    note = @lead.lead_notes.create!(account: @lead.account, user: Current.user, body: params.require(:body))
    @nota = Ramon::NotasDoLead.da_nota(note)
  end

  private

  def fetch_lead
    @lead = Current.account.leads.find(params[:lead_id])
  end
end
