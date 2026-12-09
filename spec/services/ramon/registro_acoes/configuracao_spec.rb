require 'rails_helper'

# A lista de modelos, colunas e chaves do tipo "configuracao" mora só no Ruby; a tela só traduz. Se alguém
# acrescentar um modelo, uma chave ou um tipo aqui sem o texto da tela (en e pt_BR), este spec quebra.
RSpec.describe Ramon::RegistroAcoes::Configuracao do
  def described_class = Ramon::RegistroAcoes::Configuracao

  def registro(locale)
    JSON.parse(Rails.root.join("app/javascript/dashboard/i18n/locale/#{locale}/ramon.json").read).dig('RAMON', 'REGISTRO')
  end

  it 'toda coluna, chave, objeto e tipo tem texto na tela, em en e pt_BR', :aggregate_failures do
    %w[en pt_BR].each do |locale|
      textos = registro(locale)
      expect(textos['CAMPO'].keys).to include(*(described_class::COLUNAS + described_class::CHAVES).map(&:upcase))
      expect(textos['FRASE'].keys).to include(*described_class::OBJETOS.values.product(%w[CRIOU EDITOU EXCLUIU]).map { |o, a| "CONFIG_#{o}_#{a}" })
      expect(textos['TIPO'].keys).to include(*Ramon::RegistroAcoes::TIPOS.keys)
    end
  end
end
