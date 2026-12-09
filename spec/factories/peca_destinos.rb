FactoryBot.define do
  factory :peca_destino do
    peca
    rede { 'facebook' }
  end
end
