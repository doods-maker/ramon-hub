require 'rails_helper'

# Sem assinatura, a reconciliação do Chatwoot desliga tudo o que está nesta lista: a nossa IA não pode voltar para ela no merge.
RSpec.describe 'premium_features.yml' do # rubocop:disable RSpec/DescribeClass
  it 'não inclui a IA do escritório' do
    lista = YAML.safe_load(Rails.root.join('enterprise/config/premium_features.yml').read)

    expect(lista).not_to include('captain_integration', 'captain_integration_v2', 'captain_tasks', 'channel_voice')
  end
end
