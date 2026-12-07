# Prioridade única: lead e conversa guardam o mesmo valor, na escala da conversa (low/medium/high/urgent; vazio = Sem
# prioridade). Cada tabela tem a sua coluna e este módulo mantém as duas iguais: conversa sem lead e lead sem conversa se
# bastam. Regra de conflito ao ligar conversa a lead: vale a do lead; lead sem prioridade herda a da conversa.
# Quem chama: LeadPrioridade (before_save e after_commit do lead) e RamonConversa (after_update_commit da conversa).
module Ramon::PrioridadeUnica # rubocop:disable Metrics/ModuleLength -- alinhar! e quadros são de uma vez só e saem no P08c, com a tabela
  module_function

  # Rótulo gravado (dado, não texto de tela): histórico e condições de fluxo comparam com ele, então não segue o idioma.
  ROTULO = { 'urgent' => 'Urgente', 'high' => 'Alta', 'medium' => 'Média', 'low' => 'Baixa' }.freeze

  def rotulo(priority)
    ROTULO[priority]
  end

  # before_save do lead: ganhou conversa e está sem prioridade → herda a da conversa no mesmo save (sem update! aninhado).
  def herdar_da_conversa(lead)
    return unless lead.will_save_change_to_conversation_id? && lead.priority.nil?

    lead.priority = lead.conversation&.priority
  end

  # after_commit do lead (mudou a prioridade ou a conversa): a conversa passa a ter a do lead. O lead vence.
  # Erro aqui não sobe: o save do lead já está gravado, e uma exceção pularia os after_commit seguintes do lead (ganhou,
  # Meta, Drive, histórico, evento). O lado desalinhado se corrige na próxima troca.
  def do_lead(lead)
    conversa = lead.conversation
    return if conversa.nil? || conversa.priority == lead.priority

    conversa.update!(priority: lead.priority)
  rescue StandardError => e
    ChatwootExceptionTracker.new(e, account: lead.account).capture_exception
  end

  # after_update_commit da conversa (mudou a prioridade): todos os leads dela acompanham.
  # ponytail: o laço termina por igualdade; nenhum lado grava valor igual.
  # Erro num lead não para os outros nem sobe (mesmo motivo do do_lead).
  def da_conversa(conversation)
    Lead.where(conversation_id: conversation.id).unscope(:order).find_each do |lead|
      next if lead.priority == conversation.priority

      begin
        lead.update!(priority: conversation.priority)
      rescue StandardError => e
        ChatwootExceptionTracker.new(e, account: conversation.account).capture_exception
      end
    end
  end

  # Peso de lead_priorities (lista antiga) → valor da escala. Usado só no alinhar!; sai no P08c, com a tabela.
  ENUM_POR_PESO = { 1 => 'low', 2 => 'medium', 3 => 'high', 4 => 'urgent' }.freeze

  # Alinha os dados de hoje (rake ramon:funil:prioridade_unica). Ensaio (aplicar: false) roda o mesmo código e desfaz.
  # 1. lead sem priority e com a linha antiga recebe o valor pelo peso (o gravado depois do deploy vence);
  # 2. por conversa: vale o lead com prioridade atualizado por último, senão a da conversa; conversa e leads acompanham.
  # ponytail: update_columns de propósito (alinhamento não é troca de usuário: sem histórico, mensagem nem websocket).
  # Limite: tela aberta só vê o valor alinhado depois de recarregar. Carrega os leads da conta em memória (centenas, ok).
  # 3. quadros salvos do funil: o filtro antigo leadPriorityId vira priority (converter_quadros).
  def alinhar!(account, aplicar: false)
    r = { pesos_invalidos: pesos_invalidos(account), leads: 0, conversas: 0, conflitos: 0, quadros: 0, filtros_descartados: 0,
          aplicado: false }
    return r if r[:pesos_invalidos].any?

    # requires_new: sem savepoint, o Rollback dentro de outra transação (a do RSpec) seria engolido sem desfazer nada.
    ActiveRecord::Base.transaction(requires_new: true) do
      leads = preencher_do_legado(account)
      alinhar_conversas(account, r, leads)
      r[:leads] = leads.size
      r[:quadros], r[:filtros_descartados] = converter_quadros(account)
      raise ActiveRecord::Rollback unless aplicar
    end
    r.merge(aplicado: aplicar)
  end

  # Nome das linhas com peso fora da escala ou repetido: com alguma, o alinhar! não grava nada.
  def pesos_invalidos(account)
    linhas = account.lead_priorities.pluck(:name, :weight)
    contagem = linhas.map(&:last).tally
    linhas.filter_map { |nome, peso| nome if !ENUM_POR_PESO.key?(peso) || contagem[peso] > 1 }
  end

  # Devolve o Set dos ids gravados (o passo das conversas soma os dele sem contar duas vezes).
  def preencher_do_legado(account)
    valor_por_id = account.lead_priorities.pluck(:id, :weight).to_h.transform_values { |peso| ENUM_POR_PESO[peso] }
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

  QUADROS = %w[ramon_lead_boards ramon_lead_views].freeze

  # Quadros salvos do funil (users.ui_settings, por usuário da conta): filters.leadPriorityId vira filters.priority pelo peso.
  # Id que não existe em conta nenhuma: só esse filtro sai, com log. Id da lista de outra conta fica como está (o rake
  # daquela conta converte). Devolve [convertidos, descartados].
  # ponytail: aba aberta durante o deploy pode regravar o quadro antigo (o front manda os ui_settings que tem em memória);
  # por isso é idempotente, e a Task 12 roda o ensaio de novo no dia seguinte.
  def converter_quadros(account)
    valor_por_id = account.lead_priorities.pluck(:id, :weight).to_h { |id, peso| [id.to_s, ENUM_POR_PESO[peso]] }
    contagem = [0, 0]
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

    destino = destino_do_filtro(filtros['leadPriorityId'], valor_por_id)
    return if destino == :manter

    valor = filtros.delete('leadPriorityId')
    if destino == :descartar
      contagem[1] += 1
      logar_descarte(user, quadro, indice, valor)
    elsif destino != :tirar
      filtros['priority'] = destino
      contagem[0] += 1
    end
  end

  # Sem o nome do quadro: é texto livre do usuário.
  def logar_descarte(user, quadro, indice, valor)
    quadro_id = quadro['id'] || "legado #{indice}"
    Rails.logger.warn("[prioridade_unica] usuario #{user.id} quadro #{quadro_id}: prioridade #{valor} não existe; filtro descartado")
  end

  # Valor da escala para o id antigo; ou :tirar (vazio), :manter (id da lista de outra conta) ou :descartar (não existe).
  def destino_do_filtro(valor, valor_por_id)
    return :tirar if valor.blank?
    return valor_por_id[valor.to_s] if valor_por_id.key?(valor.to_s)

    LeadPriority.unscoped.exists?(id: valor) ? :manter : :descartar
  end
  private_class_method :pesos_invalidos, :preencher_do_legado, :alinhar_conversas, :alinhar_conversa, :valor_que_vale, :gravar_leads,
                       :converter_quadros, :converter_quadro, :logar_descarte, :destino_do_filtro
end
