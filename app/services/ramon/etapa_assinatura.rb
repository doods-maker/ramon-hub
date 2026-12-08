# Etapa Assinatura do funil (Desenho 2, passo E2): o lead com contrato criado no ZapSign espera a assinatura aqui,
# logo depois de Proposta (label `fase-negociacao`, que nunca muda). Idempotente: reaproveita pelo label e só
# reposiciona o que mudou. Não grava `probability` nem `stalled_after_days`: o Eduardo preenche na Configuração do Funil.
# Etapa reaproveitada que esteja ganha/perdida volta aberta (Assinatura é etapa de andamento).
# `nome_cliente` (texto que o cliente lê no portal) só na criação: é gate do Eduardo.
# ponytail: conta nova ganha a Assinatura pelo seed; esta rake é para a conta que já existe.
module Ramon::EtapaAssinatura
  LABEL = 'fase-assinatura'.freeze
  PROPOSTA = 'fase-negociacao'.freeze

  module_function

  def criar!(account, nome_cliente: nil)
    account.transaction do
      proposta = account.lead_stages.find_by!(label: PROPOSTA)
      etapa = account.lead_stages.find_or_create_by!(label: LABEL) do |nova|
        nova.assign_attributes(name: 'Assinatura', color: '#8b5cf6', nome_cliente: nome_cliente)
      end
      etapa.update!(is_won: false, is_lost: false) if etapa.is_won || etapa.is_lost
      Ramon::EtapasPosVenda.reposicionar!(account, proposta, [etapa])
      etapa
    end
  end
end
