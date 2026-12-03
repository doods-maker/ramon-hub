require 'rails_helper'

RSpec.describe ConteudoTema, type: :model do
  it 'gera a chave normalizando espaços (mesma linha, mesma chave)' do
    a = create(:conteudo_tema, :entregue, texto: 'Quem  tem direito ', tese: ' auxilio-acidente')
    b = build(:conteudo_tema, :entregue, account: a.account, texto: 'Quem tem direito', tese: 'auxilio-acidente')
    expect(b.tap(&:valid?).chave).to eq a.chave
    expect(b).not_to be_valid
  end

  it 'entregue exige data; fila exige status válido; texto sempre' do
    expect(build(:conteudo_tema, :entregue, data: nil)).not_to be_valid
    expect(build(:conteudo_tema, status: 'qualquer')).not_to be_valid
    expect(build(:conteudo_tema, texto: ' ')).not_to be_valid
    expect(build(:conteudo_tema, origem: 'x')).not_to be_valid
  end

  it 'a mesma chave vale em contas diferentes' do
    create(:conteudo_tema, texto: 'Igual')
    expect(build(:conteudo_tema, texto: 'Igual')).to be_valid
  end
end
