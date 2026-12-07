# Notas de revisão por peça/roteiro. @primeiro-nome no texto avisa a pessoa no 1:1 da Equipe (só quando o autor é usuário do hub).
module Ramon::Notas
  module_function

  def criar(alvo, texto:, autor:)
    nota = PecaNota.create!(gravacao(alvo, texto, autor))
    avisar(nota, alvo, autor) if autor.is_a?(User)
    nota
  end

  def gravacao(alvo, texto, autor)
    quem = autor.is_a?(User) ? { user: autor, autor_nome: autor.available_name, origem: 'hub' } : { autor_nome: autor[:nome], origem: autor[:origem] }
    chave = alvo.is_a?(Peca) ? { peca: alvo } : { slot: alvo }
    { account_id: alvo.account_id, texto: texto.to_s.strip }.merge(quem, chave)
  end

  def avisar(nota, alvo, autor)
    return unless Ramon::Equipe.caixa(alvo.account)

    mencionados(alvo.account, nota.texto, autor).each do |pessoa|
      conversa = Ramon::Equipe.conversa_1a1(alvo.account, autor, pessoa)
      conversa.messages.create!(message_type: :outgoing, account_id: conversa.account_id, inbox_id: conversa.inbox_id,
                                content: mensagem(nota, alvo), sender: autor)
    end
  end

  # ponytail: homônimo recebe também; nome completo se incomodar.
  def mencionados(account, texto, autor)
    tokens = texto.scan(/@(\p{L}+)/).flatten.map { |t| normalizar(t) }
    account.users.where.not(id: autor.id).select { |u| tokens.include?(normalizar(u.available_name.to_s.split.first)) }
  end

  def normalizar(palavra) = I18n.transliterate(palavra.to_s).downcase

  def mensagem(nota, alvo)
    base = "#{ENV.fetch('FRONTEND_URL', '')}/app/accounts/#{alvo.account_id}/ramon/marketing/planner"
    return "💬 Nota na peça «#{alvo.gancho}»: #{nota.texto} — #{base}?peca=#{alvo.id}" if alvo.is_a?(Peca)

    dia = alvo.inicio.in_time_zone('America/Sao_Paulo').to_date
    "💬 Nota no roteiro «#{alvo.tema}»: #{nota.texto} — #{base}?slot=#{alvo.id}&dia=#{dia}"
  end
end
