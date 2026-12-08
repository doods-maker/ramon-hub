# Sai inteiro no P08c (git rm), junto com lead_priorities.
# Alinha os dados de hoje à prioridade única (rake ramon:funil:prioridade_unica): leads com a lista antiga, conversas e
# os quadros salvos do funil. Ensaio (aplicar: false) roda o mesmo código e desfaz.
module Ramon::PrioridadeUnica::Alinhamento
  module_function

  # Peso de lead_priorities (lista antiga) → valor da escala.
  ENUM_POR_PESO = { 1 => 'low', 2 => 'medium', 3 => 'high', 4 => 'urgent' }.freeze
  QUADROS = %w[ramon_lead_boards ramon_lead_views].freeze

  # 1. lead sem priority e com a linha antiga recebe o valor pelo peso (o gravado depois do deploy vence);
  # 2. por conversa: vale o lead com prioridade atualizado por último, senão a da conversa; conversa e leads acompanham.
  # ponytail: update_columns de propósito (alinhamento não é troca de usuário: sem histórico, mensagem nem websocket).
  # Limite: tela aberta só vê o valor alinhado depois de recarregar. Carrega os leads da conta em memória (centenas, ok).
  # 3. quadros salvos do funil: o filtro antigo leadPriorityId vira priority (converter_quadros).
  def alinhar!(account, aplicar: false)
    linhas = account.lead_priorities.pluck(:id, :name, :weight)
    resultado = { pesos_invalidos: pesos_invalidos(linhas), leads: 0, conversas: 0, conflitos: 0, quadros: 0,
                  filtros_descartados: 0, aplicado: false }
    return resultado if resultado[:pesos_invalidos].any?

    valor_por_id = linhas.to_h { |id, _nome, peso| [id, ENUM_POR_PESO[peso]] }
    # requires_new: sem savepoint, o Rollback dentro de outra transação (a do RSpec) seria engolido sem desfazer nada.
    ActiveRecord::Base.transaction(requires_new: true) do
      leads = preencher_do_legado(account, valor_por_id)
      alinhar_conversas(account, resultado, leads)
      resultado[:leads] = leads.size
      resultado[:quadros], resultado[:filtros_descartados] = converter_quadros(account, valor_por_id).values_at(:convertidos, :descartados)
      raise ActiveRecord::Rollback unless aplicar
    end
    resultado.merge(aplicado: aplicar)
  end

  # Nome das linhas com peso fora da escala ou repetido: com alguma, o alinhar! não grava nada.
  def pesos_invalidos(linhas)
    contagem = linhas.map(&:last).tally
    linhas.filter_map { |_id, nome, peso| nome if !ENUM_POR_PESO.key?(peso) || contagem[peso] > 1 }
  end

  # Devolve o Set dos ids gravados (o passo das conversas soma os dele sem contar duas vezes).
  def preencher_do_legado(account, valor_por_id)
    Lead.where(account_id: account.id, priority: nil, lead_priority_id: valor_por_id.keys).unscope(:order)
        .find_each.with_object(Set.new) do |lead, gravados|
      lead.update_columns(priority: valor_por_id[lead.lead_priority_id]) # rubocop:disable Rails/SkipsModelValidations
      gravados << lead.id
    end
  end

  def alinhar_conversas(account, resultado, leads_gravados)
    por_conversa = Lead.where(account_id: account.id).where.not(conversation_id: nil).unscope(:order).group_by(&:conversation_id)
    account.conversations.where(id: por_conversa.keys).find_each do |conversa|
      alinhar_conversa(conversa, por_conversa[conversa.id], resultado, leads_gravados)
    end
  end

  # Por conversa, não por lead: laço por lead deixaria o resultado na ordem do laço e a 2ª rodada mudaria de novo.
  def alinhar_conversa(conversa, leads, resultado, leads_gravados)
    resultado[:conflitos] += 1 if (leads.map(&:priority) << conversa.priority).compact.uniq.size > 1
    valor = valor_que_vale(conversa, leads)
    return if valor.nil?

    if conversa.priority != valor
      conversa.update_columns(priority: valor) # rubocop:disable Rails/SkipsModelValidations
      resultado[:conversas] += 1
    end
    gravar_leads(leads.reject { |l| l.priority == valor }, valor, leads_gravados)
  end

  # O lead vence; entre leads que discordam, o atualizado por último (decisão de 07/12). Sem nenhum, o da conversa.
  def valor_que_vale(conversa, leads)
    leads.select(&:priority).max_by { |l| [l.updated_at, l.id] }&.priority || conversa.priority
  end

  def gravar_leads(leads, valor, leads_gravados)
    leads.each do |lead|
      lead.update_columns(priority: valor) # rubocop:disable Rails/SkipsModelValidations
      leads_gravados << lead.id
    end
  end

  # Quadros salvos do funil (users.ui_settings, por usuário da conta): filters.leadPriorityId vira filters.priority pelo peso.
  # Id que não existe em conta nenhuma: só esse filtro sai, com log. Id da lista de outra conta fica como está (o rake
  # daquela conta converte).
  # ponytail: aba aberta durante o deploy pode regravar o quadro antigo (o front manda os ui_settings que tem em memória);
  # por isso é idempotente, e a Task 12 roda o ensaio de novo no dia seguinte.
  def converter_quadros(account, valor_por_id)
    contagem = { convertidos: 0, descartados: 0 }
    # Sem joins + distinct: users.tokens é json e o Postgres não compara json (lição de 03/07).
    User.where(id: account.account_users.select(:user_id)).find_each do |user|
      next unless user.ui_settings.is_a?(Hash)

      novo = user.ui_settings.deep_dup
      QUADROS.each do |chave|
        next unless novo[chave].is_a?(Array)

        novo[chave].each_with_index { |quadro, i| converter_quadro(user, quadro, i, valor_por_id, contagem) }
      end
      user.update_columns(ui_settings: novo) if novo != user.ui_settings # rubocop:disable Rails/SkipsModelValidations
    end
    contagem
  end

  def converter_quadro(user, quadro, indice, valor_por_id, contagem)
    filtros = quadro['filters'] if quadro.is_a?(Hash)
    return unless filtros.is_a?(Hash) && filtros.key?('leadPriorityId')

    acao, prioridade = destino_do_filtro(filtros['leadPriorityId'], valor_por_id)
    return if acao == :manter

    valor = filtros.delete('leadPriorityId')
    case acao
    when :converter
      filtros['priority'] = prioridade
      contagem[:convertidos] += 1
    when :descartar
      contagem[:descartados] += 1
      logar_descarte(user, quadro, indice, valor)
    end
  end

  # Sem o nome do quadro: é texto livre do usuário.
  def logar_descarte(user, quadro, indice, valor)
    quadro_id = quadro['id'] || "legado #{indice}"
    Rails.logger.warn("[prioridade_unica] usuario #{user.id} quadro #{quadro_id}: prioridade #{valor} não existe; filtro descartado")
  end

  # [:converter, valor da escala]; [:tirar] (vazio); [:manter] (id da lista de outra conta); [:descartar] (não existe ou
  # não é id: só String ou Integer chegam ao banco).
  def destino_do_filtro(valor, valor_por_id)
    case valor
    when nil, /\A[[:space:]]*\z/ then return [:tirar]
    when String, Integer then id = Integer(valor.to_s, 10, exception: false)
    else return [:descartar]
    end
    return [:converter, valor_por_id[id]] if valor_por_id.key?(id)

    id && LeadPriority.unscoped.exists?(id: id) ? [:manter] : [:descartar]
  end
  private_class_method :pesos_invalidos, :preencher_do_legado, :alinhar_conversas, :alinhar_conversa, :valor_que_vale, :gravar_leads,
                       :converter_quadros, :converter_quadro, :logar_descarte, :destino_do_filtro
end
