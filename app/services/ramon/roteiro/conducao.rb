# O sistema conduz o atendimento pelo estado do roteiro, em vez de esperar que a IA lembre (medido em 25/12/2026 com
# clientes fictícios: a IA se perdia na passagem entre skills e marcava reunião com quem o roteiro desqualificou).
# Três respostas sobre o mesmo lead: qual skill responde o turno, o que a IA precisa ver agora e o que ela ainda não pode fazer.
# A skill é reconhecida pela Tool que só ela usa: renomear ou recriar a skill não quebra nada.
class Ramon::Roteiro::Conducao
  TRIAGEM = 'roteiro_registrar'.freeze
  AGENDAR = 'agendar_reuniao'.freeze
  CONTRATO = 'preparar_contrato_zapsign'.freeze
  EQUIPE = 'handoff'.freeze
  ANDAMENTO = 'consulta_andamento'.freeze
  PEDIU_PESSOA = 'customer_request'.freeze

  def initialize(lead)
    @lead = lead
    @atual = Ramon::Roteiro.atual(lead)
  end

  # A chave do passo que a pessoa está respondendo neste turno (Registro#insistir).
  def passo = @atual&.dig(:passo)&.chave

  # A skill que responde o turno; nil = quem a IA escolher, como sempre. ultimo = agent_name da última resposta da IA.
  def skill(assistant, ultimo = nil)
    return if @atual.nil? || contrato?

    skills = assistant.scenarios.enabled.to_a
    dona = skills.find { |s| s.id == ultimo.to_s[/\Ascenario_(\d+)_/, 1].to_i }
    return if usa?(dona, ANDAMENTO) # já é cliente e pergunta do processo

    tool = etapa(dona)
    skills.find { |s| usa?(s, tool) }
  end

  # O passo da vez e o honorário entram no prompt: a IA não depende de lembrar de chamar a Tool.
  def situacao
    return if @atual.nil? || contrato?

    ['SITUAÇÃO DO CASO AGORA (já consultada para esta mensagem; é só para você, nunca cite para o cliente).', honorario,
     Ramon::Roteiro.descrever(@atual[:passo], @atual[:estado]).tr("\n", ' '), proxima_acao].compact.join(' ')
  end

  # Por que a Tool ainda não roda (texto para a IA); nil = pode. Quem já tem reunião ou contrato passou do roteiro.
  def recusa(tool, motivo: nil)
    return if @atual.nil? || contrato? || reuniao
    return recusa_da_passagem(motivo) if tool == EQUIPE
    return passo_aberto if @atual[:passo]

    desqualificado if @atual[:estado]['desfecho'] == Ramon::Roteiro::DESQUALIFICADO
  end

  SO_SE_PEDIU = 'So chame de novo se a pessoa pediu alguem da equipe ou se uma regra mandar passar.'.freeze

  private

  def etapa(dona)
    return TRIAGEM if @atual[:passo]
    return unless @atual[:estado]['desfecho'] == Ramon::Roteiro::QUALIFICADO
    return CONTRATO if usa?(dona, CONTRATO)
    return AGENDAR if reuniao.nil?

    CONTRATO if reuniao.due_at.past?
  end

  def usa?(skill, tool) = Array(skill&.tools).include?(tool)

  def contrato? = @lead.custom_attributes&.dig('zapsign', 'sign_url').present?

  def reuniao
    return @reuniao if defined?(@reuniao)

    @reuniao = @lead.lead_tasks.where(kind: 'meeting').order(:due_at).last
  end

  def honorario
    texto = @lead.thesis && Ramon::Honorario.descricao(@lead.thesis)
    "Tese: #{@lead.thesis.name}. Honorário: #{texto}." if texto.present?
  end

  def proxima_acao
    return 'Se a última mensagem respondeu este passo, registre com a ferramenta antes de responder.' if @atual[:passo]

    'Próximo: explique o direito e ofereça dois horários com o advogado.' if etapa(nil) == AGENDAR
  end

  def recusa_da_passagem(motivo)
    "#{passo_aberto} #{SO_SE_PEDIU}" if @atual[:passo] && motivo.to_s != PEDIU_PESSOA
  end

  def passo_aberto
    "Nao fiz: o roteiro ainda nao terminou. #{Ramon::Roteiro.descrever(@atual[:passo], @atual[:estado])}"
  end

  def desqualificado
    "Nao fiz: o roteiro desqualificou este caso (#{@atual[:estado]['motivo']}). Explique o motivo com carinho e nao " \
      'ofereca reuniao nem contrato.'
  end
end
