# CPF inteiro do cliente ADVBOX no painel da conversa (decisão do Eduardo, 08/12): qualquer pessoa da equipe vê no
# clique, e cada vez que vê fica uma linha na trilha somente-inclusão (audits) — quem (Current.user), quando, qual
# conversa e qual cliente ADVBOX. O CPF não vai na linha, não fica em cache nem em log: sai só na resposta.
# Uma chamada ao ADVBOX por clique, também fora do expediente (ação explícita e rara; a cota é a do Ramon::AdvboxClient).
module Ramon::CpfDoCliente
  ACAO = 'ver_cpf'.freeze

  # nil = cliente sem CPF de 11 dígitos (ou sumiu do ADVBOX). UnavailableError/RequestError sobem, sem registro.
  def self.revelar(conversation, customer_id, advbox: Ramon::AdvboxClient)
    dados = advbox.customer(customer_id)
    dados = dados['data'] if dados.is_a?(Hash) && dados['data'].is_a?(Hash) # com ou sem envelope, como no Ramon::Andamento
    cpf = dados.is_a?(Hash) ? dados['identification'].to_s.delete('^0-9') : ''
    return unless cpf.size == 11

    Audited.audit_class.create!(auditable: conversation, associated: conversation.account, action: ACAO,
                                audited_changes: {}, comment: "advbox_cliente:#{customer_id}")
    "#{cpf[0, 3]}.#{cpf[3, 3]}.#{cpf[6, 3]}-#{cpf[9, 2]}"
  rescue Ramon::AdvboxClient::NotFoundError
    nil
  end
end
