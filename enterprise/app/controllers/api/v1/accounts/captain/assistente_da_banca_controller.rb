# O que os assistentes têm além do Chatwoot: Testar com tese e perfil, cartões, busca de FAQ e texto final.
# Rotas em config/routes/ramon_captain.rb, com os mesmos endereços de captain/assistants.
class Api::V1::Accounts::Captain::AssistenteDaBancaController < Api::V1::Accounts::Captain::AssistantsController
  wrap_parameters :assistant # o Rails tira o envelope do nome da classe, e a tela manda os campos soltos

  before_action :set_assistant, only: [:playground, :buscar_faq, :texto_final]

  # Responde na hora (o do Chatwoot responde depois, pelo tempo real): a tela Testar nossa espera a resposta aqui.
  def playground
    # I-PG2: as ferramentas que rodaram nesta resposta vão junto, para o Testar mostrar debaixo dela.
    # Roteiro F2: com tese escolhida no Testar, o roteiro roda em teste e o estado novo volta junto
    # (as tools alteram o mesmo `teste` que está no state).
    ferramentas = []
    teste = Ramon::Roteiro::Teste.de_params(Current.account, params[:roteiro]&.to_unsafe_h)
    coletor = ->(nome, retorno, *) { ferramentas << ferramenta_usada(nome, retorno) }
    runner = playground_runner(coletor, teste)
    resposta = runner.generate_response(message_history: historico_do_testar).merge('ferramentas' => ferramentas)
    return render(json: resposta) unless teste

    # Perfil da IA: a decisão do perfil do teste (início do turno) debaixo da resposta
    render json: resposta.merge(Ramon::Roteiro::Teste.decisao(runner.perfil, resposta),
                                'roteiro' => Ramon::Roteiro::Teste.resposta(Current.account, teste))
  end

  # Tela Assistentes (I-AS1/I-AS2/I-AS3) — um cartão por assistente.
  # ponytail: ~5 consultas por assistente; são 2. Se passar de 10, agrupar.
  def stats
    render json: { payload: account_assistants.order(:id).map { |assistant| cartao(assistant) } }
  end

  # "Testar pergunta" (I-FQ2) — as FAQs que a ferramenta faq_lookup deste
  # assistente acharia para a pergunta, na mesma ordem (mesma busca, até 5); thesis_id = como para um lead dessa tese.
  # Pergunta em branco não busca (no modo vetorial chamaria embedding à toa).
  def buscar_faq
    pergunta = params[:q].to_s.strip
    faqs = pergunta.present? ? Ramon::FaqTeses.para_tese(@assistant.responses.approved, params[:thesis_id]).search(pergunta).to_a : []
    render json: { payload: faqs.map { |faq| faq.slice(:id, :question, :answer, :thesis_ids, :geral) } }
  end

  # I-CF6: o texto final que o assistente recebe — o dele (diretrizes, proteções e a lista de skills,
  # montados pelo liquid) e o de cada skill ligada. Só leitura.
  def texto_final
    skills = @assistant.scenarios.enabled.order(:id).map { |skill| { title: skill.title, texto: skill.agent_instructions } }
    render json: { assistente: @assistant.agent_instructions, skills: skills }
  end

  private

  def historico_do_testar
    atual = { role: 'user', content: playground_params[:message_content] }
    atual[:content].blank? || message_history.last == atual ? message_history : message_history + [atual]
  end

  def playground_runner(coletor, teste)
    run_options = Captain::Assistant::AgentRunnerService::RunOptions.new(source: 'playground', callbacks: { on_tool_complete: coletor })
    opcoes = { assistant: @assistant, run_options: run_options }
    return Captain::Assistant::AgentRunnerService.new(**opcoes) if teste.nil?

    Captain::Assistant::PlaygroundRunnerService.new(roteiro_teste: teste, **opcoes)
  end

  # RubyLLM::Tool#name = "captain-tools-<id>"; erro = o aviso que o BasePublicTool devolve quando a ferramenta falha.
  def ferramenta_usada(nome, retorno)
    id = nome.to_s.split('-').last
    info = Captain::Assistant.built_in_agent_tools.find { |tool| tool[:id] == id } || {}
    { id: id, title: info[:title] || id, nivel: info[:nivel], resultado: retorno.to_s.truncate(500),
      status: retorno.to_s == Captain::Tools::BasePublicTool::ERRO_NA_TOOL ? 'erro' : 'ok' }
  end

  def cartao(assistant)
    caixas = assistant.inboxes.order(:id).map do |caixa|
      { id: caixa.id, name: caixa.name, channel_type: caixa.channel_type }
    end
    {
      id: assistant.id, name: assistant.name, description: assistant.description,
      # ponytail: público pela caixa — com caixa fala com o lead; sem caixa, só pela tela Testar (equipe).
      publico: caixas.any? ? 'lead' : 'equipe',
      skills_ativas: assistant.scenarios.enabled.count,
      faqs_aprovadas: assistant.responses.approved.count, faqs_pendentes: assistant.faq_suggestions.open.count,
      caixas: caixas
    }
  end
end
