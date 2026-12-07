FactoryBot.define do
  factory :conteudo_evento do
    account
    data { Date.new(2027, 1, 24) }
    sequence(:titulo) { |n| "Data comemorativa #{n}" }
  end
end
