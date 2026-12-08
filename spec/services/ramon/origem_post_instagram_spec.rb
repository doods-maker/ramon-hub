require 'rails_helper'

RSpec.describe Ramon::OrigemPostInstagram do
  let(:account) { create(:account) }
  let(:inbox) { create(:channel_instagram, account: account).inbox }
  let(:contact) { create(:contact, account: account) }
  let(:contact_inbox) { create(:contact_inbox, contact: contact, inbox: inbox, source_id: '526') }
  let(:conversation) { create(:conversation, account: account, inbox: inbox, contact: contact, contact_inbox: contact_inbox) }
  let(:lead) { create(:lead, account: account, conversation: conversation, contact: contact, source: nil) }

  def mensagem(attrs = {})
    create(:message, account: account, inbox: inbox, conversation: conversation, message_type: :incoming, content: 'oi', content_attributes: attrs)
  end

  def aplicar(message) = described_class.aplicar(lead, message).then { lead.reload }

  it 'Direct de quem recebeu o comentário→DM: via comentario', :aggregate_failures do
    account.ig_comentarios.create!(ig_id: 'c1', media_id: 'm1', media_permalink: 'https://www.instagram.com/p/abc/', comentado_em: 1.day.ago,
                                   dm_enviada_em: 1.hour.ago, dm_recipient_id: '526')

    aplicar(mensagem)

    expect(lead.custom_attributes['instagram_post']).to eq('media_id' => 'm1', 'url' => 'https://www.instagram.com/p/abc/', 'via' => 'comentario')
    expect(lead.source).to eq 'Instagram (post)'
  end

  it 'comentário→DM só na 1ª mensagem recebida da conversa' do
    mensagem
    account.ig_comentarios.create!(ig_id: 'c1', media_id: 'm1', comentado_em: 1.day.ago, dm_enviada_em: 1.hour.ago, dm_recipient_id: '526')

    expect(aplicar(mensagem).custom_attributes['instagram_post']).to be_nil
  end

  it 'resposta a story nosso: via story; menção no story deles não conta', :aggregate_failures do
    aplicar(mensagem(story_id: 's9', story_url: 'https://cdn/s9.jpg', image_type: 'story_mention'))
    expect(lead.custom_attributes).not_to have_key('instagram_post')

    aplicar(mensagem(story_id: 's1', story_url: 'https://cdn/s1.jpg'))
    expect(lead.custom_attributes['instagram_post']).to eq('media_id' => 's1', 'url' => 'https://cdn/s1.jpg', 'via' => 'story')
  end

  it 'post compartilhado só conta se for nosso (peça, comentário ou feed em cache)', :aggregate_failures do
    aplicar(mensagem(ig_post_media_id: '999'))
    expect(lead.custom_attributes).not_to have_key('instagram_post')

    create(:peca, account: account, status: 'publicado', ig_media_id: '777', permalink: 'https://www.instagram.com/p/nosso/')
    aplicar(mensagem(ig_post_media_id: '777'))
    expect(lead.custom_attributes['instagram_post']).to eq('media_id' => '777', 'url' => 'https://www.instagram.com/p/nosso/', 'via' => 'post')
  end

  it 'post do feed em cache conta' do
    allow(Rails.cache).to receive(:read).and_call_original
    allow(Rails.cache).to receive(:read).with(Ramon::InstagramFeed::CACHE).and_return([{ id: '555', permalink: 'https://www.instagram.com/p/feed/' }])
    aplicar(mensagem(ig_post_media_id: '555'))
    expect(lead.custom_attributes['instagram_post']).to include('media_id' => '555', 'url' => 'https://www.instagram.com/p/feed/')
  end

  it 'não sobrescreve a primeira origem nem a fonte já preenchida', :aggregate_failures do
    lead.update!(source: 'anuncio-meta: 1', custom_attributes: { 'instagram_post' => { 'media_id' => 'velho', 'via' => 'story' } })
    aplicar(mensagem(story_id: 's1'))
    expect(lead.custom_attributes['instagram_post']['media_id']).to eq 'velho'
    expect(lead.source).to eq 'anuncio-meta: 1'
  end

  it 'ignora mensagem enviada e caixa que não é do Instagram', :aggregate_failures do
    enviada = build(:message, account: account, inbox: inbox, conversation: conversation, message_type: :outgoing,
                              content_attributes: { story_id: 's1' })
    aplicar(enviada)
    expect(lead.custom_attributes).not_to have_key('instagram_post')

    outra = create(:message, account: account, message_type: :incoming, content: 'oi', content_attributes: { story_id: 's1' })
    aplicar(outra)
    expect(lead.custom_attributes).not_to have_key('instagram_post')
  end
end
