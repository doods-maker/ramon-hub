json.payload do
  json.array! @copilot_suggestions, partial: 'copilot_suggestion', as: :suggestion
end
