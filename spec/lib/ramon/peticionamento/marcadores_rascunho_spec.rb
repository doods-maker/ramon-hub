require 'rails_helper'
require 'prawn'

RSpec.describe Ramon::Peticionamento::MarcadoresRascunho do
  let(:lista) do
    ['[CAMPO', '[CONFERIR]', '[NB]', '[DIB]', '[CPF]', '[VALOR]', '[DATA]', '[OAB]', '[NOME DA PARTE]', '[ADVOGADO(A) ASSOCIADO(A)]',
     '[RG]', '[ENDEREÇO]', '[DATA DE NASCIMENTO]', '[EMPREGADOR]', '[CIDADE]', '[DCB]', '[CID]', '[DER]', '[NOME DE TERCEIRO]',
     '[VARA', '[RITO ORDINÁRIO', '[RITO JEF', '[NATUREZA]', '[DATA DO ACIDENTE]', '[DATA DE INÍCIO]', '[ESCOLHER', '[TRANSCREVER',
     'CONTROLE INTERNO', 'RASCUNHO', 'Notas ao advogado', 'Conferência humana', 'O que esta minuta NÃO faz']
  end

  it 'tem exatamente a lista da spec' do
    expect(described_class::LISTA).to match_array(lista)
  end

  it 'acha marcador mesmo com espaços quebrados, e não recusa [...] nem [sic]' do
    expect(described_class.no_texto("valor [CAMPO: a apurar]\nCONTROLE   INTERNO")).to contain_exactly('[CAMPO', 'CONTROLE INTERNO')
    expect(described_class.no_texto('parte [EMPREGADOR] e [SIC]')).to eq(['[EMPREGADOR]'])
    expect(described_class.no_texto('conforme [...] e [sic], órgão de controle interno')).to eq([])
  end

  it 'lê o texto de um PDF real e devolve vazio em lixo' do
    pdf = Prawn::Document.new.tap { |d| d.text 'Conferência humana' }.render
    expect(described_class.no_texto(described_class.texto_do_pdf(pdf))).to eq(['Conferência humana'])
    expect(described_class.texto_do_pdf('lixo')).to eq('')
  end

  # GHSA-c435-jmvx-qpw9: cada formulário desenha o próximo duas vezes (2^40 passos).
  def pdf_malicioso(niveis: 40)
    formularios = (1..niveis).map do |n|
      conteudo = n == niveis ? '' : '/F Do /F Do'
      recursos = n == niveis ? '' : "/Resources << /XObject << /F #{n + 5} 0 R >> >>"
      "<< /Type /XObject /Subtype /Form /BBox [0 0 1 1] #{recursos} /Length #{conteudo.size} >>\nstream\n#{conteudo}\nendstream"
    end
    objetos = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
               '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 9 9] /Contents 4 0 R /Resources << /XObject << /F 5 0 R >> >> >>',
               "<< /Length 5 >>\nstream\n/F Do\nendstream", *formularios]
    montar_pdf(objetos)
  end

  def montar_pdf(objetos)
    pdf = +"%PDF-1.4\n"
    posicoes = objetos.each_with_index.map do |objeto, i|
      pdf.size.tap { pdf << "#{i + 1} 0 obj\n#{objeto}\nendobj\n" }
    end
    inicio = pdf.size
    pdf << "xref\n0 #{objetos.size + 1}\n0000000000 65535 f \n" << posicoes.map { |pos| format("%010d 00000 n \n", pos) }.join
    pdf << "trailer\n<< /Size #{objetos.size + 1} /Root 1 0 R >>\nstartxref\n#{inicio}\n%%EOF"
  end

  it 'PDF malicioso para no limite em vez de prender o servidor', :aggregate_failures do
    stub_const("#{described_class}::LIMITE_LEITURA", 1)
    inicio = Process.clock_gettime(Process::CLOCK_MONOTONIC)

    expect(described_class.texto_do_pdf(pdf_malicioso)).to eq('')
    expect(Process.clock_gettime(Process::CLOCK_MONOTONIC) - inicio).to be_between(0.9, 10)
  end
end
