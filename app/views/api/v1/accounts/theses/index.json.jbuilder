json.array! @theses do |thesis|
  json.id thesis.id
  json.name thesis.name
  json.area thesis.area
  json.description thesis.description
  json.palavras_chave thesis.palavras_chave
  json.active thesis.active
  json.position thesis.position
  json.passa_documentos thesis.passa_documentos
end
