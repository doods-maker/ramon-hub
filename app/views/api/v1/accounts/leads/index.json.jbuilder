funil_acoes = FunilAcao.chips(@leads.map(&:id))
json.payload do
  json.array! @leads, partial: 'lead', as: :lead, locals: { slim: true, funil_acoes: funil_acoes }
end
# "N de M" do Funil: o total do quadro sem filtro (só no índice do Funil; nem Ctrl+K nem a visão por pessoa).
json.meta { json.total_quadro @total_quadro } unless @total_quadro.nil?
