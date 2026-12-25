# Contadores do menu de Conversas (todas, caixas, times e etiquetas; e menções, participando, não atendidas e pastas):
# aprovados pelo Eduardo para entrar com a 4.21.0. A migração do oficial (20260629000000) deixa o segundo desligado.
class LigaContadoresDoMenu < ActiveRecord::Migration[8.0]
  def up
    %i[conversation_unread_counts unread_count_for_filters].each do |recurso|
      Account.update_all(Account.set_flag_sql(:"feature_#{recurso}", true)) # rubocop:disable Rails/SkipsModelValidations
    end
  end

  def down
    # o recurso segue sob controle do Super Admin
  end
end
