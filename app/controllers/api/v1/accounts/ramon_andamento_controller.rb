# Botão "Andamento" da conversa da caixa do escritório: rascunho do andamento do processo (ADVBOX), busca de cliente
# e o painel de cliente ADVBOX (cliente, que delega a Ramon::ClienteDaConversa).
# :conversation_id = display_id. Só traduz HTTP; a lógica é de Ramon::Andamento e Ramon::ClienteDaConversa.
class Api::V1::Accounts::RamonAndamentoController < Api::V1::Accounts::BaseController
  before_action :conversa

  def show
    render json: Ramon::Andamento.rascunho(Current.account, telefone: @conversa.contact&.phone_number,
                                                            customer_id: Integer(params[:customer_id], 10, exception: false))
  end

  def clientes
    render json: { clientes: Ramon::Andamento.buscar_clientes(params[:q].to_s) }
  rescue Ramon::AdvboxClient::UnavailableError, Ramon::AdvboxClient::RequestError
    render json: { situacao: 'advbox_fora', clientes: [] }
  end

  def cliente
    render json: Ramon::ClienteDaConversa.consultar(@conversa, customer_id: Integer(params[:customer_id], 10, exception: false))
  end

  private

  def conversa
    @conversa = Current.account.conversations.find_by!(display_id: params[:conversation_id])
    authorize @conversa, :show?
    head :not_found unless @conversa.inbox.portaria_enabled?
  end
end
