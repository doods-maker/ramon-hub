# Revisão de uma peça ou de um roteiro (slot): notas da equipe. O controller que inclui define `revisao_alvo` (@peca ou @slot)
# e a autorização (`notas?`, `criar_nota?`) vem do check_authorization dele. Versões e link de revisão entram nas próximas tarefas.
module RamonRevisaoDoAlvo
  extend ActiveSupport::Concern

  def notas
    lista = revisao_alvo.notas.order(:created_at, :id).to_a
    # Só o admin zera o "novo"; update_columns para não mexer no updated_at (Peca#quando cai nele).
    revisao_alvo.update_columns(notas_lidas_em: Time.current) if Current.account_user.administrator? # rubocop:disable Rails/SkipsModelValidations
    render json: { notas: lista.map { |n| nota_json(n) }, mencionaveis: mencionaveis }
  end

  def criar_nota
    nota = Ramon::Notas.criar(revisao_alvo, texto: params[:texto], autor: Current.user)
    render json: nota_json(nota), status: :created
  rescue ActiveRecord::RecordInvalid => e
    render json: { error: e.record.errors.full_messages.to_sentence }, status: :unprocessable_entity
  end

  private

  def nota_json(nota)
    { id: nota.id, autor: nota.autor_nome, origem: nota.origem, texto: nota.texto, created_at: nota.created_at.iso8601 }
  end

  def mencionaveis
    Current.account.users.map { |u| { id: u.id, nome: u.available_name.to_s.split.first } }
  end
end
