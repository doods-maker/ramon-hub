FactoryBot.define do
  factory :conteudo_slot do
    account
    sequence(:inicio) { |n| Time.zone.parse('2026-12-10 12:00') + n.hours }
    formato { 'carrossel' }
    tema { 'Auxílio-acidente' }
  end
end
