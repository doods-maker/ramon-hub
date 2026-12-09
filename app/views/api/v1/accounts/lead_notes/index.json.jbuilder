# Notas do lead + notas privadas da conversa, em ordem de data; cada uma diz a origem (CV-10).
itens = (@notes.to_a + @notas_da_conversa).sort_by(&:created_at)
json.payload do
  json.array! itens do |item|
    if item.is_a?(LeadNote)
      json.partial! 'lead_note', note: item
    else
      json.id item.id
      json.body item.content
      json.author_name item.sender&.name
      json.created_at item.created_at
      json.origem 'conversa'
    end
  end
end
