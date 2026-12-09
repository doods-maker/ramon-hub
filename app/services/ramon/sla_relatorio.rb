# Relatório de SLA (Resultados → SLA; GL-17, decisão 12 do Eduardo, 09/12/2026), no lugar do SLA nativo do plano pago.
# Por período (Ramon::Periodo, com o anterior cortado no mesmo ponto):
# Minutos sempre de expediente (Ramon::Expediente: seg–sex, 07h–21h).
# - 1º contato: % das conversas de caixa de lead respondidas dentro do SLA da caixa (regra de Ramon::Cadencia, a mesma
#   do "SLA do dia" do Centro de Comando);
# - próxima resposta: % das esperas do cliente pela equipe depois da 1ª resposta contra o SLA de próxima resposta da
#   caixa. Espera respondida = evento `reply_time` que o Chatwoot grava a cada resposta humana
#   (IA e bot não geram); espera em curso = conversa aberta com `waiting_since`;
# - estourados do período (os dois tipos, o que mais passou primeiro; até 100, com o total) e os minutos de cada caixa.
# ponytail: espera que começou com a IA atendendo e foi respondida por humano entra na conta; o evento não guarda o status.
class Ramon::SlaRelatorio
  LIMITE_LISTA = 100

  pattr_initialize [:account!, :periodo!]

  def perform
    atual = Ramon::Periodo.intervalo(periodo, agora)
    anterior = Ramon::Periodo.anterior(periodo, agora)
    esperas_atuais = esperas(atual)
    {
      periodo: periodo, **datas(atual), anterior: datas(anterior),
      primeiro: primeiro_contato(atual).merge(anterior: primeiro_contato(anterior)),
      proxima: taxa(esperas_atuais).merge(anterior: taxa(esperas(anterior))),
      caixas: minutos_das_caixas, padrao: padrao
    }.merge(estourados(primeiro_estourados(atual) + esperas_atuais))
  end

  private

  def agora
    @agora ||= Time.current
  end

  def datas(range) = { inicio: range.begin.iso8601, fim: range.end.iso8601 }

  def caixas
    account.inboxes.where(auto_create_lead: true)
  end

  def inbox(id)
    (@inboxes ||= caixas.index_by(&:id))[id]
  end

  def padrao = { primeiro: Ramon::Cadencia.sla_padrao, proxima: Ramon::Cadencia.proxima_padrao, teto: Ramon::Cadencia::SLA_TETO_MINUTOS }

  def minutos_das_caixas
    caixas.order(:name).map { |c| { id: c.id, nome: c.name, primeiro: c.first_response_sla_minutes, proxima: c.next_response_sla_minutes } }
  end

  def cobradas(range)
    Ramon::Cadencia.sla_cobradas(Ramon::Cadencia.sla_conversations(account, range))
  end

  # O estouro é a regra de Ramon::Cadencia (a mesma do Centro de Comando); aqui só se conta.
  def primeiro_contato(range)
    total = cobradas(range).count
    taxa_de(total - Ramon::Cadencia.sla_estourados(Ramon::Cadencia.sla_conversations(account, range), agora).size, total)
  end

  # Item: { tipo:, conversation_id:, inbox_id:, user_id: atendente da conversa, passou: minutos além do SLA, esperando: }
  def primeiro_estourados(range)
    Ramon::Cadencia.sla_estourados(Ramon::Cadencia.sla_conversations(account, range), agora).map do |c|
      minutos = Ramon::Expediente.minutos_no_expediente(c.created_at, c.first_reply_created_at || agora)
      { tipo: 'primeiro', conversation_id: c.id, inbox_id: c.inbox_id, user_id: c.assignee_id,
        passou: minutos - Ramon::Cadencia.sla_minutes(c.inbox), esperando: c.first_reply_created_at.nil? }
    end
  end

  def esperas(range)
    respondidas = ReportingEvent.where(account_id: account.id, name: 'reply_time', inbox_id: caixas.select(:id), event_start_time: range)
                                .pluck(:conversation_id, :inbox_id, :user_id, :event_start_time, :event_end_time)
    em_curso = account.conversations.open.where(inbox_id: caixas.select(:id), waiting_since: range).where.not(first_reply_created_at: nil)
                      .pluck(:id, :inbox_id, :assignee_id, :waiting_since)
    (respondidas + em_curso).map do |conversa, inbox_id, user_id, inicio, fim|
      minutos = Ramon::Expediente.minutos_no_expediente(inicio, fim || agora)
      { tipo: 'proxima', conversation_id: conversa, inbox_id: inbox_id, user_id: user_id,
        passou: minutos - Ramon::Cadencia.proxima_minutes(inbox(inbox_id)), esperando: fim.nil? }
    end
  end

  def taxa(itens)
    taxa_de(itens.count { |i| i[:passou] <= 0 }, itens.size)
  end

  # Sem nada no período o % fica vazio (nil), nunca 0%.
  def taxa_de(no_prazo, total)
    { no_prazo: no_prazo, total: total, pct: total.zero? ? nil : (no_prazo * 100.0 / total).round(1) }
  end

  # { estourados: os LIMITE_LISTA que mais passaram, total_estourados: todos } — a tela diz "Mostrando 100 de N".
  def estourados(itens)
    todos = itens.select { |i| i[:passou].positive? }
    lista = todos.max_by(LIMITE_LISTA) { |i| i[:passou] }
    conversas = account.conversations.where(id: lista.pluck(:conversation_id)).includes(:contact).index_by(&:id)
    leads = account.leads.where(conversation_id: conversas.keys).includes(:closer, :sdr).index_by(&:conversation_id)
    nomes = User.where(id: lista.pluck(:user_id)).pluck(:id, :name).to_h
    { estourados: lista.map { |i| linha(i, conversas, leads, nomes) }, total_estourados: todos.size }
  end

  # Quem atendia: o atendente da conversa na hora (o `user_id` do reply_time é o assignee quando a resposta saiu, e no
  # 1º contato é o atendente de agora) — não necessariamente quem respondeu. Sem atendente, o Closer/SDR do lead.
  def linha(item, conversas, leads, nomes)
    conversa = conversas[item[:conversation_id]]
    lead = leads[item[:conversation_id]]
    {
      tipo: item[:tipo], conversa: conversa&.display_id, lead: lead&.name || conversa&.contact&.name,
      caixa: inbox(item[:inbox_id])&.name, passou: item[:passou].round, esperando: item[:esperando],
      quem: nomes[item[:user_id]] || dono(lead)
    }
  end

  def dono(lead)
    lead && (lead.closer || lead.sdr)&.name
  end
end
