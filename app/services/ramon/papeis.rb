# Papéis comerciais (playbook operacional §13, item 1): SDR e Closer são os
# Times nativos `sdr` e `closer` (Configurações → Times); gestor = administrador
# da conta. Sem tabela própria de propósito — o Chatwoot já tem a tela de times.
module Ramon::Papeis
  module_function

  SDR = 'sdr'.freeze
  CLOSER = 'closer'.freeze
  # Modelo B (uma pessoa faz fechamento + documentação): fica no time `closer`; o papel sai da meta lançada no Extrato.
  HIBRIDO = 'hibrido'.freeze
  JURIDICO = 'advogados'.freeze # time nativo já existente
  COLUNA = { SDR => :sdr_id, CLOSER => :closer_id }.freeze

  def membro_ids(account, papel)
    account.teams.find_by(name: papel)&.members&.pluck(:id) || []
  end

  def membro?(account, user, papel)
    user.present? && membro_ids(account, papel).include?(user.id)
  end

  # O papel de vendedor da pessoa (SDR ou Closer), nil se não é vendedor. Fila e meta do dia saem daqui.
  def papel_de(account, user)
    COLUNA.keys.find { |papel| membro?(account, user, papel) }
  end

  def gestor_ids(account)
    account.account_users.administrator.pluck(:user_id)
  end

  # Distribuição: o membro do time com menos leads abertos naquele papel
  # (empate → menor id). Com 1 pessoa é sempre ela; com 2 (mar/27) a carga
  # se equilibra sozinha. nil = time vazio (lead fica sem dono, como antes).
  def proximo(account, papel)
    ids = membro_ids(account, papel)
    return nil if ids.empty?

    coluna = COLUNA.fetch(papel)
    carga = account.leads.open.where(coluna => ids).reorder(nil).group(coluna).count
    User.find_by(id: ids.min_by { |id| [carga[id] || 0, id] })
  end

  # Reunião marcada sem Closer → membro do time `closer`.
  def atribuir_closer!(lead)
    return if lead.closer_id.present?

    closer = proximo(lead.account, CLOSER)
    lead.update!(closer: closer) if closer
  end
end
