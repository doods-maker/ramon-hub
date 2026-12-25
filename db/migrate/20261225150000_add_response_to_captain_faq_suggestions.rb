# Sugestão que atualiza uma resposta que já está na base (antes e depois); nil = resposta nova.
# Resposta apagada: a sugestão vira resposta nova.
class AddResponseToCaptainFaqSuggestions < ActiveRecord::Migration[7.1]
  def change
    add_reference :captain_faq_suggestions, :response, foreign_key: { to_table: :captain_assistant_responses, on_delete: :nullify }
  end
end
