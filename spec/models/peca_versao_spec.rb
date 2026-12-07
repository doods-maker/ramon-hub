require 'rails_helper'

RSpec.describe PecaVersao do
  after { Current.reset }

  it 'mudar o roteiro do slot grava versão', :aggregate_failures do
    slot = create(:conteudo_slot, formato: 'reel', roteiro: 'v1')
    Current.user = create(:user)
    slot.update!(roteiro: 'v2')
    expect(slot.versoes.last).to have_attributes(campo: 'roteiro', antes: 'v1', depois: 'v2', origem: 'hub')
  end

  it 'exige exatamente um alvo' do
    expect(described_class.new(campo: 'legenda')).not_to be_valid
  end
end
