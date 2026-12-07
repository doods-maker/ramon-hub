FactoryBot.define do
  factory :peca_nota do
    peca
    account { peca.account }
    autor_nome { 'Tamires' }
    origem { 'hub' }
    texto { 'Trocar a capa' }
  end
end
