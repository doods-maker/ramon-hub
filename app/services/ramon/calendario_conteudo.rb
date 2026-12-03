# Calendário de conteúdo: horários planejados (ConteudoSlot) por formato. Subir o plano SUBSTITUI só os horários
# futuros (o passado nunca é apagado). Futuro editado à mão não some calado: sem `confirmar`, levanta PrecisaConfirmar.
module Ramon::CalendarioConteudo
  FUSO = 'America/Sao_Paulo'.freeze
  OCUPA_SLOT = %w[agendado publicando publicado].freeze

  class Erro < StandardError; end

  class PrecisaConfirmar < StandardError
    attr_reader :editados

    def initialize(editados)
      @editados = editados
      super("#{editados} horário(s) editado(s) à mão serão desfeitos")
    end
  end

  module_function

  # Devolve quantos horários futuros gravou.
  def importar(account, texto, confirmar: false)
    linhas = JSON.parse(texto.to_s)
    raise Erro, 'esperava uma lista de horários' unless linhas.is_a?(Array) && linhas.all?(Hash)

    registros = registros(account, linhas)
    substituir(account, registros, confirmar)
    registros.size
  rescue JSON::ParserError
    raise Erro, 'arquivo não é JSON'
  end

  # Slots do mês (fuso de São Paulo) + peças do quadro não reprovadas que caem nele.
  def mes(account, ano, mes)
    ini = ActiveSupport::TimeZone[FUSO].local(ano, mes, 1)
    janela = ini...(ini + 1.month)
    {
      slots: ConteudoSlot.where(account_id: account.id, inicio: janela).order(:inicio, :formato).to_a,
      pecas: Peca.do_quadro.where(account_id: account.id).where.not(status: 'reprovado')
                 .where('COALESCE(agendado_para, updated_at) >= ? AND COALESCE(agendado_para, updated_at) < ?', janela.begin, janela.end)
                 .order(Arel.sql('COALESCE(agendado_para, updated_at)')).to_a
    }
  end

  # Primeiro horário futuro do formato ainda sem peça agendada/publicada no mesmo instante.
  def proximo_livre(account, formato, agora = Time.current)
    slots = ConteudoSlot.where(account_id: account.id, formato: formato).where(inicio: agora..).order(:inicio).to_a
    ocupados = Peca.where(account_id: account.id, status: OCUPA_SLOT, agendado_para: slots.map(&:inicio)).pluck(:agendado_para)
    slots.find { |s| ocupados.exclude?(s.inicio) }
  end

  # Com slot_id: grava no horário. Novidade sem slot_id: vai para o próximo Reel ainda não gravado.
  def gravar_roteiro(account, roteiro:, slot_id: nil, tema: nil, novidade: false)
    slot = slot_id ? ConteudoSlot.find_by!(account_id: account.id, id: slot_id) : proximo_reel(account, novidade)
    attrs = { roteiro: roteiro, roteiro_aprovado: false }
    attrs[:tema] = tema if tema.present?
    attrs[:novidade] = true if novidade
    slot.update!(attrs)
    slot
  end

  def proximo_reel(account, novidade)
    raise Erro, 'Informe o horário do roteiro.' unless novidade

    slot = ConteudoSlot.where(account_id: account.id, formato: %w[reel trial_reel], gravado: false)
                       .where(inicio: Time.current..).order(:inicio).first
    raise Erro, 'Nenhum horário de Reel livre no Calendário.' unless slot

    slot
  end

  def substituir(account, registros, confirmar)
    futuros = ConteudoSlot.where(account_id: account.id).where(inicio: Time.current..)
    editados = futuros.where.not(editado_em: nil).count
    raise PrecisaConfirmar, editados if editados.positive? && !confirmar

    ConteudoSlot.transaction do
      futuros.delete_all
      ConteudoSlot.insert_all!(registros) if registros.any? # rubocop:disable Rails/SkipsModelValidations
    end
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
    Time.zone.parse(texto.to_s) || raise(Erro, "início inválido: #{texto}")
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
