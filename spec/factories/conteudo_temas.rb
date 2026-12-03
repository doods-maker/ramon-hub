FactoryBot.define do
  factory :conteudo_tema do
    account
    tipo { 'fila' }
    sequence(:texto) { |n| "Tema sugerido #{n}" }
    status { 'aguardando-fato' }
    origem { 'hub' }

    trait :entregue do
      tipo { 'entregue' }
      status { nil }
      data { Date.new(2026, 12, 1) }
      formato { 'carrossel' }
    end
  end
end
