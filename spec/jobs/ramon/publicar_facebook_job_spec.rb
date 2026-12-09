require 'rails_helper'

RSpec.describe Ramon::PublicarFacebookJob do
  let(:g) { 'https://graph.facebook.com/v26.0' }
  let(:peca) do
    create(:peca, tipo: 'estatico', status: 'publicado', ig_media_id: 'IG1', permalink: 'https://instagram.com/p/x',
                  imagens: ['https://m/1.jpg'], legenda: 'L')
  end
  let(:destino) { peca.facebook }

  before do
    allow(GlobalConfigService).to receive(:load).and_call_original
    allow(GlobalConfigService).to receive(:load).with('RAMON_FB_PAGE_TOKEN', nil).and_return('tk')
    allow(GlobalConfigService).to receive(:load).with('RAMON_FB_PAGE_ID', nil).and_return('PG')
  end

  def stub_publicar
    stub_request(:post, "#{g}/PG/photos").to_return(body: { id: 'f1', post_id: 'PG_9' }.to_json)
  end

  def stub_link(url = 'https://www.facebook.com/PG/posts/9')
    stub_request(:get, "#{g}/PG_9").with(query: hash_including('fields' => 'permalink_url'))
                                   .to_return(body: { permalink_url: url }.to_json)
  end

  it 'publica e grava publicado com post_id e link' do
    stub_publicar
    stub_link
    described_class.perform_now(peca.id)
    expect(destino).to have_attributes(status: 'publicado', post_id: 'PG_9', permalink: 'https://www.facebook.com/PG/posts/9', erro: nil)
  end

  it 'não manda de novo com destino publicado' do
    create(:peca_destino, peca: peca, status: 'publicado', post_id: 'PG_9')
    described_class.perform_now(peca.id)
    expect(a_request(:any, /graph\.facebook\.com/)).not_to have_been_made
  end

  it 'não manda com destino publicando recente, e manda com 31 min' do
    create(:peca_destino, peca: peca, status: 'publicando', iniciado_em: 5.minutes.ago)
    described_class.perform_now(peca.id)
    expect(a_request(:any, /graph\.facebook\.com/)).not_to have_been_made

    stub_publicar
    stub_link
    destino.update!(iniciado_em: 31.minutes.ago)
    described_class.perform_now(peca.id)
    expect(destino.reload.status).to eq 'publicado'
  end

  it 'falha vira falhou com motivo e push, sem tocar na peça' do
    stub_request(:post, "#{g}/PG/photos").to_return(status: 400, body: { error: { message: 'Token expirou' } }.to_json)
    antes = peca.reload.slice(:status, :erro, :ig_media_id)
    expect { described_class.perform_now(peca.id) }.to have_enqueued_job(Ramon::NtfyPushJob)
    expect(destino).to have_attributes(status: 'falhou', erro: 'Token expirou')
    expect(peca.reload.slice(:status, :erro, :ig_media_id)).to eq antes
  end

  it 'destino falhou só re-publica com tentar: true' do
    create(:peca_destino, peca: peca, status: 'falhou', erro: 'timeout')
    described_class.perform_now(peca.id)
    expect(a_request(:any, /graph\.facebook\.com/)).not_to have_been_made

    stub_publicar
    stub_link
    described_class.perform_now(peca.id, tentar: true)
    expect(destino).to have_attributes(status: 'publicado', post_id: 'PG_9')
  end

  it 'caixinha desmarcada: não publica nem cria destino' do
    peca.update!(tambem_facebook: false)
    described_class.perform_now(peca.id)
    expect(a_request(:any, /graph\.facebook\.com/)).not_to have_been_made
    expect(peca.destinos.count).to eq 0
  end

  it 'story segue a caixinha da mãe' do
    story = create(:peca, :story, mae: peca)
    peca.update!(tambem_facebook: false)
    described_class.perform_now(story.id)
    expect(a_request(:any, /graph\.facebook\.com/)).not_to have_been_made
  end

  it 'post_id gravado antes do erro do link = publicado' do
    stub_publicar
    stub_request(:get, "#{g}/PG_9").with(query: hash_including({})).to_raise(StandardError.new('rede caiu'))
    described_class.perform_now(peca.id)
    expect(destino).to have_attributes(status: 'publicado', post_id: 'PG_9')
  end
end
