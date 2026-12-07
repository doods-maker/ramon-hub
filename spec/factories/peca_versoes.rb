FactoryBot.define do
  factory :peca_versao do
    peca
    campo { 'legenda' }
    antes { 'antes' }
    depois { 'depois' }
    origem { 'hub' }
  end
end
