require 'rails_helper'

RSpec.describe Ramon::InstagramPublisher do
  let(:g) { 'https://graph.instagram.com/v26.0' }
  let(:peca) do
    build(:peca, tipo: 'carrossel', imagens: %w[https://m/1.jpg https://m/2.jpg],
                 legenda: "Texto\n\nCom Brenda Antunes, nossa advogada")
  end
  let(:pub) { described_class.new(peca, token: 'tk', espera: 0) }

  it 'publica carrossel: filhos, contêiner com colaborador, espera FINISHED e media_publish' do
    filhos = stub_request(:post, "#{g}/me/media").with(body: hash_including('is_carousel_item' => 'true'))
                                                 .to_return({ body: { id: 'c1' }.to_json }, { body: { id: 'c2' }.to_json })
    pai = stub_request(:post, "#{g}/me/media")
          .with(body: hash_including('media_type' => 'CAROUSEL', 'children' => 'c1,c2', 'collaborators' => '["brendantunes"]'))
          .to_return(body: { id: 'p1' }.to_json)
    stub_request(:get, "#{g}/p1").with(query: hash_including('fields' => 'status_code'))
                                 .to_return({ body: { status_code: 'IN_PROGRESS' }.to_json }, { body: { status_code: 'FINISHED' }.to_json })
    publish = stub_request(:post, "#{g}/me/media_publish").with(body: hash_including('creation_id' => 'p1'))
                                                          .to_return(body: { id: 'm9' }.to_json)
    expect(pub.publicar).to eq 'm9'
    expect([filhos, pai, publish]).to all(have_been_requested.at_least_once)
    expect(a_request(:post, "#{g}/me/media").with(body: hash_including('media_type' => 'STORIES'))).not_to have_been_made
  end

  it 'estático usa image_url no contêiner único' do
    peca.assign_attributes(tipo: 'estatico', imagens: ['https://m/1.jpg'], legenda: 'L')
    stub_request(:post, "#{g}/me/media").with(body: hash_including('image_url' => 'https://m/1.jpg', 'caption' => 'L'))
                                        .to_return(body: { id: 'p1' }.to_json)
    stub_request(:get, "#{g}/p1").with(query: hash_including('fields' => 'status_code')).to_return(body: { status_code: 'FINISHED' }.to_json)
    stub_request(:post, "#{g}/me/media_publish").to_return(body: { id: 'm1' }.to_json)
    expect(pub.publicar).to eq 'm1'
  end

  # Contêiner único que fica FINISHED e publica.
  def stub_fluxo_unico(corpo_esperado)
    stub_request(:post, "#{g}/me/media").with(body: hash_including(corpo_esperado)).to_return(body: { id: 'p1' }.to_json)
    stub_request(:get, "#{g}/p1").with(query: hash_including('fields' => 'status_code')).to_return(body: { status_code: 'FINISHED' }.to_json)
    stub_request(:post, "#{g}/me/media_publish").to_return(body: { id: 'm1' }.to_json)
  end

  context 'with reel' do
    let(:peca) do
      build(:peca, :reel, video_url: 'https://m/v.mp4', imagens: ['https://m/capa.jpg'], legenda: 'Com Brenda Antunes')
    end

    it 'publica reel com capa, feed e colaborador' do
      stub_fluxo_unico('media_type' => 'REELS', 'video_url' => 'https://m/v.mp4', 'cover_url' => 'https://m/capa.jpg',
                       'share_to_feed' => 'true', 'collaborators' => '["brendantunes"]')
      expect(pub.publicar).to eq 'm1'
      expect(a_request(:post, "#{g}/me/media").with(body: hash_including('trial_params'))).not_to have_been_made
    end

    it 'trial reel manda trial_params SS_PERFORMANCE' do
      peca.trial = true
      stub_fluxo_unico('media_type' => 'REELS', 'trial_params' => '{"graduation_strategy":"SS_PERFORMANCE"}')
      expect(pub.publicar).to eq 'm1'
    end
  end

  context 'with story' do
    let(:peca) { build(:peca, :story, imagens: ['https://m/s.jpg'], video_url: nil, legenda: 'Com Brenda Antunes') }

    it 'story de imagem vai sem legenda e sem colaborador' do
      stub_fluxo_unico('media_type' => 'STORIES', 'image_url' => 'https://m/s.jpg')
      expect(pub.publicar).to eq 'm1'
      expect(a_request(:post, "#{g}/me/media").with(body: hash_including('caption'))).not_to have_been_made
      expect(a_request(:post, "#{g}/me/media").with(body: hash_including('collaborators'))).not_to have_been_made
    end

    it 'story de vídeo usa video_url' do
      peca.video_url = 'https://m/s.mp4'
      stub_fluxo_unico('media_type' => 'STORIES', 'video_url' => 'https://m/s.mp4')
      expect(pub.publicar).to eq 'm1'
      expect(a_request(:post, "#{g}/me/media").with(body: hash_including('image_url'))).not_to have_been_made
    end
  end

  it 'erro da Meta vira Erro com a mensagem' do
    stub_request(:post, "#{g}/me/media").to_return(status: 400, body: { error: { message: 'Invalid image' } }.to_json)
    expect { pub.publicar }.to raise_error(described_class::Erro, /Invalid image/)
  end

  it 'corpo não-JSON (502 HTML) vira Erro com o código HTTP, sem texto de parser' do
    stub_request(:post, "#{g}/me/media").to_return(status: 502, body: '<html>Bad Gateway</html>')
    expect { pub.publicar }.to raise_error(described_class::Erro, /HTTP 502/)
  end

  it 'falha no media_publish avisa que pode ter ido ao ar' do
    stub_request(:post, "#{g}/me/media").to_return({ body: { id: 'c1' }.to_json }, { body: { id: 'c2' }.to_json }, { body: { id: 'p1' }.to_json })
    stub_request(:get, "#{g}/p1").with(query: hash_including('fields' => 'status_code')).to_return(body: { status_code: 'FINISHED' }.to_json)
    stub_request(:post, "#{g}/me/media_publish").to_return(status: 500, body: 'oops')
    expect { pub.publicar }.to raise_error(described_class::Erro, /conferir no Instagram/)
  end

  it 'sem token não chama a Meta' do
    expect { described_class.new(peca, token: nil).publicar }.to raise_error(described_class::Erro, /token/i)
  end

  it 'media_id_do_link casa o permalink ignorando query e barra final; nil se não achar' do
    stub_request(:get, "#{g}/me/media").with(query: hash_including('fields' => 'id,permalink', 'limit' => '50')).to_return(
      body: { data: [{ id: 'a1', permalink: 'https://www.instagram.com/p/x1/' },
                     { id: 'a2', permalink: 'https://www.instagram.com/reel/y2/' }] }.to_json
    )
    expect(pub.media_id_do_link('https://www.instagram.com/reel/y2?igsh=zz')).to eq 'a2'
    expect(pub.media_id_do_link('https://www.instagram.com/p/x1')).to eq 'a1'
    expect(pub.media_id_do_link('https://www.instagram.com/p/nada/')).to be_nil
    expect(pub.media_id_do_link(nil)).to be_nil
  end

  it 'permalink nunca levanta' do
    stub_request(:get, "#{g}/m9").with(query: hash_including('fields' => 'permalink')).to_return(status: 500)
    expect(pub.permalink('m9')).to be_nil
  end
end
