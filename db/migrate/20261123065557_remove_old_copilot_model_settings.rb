class RemoveOldCopilotModelSettings < ActiveRecord::Migration[7.2]
  # FORK(ramon): esvaziada. A do oficial apaga a escolha de modelo do Copiloto antigo dele, e a chave `copilot` aqui é a
  # do Copiloto do escritório (Ramon::LlmEscolha), que continua valendo.
  def up; end

  def down; end
end
