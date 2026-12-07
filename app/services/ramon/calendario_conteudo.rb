# Calendário de conteúdo: horários planejados (ConteudoSlot) por formato. Subir o plano mexe só nos horários futuros
# (o passado nunca é apagado) e casa por (inicio, formato): o casado mantém roteiro, aprovação, "gravado" e as peças
# ligadas. Trabalho que seria desfeito não some calado: sem `confirmar`, levanta PrecisaConfirmar.
module Ramon::CalendarioConteudo # rubocop:disable Metrics/ModuleLength -- plano + mês + horários da rodada; dividir se ganhar outra frente
  OCUPA_SLOT = %w[agendado publicando publicado].freeze
  # Peças que aparecem no Calendário: as que têm (ou tiveram) data de sair.
  PECAS_NO_CALENDARIO = %w[agendado publicando publicado falhou].freeze

  class Erro < StandardError; end

  class PrecisaConfirmar < StandardError
    attr_reader :editados

    def initialize(editados)
      @editados = editados
      super("#{editados} horário(s) com trabalho seriam desfeitos")
    end
  end

  module_function

  # Devolve quantos horários futuros gravou. Aceita a lista de horários ou { slots: [...], eventos: [...] }; só com a chave
  # `eventos` as datas comemorativas futuras são substituídas.
  def importar(account, texto, confirmar: false)
    linhas, eventos = separar(JSON.parse(texto.to_s))
    registros = registros(account, linhas)
    aplicar(account, registros, confirmar, eventos && registros_eventos(account, eventos))
    registros.size
  rescue JSON::ParserError
    raise Erro, 'arquivo não é JSON'
  end

  def separar(json)
    linhas, eventos = json.is_a?(Hash) ? [json['slots'], json['eventos']] : [json, nil]
    raise Erro, 'esperava uma lista de horários' unless linhas.is_a?(Array) && linhas.all?(Hash)
    raise Erro, 'esperava uma lista de eventos' unless eventos.nil? || (eventos.is_a?(Array) && eventos.all?(Hash))

    [linhas, eventos]
  end

  # Slots do mês (fuso de São Paulo) + peças do quadro agendadas/publicadas/com falha que caem nele.
  def mes(account, ano, mes)
    ini = ActiveSupport::TimeZone[Ramon::GradeConteudo::FUSO].local(ano, mes, 1)
    quando = Peca::QUANDO_SQL
    {
      slots: ConteudoSlot.where(account_id: account.id, inicio: ini...(ini + 1.month)).order(:inicio, :formato).to_a,
      pecas: Peca.do_quadro.where(account_id: account.id, status: PECAS_NO_CALENDARIO)
                 .where("#{quando} >= ? AND #{quando} < ?", ini, ini + 1.month).order(Arel.sql(quando)).to_a
    }
  end

  # Primeiro horário futuro do formato ainda sem peça agendada/publicada no mesmo instante.
  def proximo_livre(account, formato, agora = Time.current)
    slots = ConteudoSlot.where(account_id: account.id, formato: formato).where(inicio: agora..).order(:inicio).to_a
    ocupados = Peca.where(account_id: account.id, status: OCUPA_SLOT, agendado_para: slots.map(&:inicio)).pluck(:agendado_para)
    slots.find { |s| ocupados.exclude?(s.inicio) }
  end

  # Com slot_id: grava no horário. Novidade sem slot_id: vai para o próximo Reel livre (o controller exige um dos dois).
  def gravar_roteiro(account, roteiro:, slot_id: nil, tema: nil, novidade: false)
    raise ArgumentError, 'sem slot_id, só novidade' unless slot_id || novidade

    slot = slot_id ? ConteudoSlot.find_by!(account_id: account.id, id: slot_id) : proximo_reel(account)
    attrs = { roteiro: roteiro, roteiro_aprovado: false }
    attrs[:tema] = tema if tema.present?
    attrs[:novidade] = true if novidade
    slot.update!(attrs)
    slot
  end

  # Só Reel de verdade (trial é teste), futuro, não gravado e sem roteiro aprovado (não atropela o que já foi aceito).
  def proximo_reel(account)
    slot = ConteudoSlot.where(account_id: account.id, formato: 'reel', gravado: false, roteiro_aprovado: false)
                       .where(inicio: Time.current..).order(:inicio).first
    raise Erro, 'Nenhum horário de Reel livre no Calendário.' unless slot

    slot
  end

  PAUTA_LIVRE = 'Pauta livre'.freeze

  # Rodada semanal: reserva tema/tese em horários futuros ainda "Pauta livre" (ou sem tema), não editados à mão, sem roteiro aprovado
  # e não gravados. Não marca `editado_em` (subir o plano de novo pode trocar o tema reservado). Os demais só são contados.
  # reservas = [{ slot_id:, tema:, tese: }] (chaves símbolo ou texto). Tudo numa transação.
  def reservar_temas(account, reservas)
    itens = Array(reservas).map { |r| r.to_h.with_indifferent_access }
    temas = itens.map { |r| tema(r[:tema]) } # valida tudo antes de gravar
    livres = ConteudoSlot.where(account_id: account.id, id: itens.pluck(:slot_id), inicio: Time.current.., editado_em: nil,
                                roteiro_aprovado: false, gravado: false, tema: [nil, '', PAUTA_LIVRE]).index_by(&:id)
    reservados = 0
    ConteudoSlot.transaction do
      itens.zip(temas).each do |r, texto|
        slot = livres.delete(r[:slot_id].to_i) # repetido na lista também é ignorado
        next unless slot

        slot.update!(tema: texto, tese: r[:tese].presence)
        reservados += 1
      end
    end
    { reservados: reservados, ignorados: itens.size - reservados }
  end

  # Casa cada linha do arquivo com o futuro do mesmo (inicio, formato). Conflitos contados antes de gravar; na escrita,
  # apaga primeiro e insere por último, para o índice único nunca ver dois iguais.
  def aplicar(account, registros, confirmar, eventos = nil)
    sobra = ConteudoSlot.where(account_id: account.id, inicio: Time.current..).index_by { |s| [s.inicio.to_i, s.formato] }
    pares = registros.map { |r| [sobra.delete([r[:inicio].to_i, r[:formato]]), r] } # [slot casado ou nil, registro]
    plano = eventos && plano_eventos(account, eventos)
    conflitos = conflitos(sobra.values, pares, plano)
    raise PrecisaConfirmar, conflitos if conflitos.positive? && !confirmar

    ConteudoSlot.transaction do
      gravar(sobra.values, pares)
      gravar_eventos(plano) if plano
    end
  end

  # Eventos futuros (data em SP): casa por (data, titulo); os futuros fora do arquivo saem, passados ficam.
  def plano_eventos(account, registros)
    hoje = Time.current.in_time_zone(Ramon::GradeConteudo::FUSO).to_date
    sobra = account.conteudo_eventos.where(data: hoje..).index_by { |e| [e.data, e.titulo] }
    pares = registros.select { |r| r[:data] >= hoje }.map { |r| [sobra.delete([r[:data], r[:titulo]]), r] }
    { apagar: sobra.values, pares: pares }
  end

  def gravar_eventos(plano)
    ConteudoEvento.where(id: plano[:apagar].map(&:id)).delete_all
    plano[:pares].each do |evento, r|
      if evento.nil? then ConteudoEvento.create!(r)
      elsif evento.nota.blank? && r[:nota] then evento.update!(nota: r[:nota])
      end
    end
  end

  # Valida todos os eventos antes de gravar qualquer coisa.
  def registros_eventos(account, itens)
    registros = itens.map do |e|
      { account_id: account.id, data: data_evento(e['data']), titulo: titulo_evento(e['titulo']), nota: e['nota'].presence }
    end
    registros.uniq { |r| [r[:data], r[:titulo]] }
  end

  def data_evento(texto)
    Date.iso8601(texto.to_s)
  rescue ArgumentError
    raise Erro, "data inválida: #{texto}"
  end

  def titulo_evento(texto)
    titulo = texto.to_s.strip
    raise Erro, 'título do evento obrigatório' if titulo.empty?
    raise Erro, 'título do evento longo demais' if titulo.size > 120

    titulo
  end

  # Futuro que sai com trabalho + casado editado à mão cujo tema/tese o arquivo mudaria.
  # Evento futuro editado à mão que sairia também conta.
  def conflitos(apagar, pares, plano = nil)
    apagar.count(&:com_trabalho?) + pares.count { |slot, r| slot&.editado_em && muda_tema?(slot, r) } +
      (plano ? plano[:apagar].count(&:editado_em) : 0)
  end

  def gravar(apagar, pares)
    casados, novos = pares.partition(&:first)
    ConteudoSlot.transaction do
      ConteudoSlot.where(id: apagar.map(&:id)).delete_all
      casados.each { |slot, r| atualizar_casado(slot, r) }
      ConteudoSlot.insert_all!(novos.map(&:last)) if novos.any? # rubocop:disable Rails/SkipsModelValidations
    end
  end

  def muda_tema?(slot, registro) = slot.tema != registro[:tema] || slot.tese != registro[:tese]

  # Tema/tese vêm do arquivo (se mudou, a edição à mão foi desfeita); roteiro do arquivo só preenche o vazio.
  def atualizar_casado(slot, registro)
    slot.assign_attributes(tema: registro[:tema], tese: registro[:tese])
    slot.editado_em = nil if slot.changed?
    slot.roteiro = registro[:roteiro] if slot.roteiro.blank?
    slot.save!
  end

  # Valida o arquivo inteiro antes de mexer em qualquer coisa; só os futuros viram registro.
  def registros(account, linhas)
    agora = Time.current
    parsed = linhas.map { |l| [parse_inicio(l['inicio']), formato(l['formato']), tema(l['tema']), l] }
    raise Erro, 'horário repetido no arquivo' if parsed.map { |i, f, *| [i.to_i, f] }.uniq.size < parsed.size

    parsed.select { |inicio, *| inicio >= agora }.map do |inicio, formato, tema, l|
      { account_id: account.id, inicio: inicio, formato: formato, tema: tema, tese: l['tese'].presence, roteiro: l['roteiro'].presence,
        created_at: agora, updated_at: agora }
    end
  end

  def parse_inicio(texto)
    Time.find_zone(Ramon::GradeConteudo::FUSO).parse(texto.to_s) || raise(Erro, "início inválido: #{texto}")
  rescue ArgumentError
    raise Erro, "início inválido: #{texto}"
  end

  def formato(texto)
    ConteudoSlot::FORMATOS.include?(texto) ? texto : raise(Erro, "formato inválido: #{texto}")
  end

  def tema(texto)
    texto.to_s.strip.presence || raise(Erro, 'tema obrigatório')
  end
end
