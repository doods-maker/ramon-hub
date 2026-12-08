require 'rails_helper'

RSpec.describe Ramon::InstagramFeed do
  let(:media) { %r{graph\.instagram\.com/v26\.0/me/media} }

  it 'sem token: não conectado e sem chamar a Meta' do
    expect(described_class.recentes(token: nil)).to eq(conectado: false, posts: [])
    expect(a_request(:get, media)).not_to have_been_made
  end

  it 'lista os últimos posts com capa, data e números', :aggregate_failures do
    stub_request(:get, media).with(query: hash_including('limit' => '30')).to_return(
      body: { data: [
        { id: 'm1', media_type: 'VIDEO', media_url: 'v.mp4', thumbnail_url: 't1.jpg', permalink: 'https://www.instagram.com/reel/a/',
          timestamp: '2026-12-02T15:00:00+0000', like_count: 12, comments_count: 3 },
        { id: 'm2', media_type: 'CAROUSEL_ALBUM', media_url: 'c2.jpg', permalink: 'https://www.instagram.com/p/b/',
          timestamp: '2026-11-27T15:00:00+0000', like_count: 5, comments_count: 0 }
      ] }.to_json
    )
    stub_request(:get, %r{/m1/insights}).to_return(
      body: { data: [{ name: 'reach', values: [{ value: 972 }] }, { name: 'saved', total_value: { value: 14 } }] }.to_json
    )
    stub_request(:get, %r{/m2/insights}).to_return(status: 400, body: { error: { message: 'sem insights' } }.to_json)

    r = described_class.recentes(token: 'tk')

    expect(r[:conectado]).to be true
    expect(r[:posts].first).to include(id: 'm1', capa: 't1.jpg', permalink: 'https://www.instagram.com/reel/a/',
                                       quando: '2026-12-02T15:00:00Z', curtidas: 12, comentarios: 3,
                                       alcance: 972, salvamentos: 14)
    expect(r[:posts].second).to include(id: 'm2', capa: 'c2.jpg', curtidas: 5, alcance: nil, salvamentos: nil)
  end

  it 'erro de rede fora da Meta também vira motivo' do
    stub_request(:get, media).to_raise(Errno::ECONNRESET)

    expect(described_class.recentes(token: 'tk')).to include(conectado: true, posts: [], erro: a_string_including('reset'))
  end

  it 'erro da Meta na lista: conectado com o motivo e sem posts' do
    stub_request(:get, media).to_return(status: 400, body: { error: { message: 'Token expirado' } }.to_json)

    expect(described_class.recentes(token: 'tk')).to eq(conectado: true, erro: 'Token expirado', posts: [])
  end
end
