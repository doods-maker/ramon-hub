# Revisão de uma peça ou de um roteiro (slot): notas da equipe. O controller que inclui define `revisao_alvo` (@peca ou @slot)
# e a autorização (`notas?`, `criar_nota?`) vem do check_authorization dele.
module RamonRevisaoDoAlvo
  extend ActiveSupport::Concern

  def notas
    lista = revisao_alvo.notas.order(:created_at, :id).to_a
    # Só o admin zera o "novo"; update_columns para não mexer no updated_at (Peca#quando cai nele).
    # Marca lida só até a nota mais nova devolvida: uma que chegue entre a listagem e aqui continua "nova".
    revisao_alvo.update_columns(notas_lidas_em: lista.last.created_at) if Current.account_user.administrator? && lista.any? # rubocop:disable Rails/SkipsModelValidations
    render json: { notas: lista.map { |n| nota_json(n) }, mencionaveis: mencionaveis }
  end

  def criar_nota
    nota = Ramon::Notas.criar(revisao_alvo, texto: params[:texto], autor: Current.user)
    render json: nota_json(nota), status: :created
  rescue ActiveRecord::RecordInvalid => e
    render json: { error: e.record.errors.full_messages.to_sentence }, status: :unprocessable_entity
  end

  def versoes
    lista = revisao_alvo.versoes.includes(:user).order(created_at: :desc, id: :desc).limit(20)
    render json: lista.map { |v| versao_json(v) }
  end

  def revisao_link
    render json: { url: Ramon::RevisaoLink.gerar(revisao_alvo) }
  end

  private

  def versao_json(versao)
    { id: versao.id, campo: versao.campo, antes: versao.antes, depois: versao.depois, autor: versao.user&.available_name,
      origem: versao.origem, created_at: versao.created_at.iso8601 }
  end

  def nota_json(nota)
    { id: nota.id, autor: nota.autor_nome, origem: nota.origem, texto: nota.texto, created_at: nota.created_at.iso8601 }
  end

  def mencionaveis
    Current.account.users.map { |u| { id: u.id, nome: u.available_name.to_s.split.first } }
  end
end
