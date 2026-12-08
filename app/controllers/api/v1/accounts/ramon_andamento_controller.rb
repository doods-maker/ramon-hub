# Botão "Andamento" da conversa da caixa do escritório: rascunho do andamento do processo (ADVBOX), busca de cliente
# e o painel de cliente ADVBOX (cliente, que delega a Ramon::ClienteDaConversa; cpf, o CPF inteiro no clique, Ramon::CpfDoCliente).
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

  # POST (nunca na URL) e no-store: o CPF inteiro só vive na resposta e no estado do componente.
  def cpf
    customer_id = Integer(params[:customer_id].to_s, 10, exception: false)
    return render(json: { situacao: 'sem_cpf' }, status: :unprocessable_entity) unless customer_id

    cpf = Ramon::CpfDoCliente.revelar(@conversa, customer_id)
    return render(json: { situacao: 'sem_cpf' }, status: :unprocessable_entity) unless cpf

    no_store
    render json: { cpf: cpf }
  rescue Ramon::AdvboxClient::UnavailableError, Ramon::AdvboxClient::RequestError
    render json: { situacao: 'advbox_fora' }, status: :service_unavailable
  end

  private

  def conversa
    @conversa = Current.account.conversations.find_by!(display_id: params[:conversation_id])
    authorize @conversa, :show?
    head :not_found unless @conversa.inbox.portaria_enabled?
  end
end
