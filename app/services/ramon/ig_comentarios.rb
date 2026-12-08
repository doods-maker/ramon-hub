# Comentários do Instagram no hub (spec 2026-12-08): varredura dos últimos posts + responder, Direct e esconder.
# Comentário não cria conversa nem lead. DM automática só com regra ligada E RAMON_IG_DM_AUTO=on.
module Ramon::IgComentarios
  class Invalido < StandardError; end

  MIDIAS = 30 # ponytail: sem paginação (30 posts × 50 comentários); paginar se a conta passar disso

  module_function

  def sincronizar(account, token:)
    cliente = Ramon::InstagramPublisher.new(nil, token: token)
    eu = cliente.usuario
    lidos = 0
    novos = []
    cliente.midias(MIDIAS).each do |midia|
      cliente.comentarios(midia['id']).each do |dado|
        next if dado['username'] == eu # comentário do próprio perfil não pede resposta

        comentario, novo = gravar(account, midia, dado, eu)
        lidos += 1
        novos << comentario if novo
      end
    rescue StandardError => e # erro num post não para os outros
      Rails.logger.warn("IgComentarios: post #{midia['id']}: #{e.class.name} #{e.message}")
    end
    { lidos: lidos, novos: novos.size, dms: dm_automatica(cliente, account, novos) }
  end

  def responder(comentario, texto, user)
    texto = texto.to_s.strip
    raise Invalido, 'Escreva a resposta.' if texto.blank?

    cliente.responder_comentario(comentario.ig_id, texto)
    comentario.update!(resposta: texto, respondido_em: Time.current, respondido_por_id: user&.id)
    comentario
  end

  def direct(comentario, texto)
    texto = texto.to_s.strip
    raise Invalido, 'O Direct deste comentário já foi usado ou passou dos 7 dias.' unless comentario.pode_dm?
    raise Invalido, 'Escreva a mensagem.' if texto.blank?

    enviar_dm(cliente, comentario, texto)
  end

  def esconder(comentario, escondido)
    cliente.esconder_comentario(comentario.ig_id, escondido)
    comentario.update!(escondido: escondido)
    comentario
  end

  def token = GlobalConfigService.load('RAMON_IG_PUBLISH_TOKEN', nil)

  def cliente
    tk = token
    raise Invalido, 'Instagram não conectado (token no Super Admin).' if tk.blank?

    Ramon::InstagramPublisher.new(nil, token: tk)
  end

  def gravar(account, midia, dado, perfil)
    comentario = account.ig_comentarios.find_or_initialize_by(ig_id: dado['id'].to_s)
    novo = comentario.new_record?
    comentario.assign_attributes(atributos(midia, dado))
    comentario.comentado_em ||= Time.current
    marcar_nossa_resposta(comentario, dado, perfil) if comentario.resposta.nil?
    comentario.save!
    [comentario, novo]
  end

  def atributos(midia, dado)
    { media_id: midia['id'].to_s, media_permalink: midia['permalink'], media_capa: midia['thumbnail_url'] || midia['media_url'],
      autor: dado['username'], texto: dado['text'], escondido: dado['hidden'] == true, comentado_em: hora(dado['timestamp']) }.compact
  end

  def marcar_nossa_resposta(comentario, dado, perfil)
    nossa = Array(dado.dig('replies', 'data')).find { |r| r['username'] == perfil }
    comentario.assign_attributes(resposta: nossa['text'], respondido_em: hora(nossa['timestamp']) || Time.current) if nossa
  end

  def dm_automatica(cliente, account, novos)
    return 0 unless ENV.fetch('RAMON_IG_DM_AUTO', 'off') == 'on'

    regras = account.ig_regras_dm.ativas.to_a
    return 0 if regras.empty?

    novos.count { |comentario| dm_por_regra(cliente, comentario, regras) }
  end

  def dm_por_regra(cliente, comentario, regras)
    regra = regras.find { |r| r.casa?(comentario.texto) }
    return false unless regra && comentario.pode_dm? && !comentario.escondido

    enviar_dm(cliente, comentario, regra.texto, regra_id: regra.id)
    true
  rescue StandardError => e
    Rails.logger.warn("IgComentarios: DM do comentário #{comentario.id}: #{e.class.name} #{e.message}")
    false
  end

  def enviar_dm(cliente, comentario, texto, regra_id: nil)
    cliente.resposta_privada(comentario.ig_id, texto)
    comentario.update!(dm_texto: texto, dm_enviada_em: Time.current, regra_id: regra_id)
    comentario
  end

  def hora(valor) = valor.present? ? Time.zone.parse(valor.to_s) : nil
end
