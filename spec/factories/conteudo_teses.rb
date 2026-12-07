FactoryBot.define do
  factory :conteudo_tese do
    account
    sequence(:nome) { |n| "Tese #{n}" }
    foco { 'Foco da tese' }
    peso { 10 }
    ativa { true }
    sequence(:position)
  end
end
