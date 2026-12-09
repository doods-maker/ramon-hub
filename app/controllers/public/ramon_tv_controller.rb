# Dados do Placar de TV pelo link só de leitura (RS-22, decisão 2b): sem login, o token é a credencial e só abre isto.
# O token chega só no cabeçalho X-Tv-Token (com hífen: o proxy descarta cabeçalho com sublinhado); caminho e query não
# valem, para o token não ir parar em log. Throttle próprio no rack-attack ('public/ramon_tv').
# Só leitura (GET) e só o hash da TV, que leva iniciais de cliente e nada de telefone ou CPF (Ramon::TvMetrics).
# ActionController::API: sem cookie nem sessão; não cria nem lê sessão de usuário.
class Public::RamonTvController < ActionController::API
  def show
    account = Ramon::TvLink.achar(request.headers['X-Tv-Token'])
    return head :not_found unless account

    response.headers['Cache-Control'] = 'no-store'
    response.headers['X-Robots-Tag'] = 'noindex'
    render json: { tv: Ramon::TvMetrics.new(account).tv }
  end
end
