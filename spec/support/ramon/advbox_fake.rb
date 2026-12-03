# Fake em memória do ADVBOX para os specs de Ramon::Andamento (injetado via `advbox:`).
# O filtro de telefone/CPF é TOLERANTE como o real: devolve também casamento parcial (mesmos 8 últimos dígitos do
# telefone; mesmos 9 primeiros do CPF) — quem descarta é o código. Lista vazia = 404, como no ADVBOX.
class Ramon::AdvboxFake
  attr_reader :chamadas

  def initialize(clientes: [], processos: {}, andamentos: {}, tarefas: {}, **opcoes)
    @clientes = clientes
    @processos = processos
    @andamentos = andamentos
    @tarefas = tarefas
    @fora = opcoes.fetch(:fora, false)
    @envelope = opcoes.fetch(:envelope, false)
    @chamadas = []
  end

  def customers(params)
    registrar(:customers)
    achados = @clientes.select { |c| casa?(c, params) }
    nao_achou! if achados.empty?
    { 'data' => achados }
  end

  def customer(id)
    registrar(:customer)
    achado = @clientes.find { |c| c['id'] == id } || nao_achou!
    @envelope ? { 'data' => achado } : achado
  end

  def lawsuits(params)
    registrar(:lawsuits)
    achados = @processos[params[:identification]]
    nao_achou! if achados.nil?
    { 'data' => achados }
  end

  def movements(id, limit: nil) # rubocop:disable Lint/UnusedMethodArgument
    registrar(:movements)
    { 'data' => @andamentos.fetch(id, []) }
  end

  def posts(params)
    registrar(:posts)
    { 'data' => @tarefas.fetch(params[:lawsuit_id], []) }
  end

  private

  def registrar(metodo)
    @chamadas << metodo
    raise Ramon::AdvboxClient::UnavailableError, 'fora do ar' if @fora
  end

  def nao_achou! = raise(Ramon::AdvboxClient::NotFoundError, 'AdvBox respondeu HTTP 404')

  def casa?(cliente, params)
    if params[:name]
      I18n.transliterate(cliente['name'].to_s).downcase.include?(I18n.transliterate(params[:name]).downcase)
    elsif params[:phone]
      [cliente['cellphone'], cliente['phone']].compact.any? { |t| t.delete('^0-9').end_with?(params[:phone].last(8)) }
    else
      cliente['identification'].to_s.delete('^0-9').first(9) == params[:identification].first(9)
    end
  end
end
