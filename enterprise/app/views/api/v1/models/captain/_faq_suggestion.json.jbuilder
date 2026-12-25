json.id resource.id
json.account_id resource.account_id
json.question resource.question
json.answer resource.answer
json.language resource.language
json.source_count resource.source_count
json.status resource.status
json.current_response resource.response&.slice(:id, :question, :answer) # FORK(ramon): a resposta de hoje, quando a sugestão a atualiza
json.review_reasons Ramon::FaqParaRevisar.motivos(resource.question, resource.answer) # FORK(ramon): valor, prazo, promessa ou dado pessoal
json.created_at resource.created_at.to_i
json.updated_at resource.updated_at.to_i
json.assistant do
  json.partial! 'api/v1/models/captain/assistant', formats: [:json], resource: resource.assistant
end
