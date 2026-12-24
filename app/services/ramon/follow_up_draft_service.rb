# Vigia de retomada (mapa comercial 23/07): pros leads parados do funil, gera
# rascunho de mensagem de retomada (LLM) + tarefa na Esteira, com contador em
# custom_attributes.follow_up. Nada é enviado ao cliente — nota nasce RASCUNHO
# e quem revisa e manda é o Eduardo.
class Ramon::FollowUpDraftService
  MAX_MESSAGES = 200

  # "Comece pelo que o lead contou…": APROVADO pelo Eduardo 24/12 (sede: treinamento-vinicius/03-roteiros-da-ia.md, texto 6).
  SYSTEM_PROMPT = <<~PROMPT.freeze
    Você redige uma mensagem de retomada de WhatsApp para o atendente de um escritório de advocacia
    previdenciária enviar a um lead que parou de responder. Tom de "médico de confiança": caloroso,
    acolhedor, simples, sem juridiquês, sem pressão.
    Regras obrigatórias:
    - Curto, estilo WhatsApp: 2 a 4 frases.
    - NUNCA prometa resultado do caso nem prazo do INSS (regra da OAB).
    - Comece pelo que o lead contou: o que o problema atrapalha, com as palavras dele. Troque o motivo a cada
      tentativa (regra dos gatilhos). Se ele não contou o que o problema atrapalha, não suponha: retome pelo ponto
      onde a conversa parou.
    - Não invente fatos que não estejam na conversa.
    - Se precisar chamar o cliente pelo nome, escreva exatamente [nome].
    Responda APENAS com o texto da mensagem, sem aspas, sem comentários e sem assinatura.
  PROMPT

  # ponytail: teto lido por método (não pela constante) para o stub de spec valer mesmo com recarga de código no CI.
  def self.teto(account = nil) = Ramon::IaLimites.de(account)[:retomadas_dia]

  def initialize(account:)
    @account = account
  end

  def perform
    teto = self.class.teto(@account)
    eligible = Ramon::LeadRadar.stalled_leads(@account).select { |lead| eligible?(lead) }
    if eligible.size > teto
      Rails.logger.info("FollowUpDraftService: conta #{@account.id} estourou o teto diário (#{eligible.size} elegíveis, teto #{teto})")
    end
    batch = eligible.first(teto)
    batch.each { |lead| draft_for(lead) }
    summary_push(batch)
    batch.size
  end

  # Retomada sob demanda pra UM lead (botão "Preparar retomada" do painel,
  # Onda D). Mesmos guards do lote (eligible?), sem o teto diário.
  def perform_for(lead)
    return false unless eligible?(lead)

    draft_for(lead)
    true
  end

  # Por que o lead NÃO pode receber retomada agora (nil = pode). A regra mora em Ramon::Fluxos::Retomada (B4.3: a mesma
  # do fluxo da cadência); o controller checa antes de enfileirar.
  def ineligibility(lead) = Ramon::Fluxos::Retomada.motivo(lead)

  private

  def eligible?(lead) = ineligibility(lead).nil?

  def draft_for(lead)
    attempt = Ramon::Fluxos::Retomada.tentativa(lead)
    body = "RASCUNHO (revisar antes de enviar) — retomada nº #{attempt}:\n#{message_for(lead, attempt)}"
    # atômico: falha parcial deixaria nota órfã sem task/contador → retomada duplicada amanhã
    lead.transaction do
      lead.lead_notes.create!(account: @account, body: body.truncate(1000))
      lead.lead_tasks.create!(account: @account, kind: 'follow_up', title: "Retomada nº #{attempt}", due_at: Time.current.end_of_day)
      Ramon::Fluxos::Retomada.registrar!(lead)
    end
    Ramon::EventoInline.registrar(lead.conversation,
                                  "⟳ Cadência do hub preparou o rascunho de retomada nº #{attempt} — revise e envie pelo painel.",
                                  tipo: 'cadencia_follow_up')
  end

  def message_for(lead, attempt)
    result = Ramon::LlmClient.complete(**Ramon::LlmEscolha.para(@account, 'copiloto'),
                                       system: SYSTEM_PROMPT, user: user_prompt(lead, attempt),
                                       funcao: 'follow_up', account_id: @account.id, lead_id: lead.id)
    restore_name(lead, result.content)
  rescue StandardError => e
    # falha de LLM não derruba o lote — cai no texto estático
    Rails.logger.warn("FollowUpDraftService: LLM falhou p/ lead #{lead.id} (#{e.class}: #{e.message}) — usando fallback")
    fallback_message(lead)
  end

  def fallback_message(lead)
    "Oi #{first_name(lead)}, tudo bem? Passando pra saber se você ainda tem interesse em olhar o seu caso com a gente. " \
      'Qualquer coisa, estou por aqui!'
  end

  # Pseudonimizado (LGPD, mesmo padrão do Copilot): o texto só sai daqui mascarado.
  def user_prompt(lead, attempt)
    header = ["Tentativa de retomada nº #{attempt} — ângulo: #{angle_for(attempt)}.",
              "Tese: #{lead.thesis&.name || 'não informada'}.",
              "Lead parado há #{Ramon::Fluxos::Retomada.dias_parado(lead)} dias sem avanço."].join("\n")
    text = [header, transcript(lead.conversation)].compact_blank.join("\n\n")
    Ramon::Pseudonymizer.mask(text, names: [lead.name, lead.contact&.name])
  end

  # O ângulo muda com a tentativa: repetir "oi, sumido" queima o lead.
  def angle_for(attempt)
    case attempt
    when 1 then 'lembrete leve e gentil de que estamos à disposição pra seguir com o caso'
    when 2 then 'agregue valor: traga UMA informação nova e útil sobre a tese/benefício em questão'
    else 'faça uma pergunta direta sobre o interesse em seguir e deixe a porta aberta pra quando a pessoa quiser'
    end
  end

  # ponytail: espelha ConversationCopilotService#transcript; extrair helper comum se surgir um 4º consumidor.
  def transcript(conversation)
    return nil if conversation.blank?

    messages = conversation.messages.where(message_type: [:incoming, :outgoing], private: false)
                           .order(:created_at).last(MAX_MESSAGES)
    lines = messages.filter_map do |m|
      text = m.content_for_llm
      next if text.blank? || text == '[Attachment]'

      "#{m.incoming? ? 'Cliente' : 'Atendimento'}: #{text}"
    end
    lines.presence && "Conversa (WhatsApp/chat):\n#{lines.join("\n")}"
  end

  def restore_name(lead, content)
    first = first_name(lead)
    first == 'cliente' ? content : content.gsub('[nome]', first)
  end

  def first_name(lead)
    lead.name.to_s.split.first.presence || 'cliente'
  end

  # 1 push resumo por conta (não 1 por lead); o NtfyPushJob exige um lead — vai o último do lote.
  def summary_push(batch)
    return if batch.empty? || ENV.fetch('NTFY_TOPIC', nil).blank?

    Ramon::NtfyPushJob.perform_later(batch.last.id, title: 'Retomadas prontas pra revisar',
                                                    body: "#{batch.size} rascunho(s) de retomada esperando revisão no hub")
  end
end
