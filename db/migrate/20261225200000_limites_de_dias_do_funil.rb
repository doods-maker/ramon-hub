# Limite de dias por etapa do Funil, aprovado pelo Eduardo em 25/12/2026. Só troca quem está no valor antigo de fábrica:
# limite mudado à mão na Configuração do Funil fica como está. Novo (2) e Última chance (7) não mudam.
class LimitesDeDiasDoFunil < ActiveRecord::Migration[8.0]
  # label => [antes, depois]
  LIMITES = {
    'fase-qualificacao' => [3, 5], 'fase-negociacao' => [5, 7], 'fase-assinatura' => [5, 3], 'fase-documentos' => [nil, 10]
  }.freeze

  def up
    LIMITES.each { |label, (antes, depois)| trocar(label, antes, depois) }
  end

  def down
    LIMITES.each { |label, (antes, depois)| trocar(label, depois, antes) }
  end

  private

  def trocar(label, antes, depois)
    LeadStage.where(label: label, stalled_after_days: antes).update_all(stalled_after_days: depois) # rubocop:disable Rails/SkipsModelValidations
  end
end
