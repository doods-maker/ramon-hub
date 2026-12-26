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
  # As Tools que esperam o roteiro (Captain::Tools::BasePublicTool#recusa_do_roteiro).
  ESPERAM = [AGENDAR, CONTRATO, EQUIPE].freeze
  # Sem isto a IA oferecia horário que não existe na agenda.
  CONVIDE = 'Explique o direito e convide para a conversa com o advogado. Dia e hora, so os da ferramenta de horarios; ' \
            'sem ela, pergunte se pode ver um horario. Se a pessoa ja quer contratar ou assinar, quem responde e a skill ' \
            'de fechar contrato: passe a conversa para ela agora (de outra skill, volte ao assistente principal). Nunca ' \
            'diga que a equipe continua sem ter chamado a ferramenta de passar para humano.'.freeze
  REGISTRE = 'Se a última mensagem respondeu este passo, registre com a ferramenta antes de responder. Só diga que não há ' \
             'direito depois que a ferramenta encerrar o caso.'.freeze
  ENCERRA_NA_HORA = 'Se a pessoa JÁ DISSE com clareza, em qualquer mensagem, uma das coisas a seguir sobre este caso, registre esse ' \
                    'passo agora, fora da ordem, com o valor e o trecho dela, sem pedir o nome nem perguntar mais nada. ' \
                    'O advogado de quem ela fala é sempre de outro escritório, mesmo que reclame dele ou peça notícia: ' \
                    'não ofereça ver o andamento nem passe para a equipe.'.freeze
  # Depois de encerrado a IA oferecia ver a parte trabalhista, que o escritório não oferece a esse lead, e tratava como
  # encerrado o caso de quem corrigia o motivo ("o advogado desistiu").
  ENCERRADO = 'O caso esta encerrado: nao ofereca por conta propria outro servico nem outra area, como a trabalhista. Se a ' \
              'pessoa corrigir o que encerrou o caso, ou pedir alguem da equipe, chame agora a ferramenta de passar para ' \
              'humano.'.freeze
  # Quem pede para fechar vai direto para a skill de contrato: a de agendar respondia "a equipe continua" e ninguém era chamado.
  QUER_FECHAR = /\b(fechar|contratar|assin(o|ar|a|atura)|contrato)\b/
  # A passagem é recusada uma vez por turno, também quando a IA diz que a pessoa pediu: ela marcava o pedido sem ter havido.
  SO_SE_PEDIU = 'Se nesta mensagem a pessoa pediu alguem da equipe, ou se uma regra manda passar, chame de novo agora. ' \
                'Se nao, siga o atendimento.'.freeze

  # bloqueadas = Tools que o Perfil da IA deixou em "nunca": a skill delas não é chamada nem oferecida.
  def initialize(lead, bloqueadas: [])
    @lead = lead
    @bloqueadas = Array(bloqueadas)
    @atual = Ramon::Roteiro.atual(lead)
  end

  # O que muda no turno: { skill (nil = quem a IA escolher), situacao, passo que a pessoa está respondendo, junto = o passo
  # perguntado na mesma mensagem }. Os dois ficam fixos aqui, porque o estado anda a cada resposta registrada. nil = o turno
  # não é conduzido e nenhuma trava vale: sem roteiro, com a equipe, com contrato gerado ou cliente vendo o andamento.
  # ultimo = agent_name da última resposta da IA; sem ele a IA ainda não perguntou nada. fala = a mensagem de agora.
  def turno(assistant, ultimo, fala = nil)
    @quer_fechar = Ramon::Roteiro::Resposta.normal(fala).match?(QUER_FECHAR)
    skills = assistant.scenarios.enabled.to_a
    dona = skills.find { |s| s.id == ultimo.to_s[/\Ascenario_(\d+)_/, 1].to_i }
    return if situacao.nil? || usa?(dona, ANDAMENTO)

    tool = etapa(dona)
    { skill: skills.find { |s| usa?(s, tool) }, situacao: situacao, **perguntado(ultimo) }
  end

  # O passo da vez e o honorário entram no prompt: a IA não depende de lembrar de chamar a Tool.
  def situacao
    return if @atual.nil? || @lead.contrato_enviado? || desfecho == Ramon::Roteiro::HUMANO

    ['SITUAÇÃO DO CASO AGORA (já consultada para esta mensagem; é só para você, nunca cite para o cliente).', honorario,
     Ramon::Roteiro.descrever(@atual[:passo], @atual[:estado]).tr("\n", ' '), proxima_acao].compact.join(' ')
  end

  # Por que a Tool ainda não roda (texto para a IA); nil = pode. Quem já tem reunião ou contrato passou do roteiro.
  def recusa(tool)
    return if @atual.nil? || @lead.contrato_enviado? || reuniao
    return recusa_da_passagem if tool == EQUIPE
    return passo_aberto if @atual[:passo]

    desqualificado if desfecho == Ramon::Roteiro::DESQUALIFICADO
  end

  private

  def perguntado(ultimo)
    passo = @atual[:passo] if ultimo
    { passo: passo&.chave, junto: (Ramon::Roteiro.junto(passo, @atual[:estado])&.chave if passo) }
  end

  def desfecho = @atual[:estado]['desfecho']

  # A Tool da skill da vez. Desqualificado fica com a triagem, que explica o motivo.
  def etapa(dona)
    return TRIAGEM unless desfecho == Ramon::Roteiro::QUALIFICADO
    return CONTRATO if usa?(dona, CONTRATO) || (@quer_fechar && @bloqueadas.exclude?(CONTRATO))

    depois_do_roteiro unless @bloqueadas.include?(depois_do_roteiro)
  end

  # Reunião marcada e ainda por vir: ninguém é chamado, a IA escolhe.
  def depois_do_roteiro
    return AGENDAR if reuniao.nil?

    CONTRATO if reuniao.due_at.past?
  end

  def usa?(skill, tool) = Array(skill&.tools).include?(tool)

  def reuniao
    return @reuniao if defined?(@reuniao)

    @reuniao = @lead.lead_tasks.where(kind: 'meeting').order(:due_at).last
  end

  def honorario
    texto = @lead.thesis && Ramon::Honorario.descricao(@lead.thesis)
    "Tese: #{@lead.thesis.name}. Honorário: #{texto}." if texto.present?
  end

  def proxima_acao
    return "#{REGISTRE}#{na_hora}" if @atual[:passo]
    return ENCERRADO if desfecho == Ramon::Roteiro::DESQUALIFICADO

    "Próximo: #{CONVIDE}" if etapa(nil) == AGENDAR
  end

  # A IA só vê o passo da vez (o nome, no começo): sem isto, quem abre a conversa dizendo que já tem advogado respondia tudo.
  def na_hora
    abertos = Ramon::Roteiro.passos(@lead).reject { |p| @atual[:estado]['respostas'].key?(p.chave) }
    casos = abertos.flat_map do |p|
      saidas = Array(p.saidas).select { |s| Ramon::Roteiro::Encerramento.na_hora?(p, s) }
      saidas.map { |s| "#{p.titulo} (chave: #{p.chave}, valor: #{s['quando']})" }
    end
    " #{ENCERRA_NA_HORA} #{casos.join('; ')}." if casos.any?
  end

  def recusa_da_passagem
    return "#{passo_aberto} #{SO_SE_PEDIU}" if @atual[:passo]

    "Nao passei: o roteiro qualificou o caso. #{CONVIDE} #{SO_SE_PEDIU}" if desfecho == Ramon::Roteiro::QUALIFICADO && etapa(nil) == AGENDAR
  end

  def passo_aberto
    "Nao fiz: o roteiro ainda nao terminou. #{Ramon::Roteiro.descrever(@atual[:passo], @atual[:estado])}"
  end

  def desqualificado
    "Nao fiz: o roteiro desqualificou este caso (#{@atual[:estado]['motivo']}). Explique o motivo com carinho e nao " \
      'ofereca reuniao nem contrato.'
  end
end
