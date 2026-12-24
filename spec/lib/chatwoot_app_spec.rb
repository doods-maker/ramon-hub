require 'rails_helper'

RSpec.describe ChatwootApp do
  # ramon: o código da banca mora em custom/ e tem de valer com e sem a pasta enterprise (o CI roda sem ela)
  describe '.extensions' do
    it 'traz a custom por último, para valer por cima do enterprise' do
      allow(described_class).to receive_messages(enterprise?: true, custom?: true)
      expect(described_class.extensions).to eq(%w[enterprise custom])
    end

    it 'não inclui o enterprise quando a pasta dele não existe' do
      allow(described_class).to receive_messages(enterprise?: nil, custom?: true)
      expect(described_class.extensions).to eq(%w[custom])
    end
  end
end
