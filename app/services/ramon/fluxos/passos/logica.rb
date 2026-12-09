# Passos sem efeito fora do fluxo: decidir (se/escolha), esperar, parar.
module Ramon::Fluxos::Passos::Logica
  UNIDADES = { 'minutos' => :minutes, 'horas' => :hours, 'dias' => :days }.freeze

  module_function

  def se(config, ctx)
    ok = Ramon::Fluxos::Condicao.avaliar(config, ctx.dados)
    { saida: ok ? 'sim' : 'nao', resumo: ok ? 'sim' : 'não' }
  end

  def escolha(config, ctx)
    chave = Ramon::Fluxos::Condicao.escolher(config, ctx.dados)
    rotulo = Array(config['casos']).find { |c| c['chave'] == chave }&.dig('rotulo') || 'outro'
    { saida: chave, resumo: "#{config['campo']} → #{rotulo}" }
  end

  def esperar(config, ctx)
    return esperar_reuniao(config, ctx) if config['antes_de'] == 'reuniao'
    return esperar_conversa(config, ctx) if config['desde'] == 'conversa'

    ate = config['ate'] == 'horario_comercial' ? Ramon::Fluxos::Horario.proximo(Time.current, config) : Time.current + duracao(config)
    { saida: 's', resumo: "espera até #{hora(ate)}", esperar_ate: ate }
  end

  # B4.1: conta para TRÁS a partir da reunião (lembretes). Momento já passado → não espera e marca
  # {horario_passou} = sim; o `se` seguinte pula o aviso — como o código, que só agenda os lembretes ainda futuros.
  def esperar_reuniao(config, ctx)
    inicio = ctx.reuniao_em || raise(Ramon::Fluxos::PassoImpossivel, 'sem reunião marcada para contar o tempo')
    ate_ou_passou(inicio - duracao(config))
  end

  # B4.2: conta a partir da CRIAÇÃO da conversa (SLA da 1ª resposta). prazo 'sla_caixa' = o SLA da caixa da conversa
  # (Ramon::Cadencia.sla_minutes, a mesma regra do código). Já passou → segue e marca {horario_passou} = sim
  # (a escalada de 60 min do código só é agendada se ainda for futura). 'calendario' => 'expediente' (GL-17): os minutos
  # só correm no Ramon::Expediente (seg–sex, 07h–21h), como no código — sábado → segunda 07h. prazo 'escalada_caixa'
  # (GL-17) = a escalada do código: max(60, SLA da caixa + 15) (Ramon::Cadencia.escalada_minutes).
  def esperar_conversa(config, ctx)
    conversa = ctx.conversa
    raise(Ramon::Fluxos::PassoImpossivel, 'sem conversa (ou caixa) para contar o tempo') unless conversa&.inbox

    tempo = prazo_da_conversa(config, conversa.inbox)
    return ate_ou_passou(conversa.created_at + tempo) unless config['calendario'] == 'expediente'

    ate_ou_passou(Ramon::Expediente.prazo_no_expediente(conversa.created_at, tempo.in_minutes))
  end

  def prazo_da_conversa(config, inbox)
    case config['prazo']
    when 'sla_caixa' then Ramon::Cadencia.sla_minutes(inbox).minutes
    when 'escalada_caixa' then Ramon::Cadencia.escalada_minutes(Ramon::Cadencia.sla_minutes(inbox)).minutes
    else duracao(config)
    end
  end

  def ate_ou_passou(ate)
    return { saida: 's', resumo: "#{hora(ate)} já passou: segue sem esperar", vars: { 'horario_passou' => 'sim' } } if ate.past?

    { saida: 's', resumo: "espera até #{hora(ate)}", esperar_ate: ate, vars: { 'horario_passou' => 'nao' } }
  end

  def duracao(config)
    unidade = UNIDADES[config['unidade']] || raise(Ramon::Fluxos::PassoImpossivel, "unidade de espera inválida: #{config['unidade']}")
    config['quantidade'].to_i.public_send(unidade)
  end

  def hora(momento) = momento.in_time_zone(Fluxo::ZONA).strftime('%d/%m %H:%M')

  def parar(_config, _ctx) = { saida: nil, resumo: 'parou', parar: true }
end
