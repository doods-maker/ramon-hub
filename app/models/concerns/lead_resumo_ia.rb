# Último "Resumo da IA" do lead (CV-15): texto, hora e autor em custom_attributes.resumo_ia. O resumo é da conversa,
# então só sai na API para quem vê a conversa (LeadPolicy#conversa?), não basta ver o lead.
module LeadResumoIa
  extend ActiveSupport::Concern

  CHAVE_RESUMO_IA = 'resumo_ia'.freeze
  GRAVAR_RESUMO_IA = "custom_attributes = jsonb_set(COALESCE(custom_attributes, '{}'::jsonb), '{#{CHAVE_RESUMO_IA}}', ?::jsonb)".freeze

  # Direto no banco, só a sub-chave: sem os callbacks do lead (o jsonb dispara exportação e avisos) e sem pisar em
  # escrita concorrente das outras chaves (mesmo padrão do LeadPortal).
  def gravar_resumo_ia!(texto, autor:)
    resumo = { 'texto' => texto, 'em' => Time.current.iso8601, 'autor' => autor }
    self.class.unscoped.where(id: id).update_all([GRAVAR_RESUMO_IA, resumo.to_json]) # rubocop:disable Rails/SkipsModelValidations
  end

  # custom_attributes como sai na API para quem pede: sem o resumo, se a pessoa não vê a conversa do lead.
  def custom_attributes_para(contexto)
    attrs = custom_attributes || {}
    return attrs unless attrs.key?(CHAVE_RESUMO_IA)
    return attrs if contexto[:user] && LeadPolicy.new(contexto, self).conversa?

    attrs.except(CHAVE_RESUMO_IA)
  end
end
