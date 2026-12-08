require 'rails_helper'

RSpec.describe ConteudoTese, type: :model do
  it 'exige nome' do
    expect(build(:conteudo_tese, nome: '  ')).not_to be_valid
  end

  it 'nome é único por conta, ignorando espaços sobrando', :aggregate_failures do
    a = create(:conteudo_tese, nome: 'Auxílio  acidente ')
    b = build(:conteudo_tese, account: a.account, nome: ' Auxílio acidente')
    expect(a.nome).to eq 'Auxílio acidente'
    expect(b).not_to be_valid
    expect(b.errors.full_messages.to_sentence).to include('já existe uma tese com esse nome')
    expect(build(:conteudo_tese, nome: 'Auxílio acidente')).to be_valid
  end

  it 'peso é inteiro de 0 a 100', :aggregate_failures do
    expect(build(:conteudo_tese, peso: 0)).to be_valid
    expect(build(:conteudo_tese, peso: 100)).to be_valid
    expect(build(:conteudo_tese, peso: 101)).not_to be_valid
    expect(build(:conteudo_tese, peso: -1)).not_to be_valid
    expect(build(:conteudo_tese, peso: 10.5)).not_to be_valid
  end

  it 'ativas exclui a desligada e ordena por position, id' do
    conta = create(:account)
    segunda = create(:conteudo_tese, account: conta, position: 2)
    primeira = create(:conteudo_tese, account: conta, position: 1)
    create(:conteudo_tese, account: conta, ativa: false, position: 0)
    expect(conta.conteudo_teses.ativas).to eq [primeira, segunda]
  end
end
