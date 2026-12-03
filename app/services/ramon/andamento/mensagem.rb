# Texto pronto do andamento para o cliente da caixa do escritório, com as frases aprovadas pelo Eduardo em 02/12
# (comercial/docs/2026-12-01-textos-andamento-ia-revisao.json, trecho da skill). A IA só repete: no smoke de 02/12 ela
# juntava a fase ao "O que esperar" e às vezes esquecia o link do Painel quando montava o texto a partir dos fatos.
# Entrada: os fatos de Ramon::Andamento (processos) e o link do Painel (nil = sem acesso).
module Ramon::Andamento::Mensagem
  FASE = {
    'Documentos' => 'seu caso está na fase de documentos.',
    'Pedido no INSS' => 'seu pedido está no INSS.',
    'Justiça' => 'seu caso está na Justiça.',
    'Recurso' => 'seu caso está em fase de recurso.',
    'Pagamento' => 'seu caso está na fase de pagamento.',
    'Concluído' => 'o trabalho neste caso foi concluído.'
  }.freeze
  SEM_PAINEL = 'A equipe vai te avisar o que for preciso.'.freeze
  # Fase delicada: frase fixa; Ramon::MenuEscritorio.passagem_obrigatoria? a reconhece para garantir a Recepção.
  DECISAO_DELICADA = 'saiu uma decisão no seu processo, e a advogada vai te explicar.'.freeze
  SENHA_NOVA = 'Depois de entrar, você pode trocar a senha por outra fácil de lembrar (só números). ' \
               'Guarde esta senha e não passe para ninguém.'.freeze
  SENHA_ESQUECIDA = 'Se esqueceu a senha ou não recebeu, é só me dizer que a Recepção te manda uma nova.'.freeze

  SENHA_ESQUECIDA_ESCRITORIO = 'Se esqueceu a senha, me avise que eu te mando uma nova.'.freeze

  class << self
    # Todas as frases de fase delicada (a padrão + as próprias de etapa no V2): quem as vê na resposta da IA passa à Recepção.
    def frases_delicadas
      [DECISAO_DELICADA, *Ramon::PortalTexto::V2['etapas'].values.filter_map { |e| e['frase_delicada'] if e.is_a?(Hash) }].uniq
    end

    def texto(processos, painel_url, senha: nil, esqueceu: SENHA_ESQUECIDA)
      blocos = processos.map { |p| bloco(p, painel_url) }
      blocos << login(painel_url, senha, esqueceu: esqueceu) if painel_url
      blocos.join("\n\n")
    end

    # Rascunho do botão "Andamento" (escritório): na voz de quem atende, sem apresentação nem assinatura.
    def rascunho(resultado, senha: nil)
      "Oi, #{resultado.cliente[:primeiro_nome]}!\n\n" \
        "#{texto(resultado.processos, resultado.painel_url, senha: senha, esqueceu: SENHA_ESQUECIDA_ESCRITORIO)}"
    end

    # Passo a passo do convite (Ramon::PortalConvite, aprovado 05/10). Sem senha nova: "a sua senha" + como pedir outra.
    def login(painel_url, senha, esqueceu: SENHA_ESQUECIDA)
      passo = senha ? "3. Digite esta senha provisória: #{senha}" : '3. Digite a sua senha'
      fim = senha ? SENHA_NOVA : esqueceu
      "Você acompanha tudo pelo Painel do Cliente. Para entrar:\n1. Abra: #{painel_url}\n2. Digite o seu CPF\n#{passo}\n#{fim}"
    end

    def bloco(processo, painel_url)
      return [assunto(processo), processo[:frase_delicada] || DECISAO_DELICADA].compact.join(' ') if processo[:delicado]

      [primeira_linha(processo), *processo[:compromissos].map { |c| compromisso(c) }, esperar(processo[:o_que_esperar], painel_url)]
        .compact.join("\n")
    end

    private

    def primeira_linha(processo)
      fase = FASE.fetch(processo[:fase], "seu caso está na fase #{processo[:fase]}.")
      [assunto(processo), fase, ultimo_passo(processo)].compact.join(' ')
    end

    def assunto(processo) = ("#{processo[:assunto]}:" if processo[:assunto].present?)

    # O marco primeiro; o "desde" só se não houver marco; data que não veio não aparece.
    def ultimo_passo(processo)
      marco = processo[:ultimo_marco]
      if marco && marco[:titulo].present?
        titulo = marco[:titulo] == Ramon::Andamento::DECISAO ? 'uma decisão no processo' : minuscula(marco[:titulo])
        return "O último passo foi #{titulo}#{em(marco[:data])}."
      end
      "Está nessa fase desde #{data(processo[:fase_desde])}." if data(processo[:fase_desde])
    end

    def compromisso(item)
      quando = Time.zone.parse(item[:quando].to_s)
      return unless quando

      hora = quando.strftime('%H:%M') == '00:00' ? '' : " às #{quando.strftime('%-Hh%M').delete_suffix('00')}"
      onde = item[:formato] == 'por vídeo' ? 'A equipe confirma os detalhes com você.' : 'A equipe confirma o local com você.'
      "📅 Sua #{item[:tipo] == 'audiencia' ? 'audiência' : 'perícia'} está marcada para #{quando.strftime('%d/%m/%Y')}" \
        "#{hora}#{", #{item[:formato]}" if item[:formato]}. #{onde}"
    end

    # Sem acesso ao Painel, a frase que manda ver/enviar/assinar por lá vira o aviso da equipe.
    def esperar(texto, painel_url)
      return if texto.blank?

      texto = texto.split(/(?<=\.)\s+/).map { |f| f.include?('Painel do Cliente') ? SEM_PAINEL : f }.uniq.join(' ') unless painel_url
      "O que esperar: #{texto}"
    end

    # Minúscula, menos siglas (INSS, RPV).
    def minuscula(titulo) = titulo.to_s.split.map { |p| p.match?(/\A[[:upper:]\d]{2,}\z/) ? p : p.downcase }.join(' ')

    # ponytail: data/hora repetem as da ConsultaAndamentoTool (caminho das caixas comerciais); juntar se mudarem.
    def data(valor)
      ano, mes, dia = valor.to_s[0, 10].split('-')
      "#{dia}/#{mes}/#{ano}" if ano.to_s.size == 4 && mes && dia
    end

    def em(valor) = data(valor).then { |d| d ? ", em #{d}" : '' }
  end
end
