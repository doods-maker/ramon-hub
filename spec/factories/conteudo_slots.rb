FactoryBot.define do
  factory :conteudo_slot do
    account
    # Sempre no futuro (data fixa vira passado e quebra quem procura o próximo horário); quem precisa de data exata passa `inicio`.
    sequence(:inicio) { |n| (Time.current + n.days).change(hour: 12) }
    formato { 'carrossel' }
    tema { 'Auxílio-acidente' }
  end
end
