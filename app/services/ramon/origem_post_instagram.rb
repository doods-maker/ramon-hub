# frozen_string_literal: true

# Qual post nosso trouxe o lead (spec 2026-12-08-blog-e-origem-post §2), só por sinal automático: Direct de quem recebeu
# o comentário→DM, resposta a story nosso ou post nosso compartilhado. Grava uma vez em custom_attributes['instagram_post'].
module Ramon::OrigemPostInstagram
  FONTE = 'Instagram (post)'

  module_function

  def aplicar(lead, message)
    return unless message.incoming? && message.inbox&.instagram?
    return if lead.custom_attributes['instagram_post'].present?

    post = post_de(message)
    return unless post

    mudanca = { custom_attributes: lead.custom_attributes.merge('instagram_post' => post) }
    mudanca[:source] = FONTE if lead.source.blank?
    lead.update!(mudanca)
  end

  def post_de(message)
    attrs = message.content_attributes.with_indifferent_access
    (primeira_da_conversa?(message) && do_comentario(message)) || do_story(attrs) || do_post(message, attrs)
  end

  # A resposta à DM do comentário abre a conversa: só a 1ª mensagem recebida procura o comentário (o listener roda a
  # cada mensagem do Instagram; sem isso, todo lead sem post consultaria os comentários de novo a cada mensagem).
  def primeira_da_conversa?(message) = !message.conversation.messages.incoming.where.not(id: message.id).exists?

  # O IGSID que a Meta devolveu no comentário→DM é o source_id do contato na caixa do Instagram.
  def do_comentario(message)
    igsid = message.conversation.contact_inbox&.source_id
    return if igsid.blank?

    comentario = message.account.ig_comentarios.where(dm_recipient_id: igsid).where.not(dm_enviada_em: nil).order(dm_enviada_em: :desc).first
    comentario && json(comentario.media_id, comentario.media_permalink, 'comentario')
  end

  # Menção a nós no story DELES também traz story_id (fetch_story_link): só a resposta a story nosso conta.
  def do_story(attrs)
    return if attrs[:story_id].blank? || attrs[:image_type] == 'story_mention'

    json(attrs[:story_id], attrs[:story_url], 'story')
  end

  def do_post(message, attrs)
    media_id = attrs[:ig_post_media_id].to_s
    return if media_id.blank?

    link = link_nosso(message.account, media_id)
    return if link.nil? # post de terceiro não vira origem

    json(media_id, link.presence || message.attachments.find_by(file_type: 'ig_post')&.external_url, 'post')
  end

  # Permalink se o post for NOSSO ('' quando é nosso sem link guardado); nil = de terceiro.
  def link_nosso(account, media_id)
    peca = account.pecas.find_by(ig_media_id: media_id)
    return peca.permalink.to_s if peca

    comentario = account.ig_comentarios.find_by(media_id: media_id)
    return comentario.media_permalink.to_s if comentario

    # ponytail: só lê o feed já em cache (nunca chama a Meta no meio da mensagem); post fora dos 30 últimos e sem peça
    # nem comentário não conta. Ler o feed de verdade aqui se isso deixar post nosso de fora.
    do_feed = Array(Rails.cache.read(Ramon::InstagramFeed::CACHE)).find { |p| p[:id].to_s == media_id }
    do_feed && do_feed[:permalink].to_s
  end

  def json(media_id, url, via) = { 'media_id' => media_id.to_s, 'url' => url, 'via' => via }
end
