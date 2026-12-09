# GL-17: leva o fluxo "SLA da 1ª resposta" já publicado da conta para o calendário único (Ramon::Expediente, seg–sex
# 07h–21h), igual ao código. O JSON migrado já nasce assim; este módulo é o que o rake
# ramon:fluxos:migracao:sla_no_expediente[conta(,forcar)] chama no deploy.
# - esperas desde a conversa → 'calendario' => 'expediente'; a de 60 min vira prazo 'escalada_caixa'
#   (max(60, SLA da caixa + 15), Ramon::Cadencia.escalada_minutes), e o sino dela diz {escalada_minutos};
# - "Se em horário" → 'calendario' => 'expediente' (sai a janela própria).
# Idempotente: já no expediente → não cria versão. Rascunho com edições não publicadas → para, salvo forcar; com forcar,
# o rascunho fica guardado numa versão não publicada antes da nova versão publicada (recuperável pelo número).
module Ramon::Fluxos::SlaNoExpediente
  CHAVE = 'sla_primeira_resposta'.freeze
  EXPEDIENTE = { 'calendario' => 'expediente' }.freeze
  ESCALADA = EXPEDIENTE.merge('prazo' => 'escalada_caixa', 'rotulo' => 'Escalada: 60 min ou o SLA da caixa + 15 (expediente)').freeze

  module_function

  # => { status: :ja_no_expediente | :rascunho_editado | :republicado, fluxo:, guardado: FluxoVersao ou nil }
  def republicar!(account, forcar: false)
    fluxo = Ramon::Fluxos::Migracao.fluxo(account, CHAVE) || raise(ArgumentError, "Fluxo do SLA ainda não criado na conta #{account.id}")
    publicado = fluxo.versao_publicada&.grafo || fluxo.rascunho
    novo = desenho(publicado)
    return { status: :ja_no_expediente, fluxo: fluxo } if novo == publicado

    editado = fluxo.rascunho != publicado
    return { status: :rascunho_editado, fluxo: fluxo } if editado && !forcar

    { status: :republicado, guardado: publicar(fluxo, novo, guardar: editado), fluxo: fluxo.reload }
  end

  # Guarda o rascunho editado (versão não publicada, recuperável pelo número) e publica o desenho novo.
  def publicar(fluxo, novo, guardar:)
    Fluxo.transaction do
      versao = (fluxo.versoes.create!(numero: fluxo.versoes.maximum(:numero).to_i + 1, grafo: fluxo.rascunho) if guardar)
      fluxo.update!(rascunho: novo)
      fluxo.publicar!(nil)
      versao
    end
  end

  # O que o rake imprime.
  def mensagem(resultado)
    fluxo = resultado[:fluxo]
    case resultado[:status]
    when :ja_no_expediente then "Fluxo ##{fluxo.id} já está no expediente (versão #{fluxo.versao_publicada.numero}); nada a fazer."
    when :rascunho_editado
      "Fluxo ##{fluxo.id} tem rascunho com edições não publicadas; nada mudou. Publique ou descarte no editor, " \
      'ou rode de novo com forcar=1 (o rascunho fica guardado numa versão).'
    else
      guardado = resultado[:guardado] ? " Rascunho guardado na versão #{resultado[:guardado].numero} (não publicada)." : ''
      "Fluxo ##{fluxo.id} republicado na versão #{fluxo.versao_publicada.numero} (seg–sex, 07h–21h).#{guardado}"
    end
  end

  def desenho(grafo)
    grafo.merge('nos' => grafo['nos'].map { |passo| passo(passo) })
  end

  def passo(passo)
    config = passo['config'] || {}
    novo = case passo['tipo']
           when 'esperar' then esperar(config)
           when 'se' then config.merge('condicoes' => Array(config['condicoes']).map { |c| condicao(c) })
           when 'avisar_sino' then config['texto'] ? config.merge('texto' => config['texto'].sub('há 60 min', 'há {escalada_minutos} min')) : config
           else config
           end
    passo.merge('config' => novo)
  end

  def esperar(config)
    return config unless config['desde'] == 'conversa'
    return config.merge(EXPEDIENTE) if config['prazo'].present?

    config.except('quantidade', 'unidade').merge(ESCALADA)
  end

  def condicao(condicao)
    return condicao unless condicao['operador'] == 'em_horario_comercial'

    condicao.except('dias', 'inicio', 'fim').merge(EXPEDIENTE)
  end
end
