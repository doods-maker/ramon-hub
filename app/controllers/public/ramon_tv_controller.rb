# Dados do Placar de TV pelo link só de leitura (RS-22, decisão 2b): sem login, o token é a credencial e só abre isto.
# Só leitura (GET) e só o hash da TV, que leva iniciais de cliente e nada de telefone ou CPF (Ramon::TvMetrics).
# ActionController::API: sem cookie nem sessão; não cria nem lê sessão de usuário.
class Public::RamonTvController < ActionController::API
  def show
    account = Ramon::TvLink.achar(params[:token])
    return head :not_found unless account

    response.headers['Cache-Control'] = 'no-store'
    response.headers['X-Robots-Tag'] = 'noindex'
    render json: { tv: Ramon::TvMetrics.new(account).tv }
  end
end
