require 'rails_helper'

RSpec.describe Ramon::FacebookPublisher do
  let(:g) { 'https://graph.facebook.com/v26.0' }
  let(:peca) { build(:peca, tipo: 'estatico', imagens: ['https://m/1.jpg'], legenda: 'L') }
  let(:pub) { described_class.new(peca, token: 'tk', page_id: 'PG', espera: 0) }

  def resposta(corpo) = { body: corpo.to_json }

  it 'estático: POST photos com url + message e devolve post_id' do
    stub_request(:post, "#{g}/PG/photos").with(body: hash_including('url' => 'https://m/1.jpg', 'message' => 'L'))
                                         .to_return(resposta(id: 'f1', post_id: 'PG_9'))
    expect(pub.publicar).to eq 'PG_9'
  end

  it 'levanta Erro quando a Meta responde 2xx sem id' do
    stub_request(:post, "#{g}/PG/photos").to_return(resposta(success: true))
    expect { pub.publicar }.to raise_error(described_class::Erro, 'resposta sem id')
  end

  context 'with carrossel' do
    let(:peca) { build(:peca, tipo: 'carrossel', imagens: %w[https://m/1.jpg https://m/2.jpg], legenda: 'L') }

    it 'fotos published=false e feed com attached_media na ordem' do
      fotos = stub_request(:post, "#{g}/PG/photos").with(body: hash_including('published' => 'false'))
                                                   .to_return(resposta(id: 'f1'), resposta(id: 'f2'))
      feed = stub_request(:post, "#{g}/PG/feed")
             .with(body: hash_including('message' => 'L', # WebMock junta attached_media[i] num array, na ordem
                                        'attached_media' => ['{"media_fbid":"f1"}', '{"media_fbid":"f2"}']))
             .to_return(resposta(id: 'PG_7'))
      expect(pub.publicar).to eq 'PG_7'
      expect(fotos).to have_been_requested.twice
      expect(feed).to have_been_requested.once
    end
  end

  context 'with story' do
    let(:peca) { build(:peca, :story, imagens: ['https://m/s.jpg'], video_url: nil, legenda: 'L') }

    it 'foto published=false e photo_stories, sem feed' do
      stub_request(:post, "#{g}/PG/photos").with(body: hash_including('url' => 'https://m/s.jpg', 'published' => 'false'))
                                           .to_return(resposta(id: 'f1'))
      stub_request(:post, "#{g}/PG/photo_stories").with(body: hash_including('photo_id' => 'f1'))
                                                  .to_return(resposta(success: true, post_id: 'PG_S'))
      expect(pub.publicar).to eq 'PG_S'
      expect(a_request(:post, "#{g}/PG/feed")).not_to have_been_made
    end
  end

  context 'with reel' do
    let(:peca) { build(:peca, :reel, video_url: 'https://m/v.mp4', imagens: ['https://m/capa.jpg'], legenda: 'Legenda') }
    let(:rupload) { 'https://rupload.facebook.com/video-upload/v26.0/v1' }

    before do
      stub_request(:post, "#{g}/PG/video_reels").with(body: hash_including('upload_phase' => 'start'))
                                                .to_return(resposta(video_id: 'v1'))
      stub_request(:post, rupload).with(headers: { 'Authorization' => 'OAuth tk', 'file_url' => 'https://m/v.mp4' })
                                  .to_return(resposta(success: true))
    end

    it 'start, rupload com file_url, finish PUBLISHED e espera publishing_phase complete' do
      finish = stub_request(:post, "#{g}/PG/video_reels")
               .with(body: hash_including('upload_phase' => 'finish', 'video_state' => 'PUBLISHED', 'video_id' => 'v1',
                                          'description' => 'Legenda'))
               .to_return(resposta(success: true))
      stub_request(:get, "#{g}/v1").with(query: hash_including('fields' => 'status'))
                                   .to_return(resposta(status: { video_status: 'processing', publishing_phase: { status: 'in_progress' } }),
                                              resposta(status: { video_status: 'ready', publishing_phase: { status: 'complete' } }))
      expect(pub.publicar).to eq 'v1'
      expect(finish).to have_been_requested.once
    end

    it 'erro de processamento cai para vídeo comum uma vez' do
      stub_request(:post, "#{g}/PG/video_reels").with(body: hash_including('upload_phase' => 'finish'))
                                                .to_return(resposta(success: true))
      stub_request(:get, "#{g}/v1").with(query: hash_including('fields' => 'status'))
                                   .to_return(resposta(status: { video_status: 'error',
                                                                 processing_phase: { status: 'error', error: { message: 'Duração' } } }))
      videos = stub_request(:post, "#{g}/PG/videos").with(body: hash_including('file_url' => 'https://m/v.mp4', 'description' => 'Legenda'))
                                                    .to_return(resposta(id: 'v2'))
      expect(pub.publicar).to eq 'v2'
      expect(videos).to have_been_requested.once
    end

    it 'erro em publishing_phase já completa não cai para vídeo comum' do
      stub_request(:post, "#{g}/PG/video_reels").with(body: hash_including('upload_phase' => 'finish'))
                                                .to_return(resposta(success: true))
      stub_request(:get, "#{g}/v1").with(query: hash_including('fields' => 'status'))
                                   .to_return(resposta(status: { publishing_phase: { status: 'complete', error: { message: 'x' } } }))
      expect(pub.publicar).to eq 'v1'
      expect(a_request(:post, "#{g}/PG/videos")).not_to have_been_made
    end
  end

  it 'erro da Meta vira Erro com a mensagem' do
    stub_request(:post, "#{g}/PG/photos").to_return(status: 400, body: { error: { message: 'Sem permissão' } }.to_json)
    expect { pub.publicar }.to raise_error(described_class::Erro, /Sem permissão/)
  end

  it 'permalink relativo ganha o domínio' do
    stub_request(:get, "#{g}/v1").with(query: hash_including('fields' => 'permalink_url')).to_return(resposta(permalink_url: '/reel/1'))
    expect(pub.permalink('v1')).to eq 'https://www.facebook.com/reel/1'
  end

  it 'permalink com erro devolve nil' do
    stub_request(:get, "#{g}/v1").with(query: hash_including('fields' => 'permalink_url')).to_return(status: 500)
    expect(pub.permalink('v1')).to be_nil
  end

  describe '.conectado?' do
    def configurar(id, token)
      allow(GlobalConfigService).to receive(:load).with('RAMON_FB_PAGE_ID', nil).and_return(id)
      allow(GlobalConfigService).to receive(:load).with('RAMON_FB_PAGE_TOKEN', nil).and_return(token)
    end

    it 'só com page id e token' do
      configurar('PG', 'tk')
      expect(described_class).to be_conectado
      configurar('PG', nil)
      expect(described_class).not_to be_conectado
    end
  end
end
