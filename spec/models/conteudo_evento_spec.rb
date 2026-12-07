require 'rails_helper'

RSpec.describe ConteudoEvento, type: :model do
  let(:account) { create(:account) }

  it 'exige data e título e não repete o mesmo título no mesmo dia da conta', :aggregate_failures do
    create(:conteudo_evento, account: account, data: Date.new(2027, 1, 24), titulo: 'Dia do Aposentado')
    expect(build(:conteudo_evento, account: account, data: Date.new(2027, 1, 24), titulo: 'Dia do Aposentado')).not_to be_valid
    expect(build(:conteudo_evento, data: Date.new(2027, 1, 24), titulo: 'Dia do Aposentado')).to be_valid # outra conta
    expect(build(:conteudo_evento, titulo: '')).not_to be_valid
  end
end
