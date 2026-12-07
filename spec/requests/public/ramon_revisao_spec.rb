require 'rails_helper'

RSpec.describe 'Revisão pública (link sem login)', type: :request do
  let(:account) { create(:account) }
  let(:peca) do
    create(:peca, account: account, gancho: 'Quem tem direito', imagens: ['https://m/capa.jpg'],
                  conteudo: { 'legenda' => 'Legenda de teste', 'hashtags' => [] })
  end
  let!(:token) { Ramon::RevisaoLink.gerar(peca).split('/').last }
  let(:dono) { create(:user, account: account, email: 'dono-secreto@ramon.test') }

  around { |example| with_modified_env(FRONTEND_URL: 'https://hub.test') { example.run } }

  before { create(:peca_nota, peca: peca, user: dono, autor_nome: 'Tamires', texto: 'Trocar a capa') }

  it 'abre sem login, com noindex, legenda e notas, sem e-mail de ninguém', :aggregate_failures do
    get "/r/#{token}"

    expect(response).to have_http_status(:ok)
    expect(response.body).to include('noindex', 'Quem tem direito', 'Legenda de teste', 'Tamires', 'Trocar a capa', 'https://m/capa.jpg')
    expect(response.body).not_to include('dono-secreto@ramon.test')
    expect(response.body).to include('Revisão de conteúdo · Ramon Antonio Advogados')
    expect(response.body).not_to include('Acompanhamento do seu caso', 'andamento do seu atendimento')
    expect(response.body).not_to match(/@ramon\.test/)
  end

  it 'mostra tema e roteiro do slot' do
    slot = create(:conteudo_slot, account: account, tema: 'Perícia', roteiro: 'Fala 1')
    get "/r/#{Ramon::RevisaoLink.gerar(slot).split('/').last}"

    expect(response.body).to include('Perícia', 'Fala 1')
  end

  it 'escapa o que a pessoa escreve', :aggregate_failures do
    post "/r/#{token}/comentar", params: { nome: '<b>x</b>', texto: '<script>alert(1)</script>' }
    get "/r/#{token}"

    expect(response.body).not_to include('<script>alert(1)</script>')
    expect(response.body).to include('&lt;script&gt;')
  end

  it 'não tem como aprovar, agendar nem publicar', :aggregate_failures do
    get "/r/#{token}"

    expect(response.body).not_to match(/aprovar|agendar|publicar/i)
    rotas = Rails.application.routes.routes.map { |r| r.path.spec.to_s }.grep(%r{\A/r/})
    expect(rotas).to eq ['/r/:token(.:format)', '/r/:token/comentar(.:format)']
  end

  it 'comentar grava nota origem link e volta com aviso', :aggregate_failures do
    post "/r/#{token}/comentar", params: { nome: 'Dra. Ana', texto: 'Ficou ótimo' }

    expect(response).to redirect_to("/r/#{token}")
    expect(peca.notas.last).to have_attributes(autor_nome: 'Dra. Ana', texto: 'Ficou ótimo', origem: 'link', user_id: nil)
    follow_redirect!
    expect(response.body).to include('Comentário enviado.')
  end

  it 'nome ou comentário vazio ou grande demais → 422 e nada gravado', :aggregate_failures do
    [{ nome: '', texto: 'oi' }, { nome: 'Ana', texto: '  ' }, { nome: 'a' * 81, texto: 'oi' }, { nome: 'Ana', texto: 'a' * 2001 }].each do |params|
      expect { post "/r/#{token}/comentar", params: params }.not_to(change { PecaNota.where(origem: 'link').count })
      expect(response).to have_http_status(:unprocessable_entity)
    end
  end

  it 'token inventado → 404 com a mensagem', :aggregate_failures do
    get '/r/inventado'

    expect(response).to have_http_status(:not_found)
    expect(response.body).to include('Este link não está mais disponível')
  end

  it 'token expirado → 404, no GET e no comentário', :aggregate_failures do
    peca.update_columns(revisao_expira_em: 1.minute.ago) # rubocop:disable Rails/SkipsModelValidations
    get "/r/#{token}"
    expect(response).to have_http_status(:not_found)
    post "/r/#{token}/comentar", params: { nome: 'Ana', texto: 'oi' }
    expect(response).to have_http_status(:not_found)
    expect(peca.notas.where(origem: 'link')).to be_empty
  end

  it 'comentário sem o token CSRF não grava' do
    ActionController::Base.allow_forgery_protection = true
    begin
      post "/r/#{token}/comentar", params: { nome: 'Ana', texto: 'oi' }
    rescue ActionController::InvalidAuthenticityToken
      nil
    ensure
      ActionController::Base.allow_forgery_protection = false
    end

    expect(peca.notas.where(origem: 'link')).to be_empty
  end

  # Throttle em request spec exigiria Redis ligado no teste; sem precedente no repo, conferimos a regra e o casamento do path.
  it 'limita comentários a 10 por minuto por IP', :aggregate_failures do
    throttle = Rack::Attack.throttles['public/revisao_comentar']
    env = ->(path, method) { Rack::Attack::Request.new(Rack::MockRequest.env_for(path, { :method => method, 'REMOTE_ADDR' => '9.9.9.9' })) }

    expect([throttle.limit, throttle.period]).to eq [10, 1.minute]
    expect(throttle.block.call(env.call('/r/abc/comentar', 'POST'))).to eq '9.9.9.9'
    expect(throttle.block.call(env.call('/r/abc/comentar/', 'POST'))).to eq '9.9.9.9'
    expect(throttle.block.call(env.call('/r/abc/comentar', 'GET'))).to be_nil
    expect(Rack::Attack.throttles['public/revisao'].limit).to eq 30
  end
end
