class Api::V1::Accounts::RamonRelatoriosController < Api::V1::Accounts::BaseController
  before_action :current_account
  before_action :check_authorization

  # Sem theme: a tela soma theme=night só no tema escuro do hub (RS-32).
  EMBED_HASH = '#bordered=false&titled=false'.freeze

  def show
    site_url = ENV.fetch('RAMON_METABASE_SITE_URL', nil)
    secret = ENV.fetch('RAMON_METABASE_SECRET_KEY', nil)
    # ?painel=marketing: aba Tráfego da área Marketing (dashboard próprio no mesmo Metabase).
    dashboard_id = ENV.fetch(params[:painel] == 'marketing' ? 'RAMON_METABASE_MARKETING_ID' : 'RAMON_METABASE_DASHBOARD_ID', nil)
    not_configured = [site_url, secret].any?(&:blank?) || dashboard_id.to_i <= 0
    return render json: { configured: false } if not_configured

    # exp 8h (Metabase revalida a cada interação do iframe): URL-bearer vive mais no access log do bi.*, mas só lê o dashboard embarcado.
    expira = 8.hours.from_now
    payload = { resource: { dashboard: dashboard_id.to_i }, params: {}, exp: expira.to_i }
    token = JWT.encode(payload, secret, 'HS256')
    # expires_at: a tela renova o link um pouco antes de vencer.
    render json: { configured: true, url: "#{site_url}/embed/dashboard/#{token}#{EMBED_HASH}", expires_at: expira.iso8601 }
  end

  private

  def check_authorization
    authorize(:ramon_relatorio, :show?)
  end
end
