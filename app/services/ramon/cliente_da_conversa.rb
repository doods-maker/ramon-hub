# Painel de cliente ADVBOX da caixa do escritório: a ficha (Ramon::Andamento.ficha) com cache e expediente.
# Expediente = seg–sex 7h–19h59 em SP, de propósito e não o Ramon::HorarioComercial.aberto? (8h30–12h, 13h30–18h): esse fecha
# no almoço e às 18h, e o painel precisa mostrar "Dados do ADVBOX de 18:02". Fora dele nunca chama o ADVBOX (cota de 500/dia/rota):
# devolve o guardado. No expediente, ficha com até FRESCO não chama de novo. Feriado conta como dia útil.
# ponytail: sem pausa depois de falha (o AdvboxCache de ca84cb7 pausava 10 min); somar se o ADVBOX lento travar o painel
module Ramon::ClienteDaConversa
  module_function

  EXPEDIENTE = (7...20)
  FRESCO = 15.minutes
  GUARDA = 4.days

  def consultar(conversation, customer_id: nil, agora: Time.current, advbox: Ramon::AdvboxClient)
    telefone = conversation.contact&.phone_number
    variantes = Ramon::Telefone.variantes(telefone)
    return vazio('escolher') if customer_id.nil? && variantes.empty?

    chave = chave(conversation.account_id, customer_id, variantes)
    guardado = Rails.cache.read(chave)
    return fora_do_expediente(guardado) unless expediente?(agora)
    return guardado.merge(em_cache: false) if fresco?(guardado, agora)

    buscar(conversation, chave, customer_id, agora, advbox)
  end

  def expediente?(momento)
    local = momento.in_time_zone(Ramon::HorarioComercial::TIME_ZONE)
    (1..5).cover?(local.wday) && EXPEDIENTE.cover?(local.hour)
  end

  def fora_do_expediente(guardado) = guardado ? guardado.merge(em_cache: true) : vazio('fora_do_expediente')

  def fresco?(guardado, agora) = guardado && Time.iso8601(guardado[:atualizado_em]) > agora - FRESCO

  def buscar(conversation, chave, customer_id, agora, advbox)
    ficha = Ramon::Andamento.ficha(conversation.account, telefone: conversation.contact&.phone_number, customer_id: customer_id,
                                                         advbox: advbox)
    return ficha.merge(atualizado_em: nil, em_cache: false) if ficha[:situacao] == 'advbox_fora'

    guardar = ficha.merge(atualizado_em: agora.utc.iso8601)
    Rails.cache.write(chave, guardar, expires_in: GUARDA)
    guardar.merge(em_cache: false)
  end

  def chave(account_id, customer_id, variantes)
    "ramon/cliente_advbox/#{account_id}/#{customer_id ? "c#{customer_id}" : "t#{variantes.min}"}"
  end

  def vazio(situacao) = { situacao: situacao, cliente: nil, processos: [], atualizado_em: nil, em_cache: false }
end
