require 'rails_helper'

RSpec.describe Ramon::Roteiro::Encerramento do
  def disse?(chave, saida_id, fala, trecho = fala, acao: 'desqualificar')
    described_class.disse?(RoteiroPasso.new(chave: chave), { 'id' => saida_id, 'acao' => acao }, trecho, ['Oi', fala])
  end

  {
    %w[tem_advogado sim] => {
      vale: ['Meu advogado já entrou com o pedido, e nada', 'minha adv disse que falta a pericia', 'um advogado já entrou com o pedido'],
      nao_vale: ['não tenho advogado', 'n tenho adv', 'preciso de um advogado', 'falei com um advogado', 'meu marido é advogado',
                 'um advogado amigo da minha irmã me falou que tenho direito']
    },
    %w[aposentado sim] => {
      vale: ['sou aposentada por idade', 'me aposentei em 2020'],
      nao_vale: ['não sou aposentado', 'dei entrada na aposentadoria', 'o INSS negou minha aposentadoria', 'meu marido é aposentado']
    },
    %w[ja_recebeu sim] => {
      vale: ['já recebi o salário-maternidade do meu bebê'],
      nao_vale: ['nunca recebi salário-maternidade', 'recebi uma carta do INSS negando', 'só recebi o seguro-desemprego',
                 'já recebi o salário-maternidade do meu primeiro filho']
    },
    %w[processo_anterior perdeu] => {
      vale: ['entrei na justiça contra eles e perdi', 'perdi a causa', 'coloquei no pau e perdi'],
      nao_vale: ['entrei na justiça, mas não perdi', 'perdi o dedo na prensa e fiz operação', 'perdi o emprego e entrei com processo',
                 'entrei com processo mas perdi a audiência']
    }
  }.each do |(chave, saida_id), frases|
    frases[:vale].each { |fala| it("#{chave}: encerra com \"#{fala}\"") { expect(disse?(chave, saida_id, fala)).to be(true) } }
    frases[:nao_vale].each { |fala| it("#{chave}: pergunta com \"#{fala}\"") { expect(disse?(chave, saida_id, fala)).to be(false) } }
  end

  it 'meia frase ou frase inventada não vale' do
    expect(disse?('tem_advogado', 'sim', 'não tenho advogado', 'tenho advogado')).to be(false)
    expect(disse?('tem_advogado', 'sim', 'caí da moto', 'meu advogado entrou')).to be(false)
    expect(disse?('tem_advogado', 'sim', 'meu advogado entrou', nil)).to be(false)
  end

  it 'no auxílio-acidente, em que ser aposentado só segue para a próxima pergunta, não encerra' do
    expect(disse?('aposentado', 'sim', 'sou aposentada', acao: 'seguir')).to be(false)
  end
end
