# Conexões (Intranet → Configurações): os sistemas ligados ao hub e o teste de cada um. Só administrador.
class Api::V1::Accounts::RamonConexoesController < Api::V1::Accounts::BaseController
  before_action { authorize(:ramon_conexoes, :index?) }

  def show
    render json: { conexoes: conexoes.lista }
  end

  def testar
    resultado = conexoes.testar(params[:chave].to_s)
    return head(:not_found) if resultado.nil?

    render json: resultado
  end

  private

  def conexoes = Ramon::Conexoes.new(Current.account)
end
