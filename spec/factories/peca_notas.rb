FactoryBot.define do
  factory :peca_nota do
    peca
    account { peca.account }
    autor_nome { 'Tamires' }
    origem { 'hub' }
    user { association(:user, account: account) if origem == 'hub' }
    texto { 'Trocar a capa' }
  end
end
