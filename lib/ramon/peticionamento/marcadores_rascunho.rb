# Sobras de rascunho (campos não preenchidos, notas internas) que não podem chegar ao tribunal.
module Ramon::Peticionamento::MarcadoresRascunho
  LISTA = [
    '[CAMPO', '[CONFERIR]', '[NB]', '[DIB]', '[CPF]', '[VALOR]', '[DATA]', '[OAB]', '[NOME DA PARTE]',
    '[ADVOGADO(A) ASSOCIADO(A)]', '[RG]', '[ENDEREÇO]', '[DATA DE NASCIMENTO]', '[EMPREGADOR]', '[CIDADE]', '[DCB]', '[CID]',
    '[DER]', '[NOME DE TERCEIRO]', '[VARA', '[RITO ORDINÁRIO', '[RITO JEF', '[NATUREZA]', '[DATA DO ACIDENTE]',
    '[DATA DE INÍCIO]', '[ESCOLHER', '[TRANSCREVER', 'CONTROLE INTERNO', 'RASCUNHO', 'Notas ao advogado', 'Conferência humana',
    'O que esta minuta NÃO faz'
  ].freeze

  # Marcadores presentes no texto (sensível a maiúsculas; espaços/quebras valem como um espaço).
  def self.no_texto(texto)
    limpo = texto.to_s.gsub(/[[:space:]]+/, ' ')
    LISTA.select { |m| limpo.include?(m) }
  end

  # Um PDF montado para isso prende o pdf-reader para sempre (GHSA-c435-jmvx-qpw9, sem correção até 25/12/2026).
  LIMITE_LEITURA = 10 # segundos

  # Texto de todas as páginas; '' se o PDF for criptografado, corrompido, escaneado (sem texto) ou passar do limite.
  def self.texto_do_pdf(bytes)
    require 'pdf/reader'
    Timeout.timeout(LIMITE_LEITURA) { PDF::Reader.new(StringIO.new(bytes.to_s)).pages.map(&:text).join("\n") }
  rescue StandardError
    ''
  end
end
