FactoryBot.define do
  factory :peca do
    account
    sequence(:slug) { |n| "0#{n}-peca-teste" }
    rodada { Date.new(2026, 10, 1) }
    tipo { 'carrossel' }
    gancho { 'Auxílio-acidente: quem tem direito' }
    conteudo { { 'fields' => { 'capa_titulo' => 'Título' }, 'legenda' => 'Legenda base', 'hashtags' => ['#inss', '#auxilioacidente'] } }

    trait :reel do
      tipo { 'reel' }
      status { 'montado' }
      video_url { 'https://m/reel.mp4' }
      imagens { ['https://m/capa.jpg'] }
    end

    trait :story do
      tipo { 'story' }
      status { 'montado' }
      imagens { ['https://m/story.jpg'] }
      account { mae&.account || association(:account) }
      gancho { mae&.gancho || 'Auxílio-acidente: quem tem direito' }
    end
  end
end
