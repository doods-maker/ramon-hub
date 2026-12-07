# Revisão pública (link com token, sem login): a pessoa vê a peça/roteiro e só pode comentar. Herda de ActionController::Base
# (CSRF ligado) como o portal do lead; o layout traz noindex. Nada de e-mail/telefone/ids de usuário na página.
class Public::RamonRevisaoController < ActionController::Base
  layout 'ramon_portal'

  before_action :fetch_alvo

  def show
    carregar_notas
  end

  def comentar
    Ramon::Notas.criar(@alvo, texto: params[:texto], autor: { nome: params[:nome].to_s.strip, origem: 'link' })
    redirect_to ramon_revisao_path(params[:token]), flash: { portal_notice: 'Comentário enviado.' }
  rescue ActiveRecord::RecordInvalid => e
    @erro = e.record.errors.full_messages.to_sentence
    carregar_notas
    render :show, status: :unprocessable_entity
  end

  private

  def fetch_alvo
    @alvo = Ramon::RevisaoLink.achar(params[:token])
    render :invalid, status: :not_found unless @alvo
  end

  def carregar_notas
    @notas = @alvo.notas.order(:created_at, :id).to_a
  end
end
