# Comentários do Instagram no hub (spec 2026-12-08): varredura dos últimos posts + responder, Direct e esconder.
# Comentário não cria conversa nem lead. DM automática só com regra ligada E RAMON_IG_DM_AUTO=on.
module Ramon::IgComentarios
  class Invalido < StandardError; end

  MIDIAS = 30 # ponytail: sem paginação (30 posts × 50 comentários); paginar se a conta passar disso

  DM_USADA = 'O Direct deste comentário já foi usado ou passou dos 7 dias.'.freeze

  module_function

  def dm_auto? = ENV.fetch('RAMON_IG_DM_AUTO', 'off') == 'on'

  def sincronizar(account, token:)
    cliente = Ramon::InstagramPublisher.new(nil, token: token)
    eu = cliente.usuario
    lidos = 0
    novos = 0
    cliente.midias(MIDIAS).each do |midia|
      cliente.comentarios(midia['id']).each do |dado|
        next if dado['username'] == eu # comentário do próprio perfil não pede resposta

        lidos += 1
        novos += 1 if gravar(account, midia, dado, eu)
      end
    rescue StandardError => e # erro num post não para os outros
      Rails.logger.warn("IgComentarios: post #{midia['id']}: #{e.class.name} #{e.message}")
    end
    { lidos: lidos, novos: novos, dms: dm_automatica(cliente, account) }
  end

  def responder(comentario, texto, user)
    texto = texto.to_s.strip
    raise Invalido, 'Escreva a resposta.' if texto.blank?

    comentario.with_lock do # clique duplo ou dois admins: uma resposta só
      raise Invalido, 'Este comentário já tem resposta.' if comentario.resposta.present?

      cliente.responder_comentario(comentario.ig_id, texto)
      comentario.update!(resposta: texto, respondido_em: Time.current, respondido_por_id: user&.id)
    end
    comentario
  end

  def direct(comentario, texto)
    texto = texto.to_s.strip
    raise Invalido, DM_USADA unless comentario.pode_dm?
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
    novo
  end

  def atributos(midia, dado)
    { media_id: midia['id'].to_s, media_permalink: midia['permalink'], media_capa: midia['thumbnail_url'] || midia['media_url'],
      autor: dado['username'], texto: dado['text'], escondido: dado['hidden'] == true, comentado_em: hora(dado['timestamp']) }.compact
  end

  def marcar_nossa_resposta(comentario, dado, perfil)
    nossa = Array(dado.dig('replies', 'data')).find { |r| r['username'] == perfil }
    comentario.assign_attributes(resposta: nossa['text'], respondido_em: hora(nossa['timestamp']) || Time.current) if nossa
  end

  # Olha todo comentário dos últimos 7 dias ainda sem DM (não só os desta rodada): se a varredura cair no meio,
  # a próxima completa. Regra só vale para comentário feito DEPOIS de ligada (ligar não dispara DM no passado).
  def dm_automatica(cliente, account)
    return 0 unless dm_auto?

    regras = account.ig_regras_dm.ativas.to_a
    return 0 if regras.empty?

    candidatos = account.ig_comentarios.where(dm_enviada_em: nil, escondido: false)
                        .where('comentado_em > ?', IgComentario::JANELA_DM.ago)
    candidatos.count { |comentario| dm_por_regra(cliente, comentario, regras) }
  end

  def dm_por_regra(cliente, comentario, regras)
    regra = regras.find { |r| r.ativada_em && comentario.comentado_em >= r.ativada_em && r.casa?(comentario.texto) }
    return false unless regra

    enviar_dm(cliente, comentario, regra.texto, regra_id: regra.id)
    true
  rescue StandardError => e
    Rails.logger.warn("IgComentarios: DM do comentário #{comentario.id}: #{e.class.name} #{e.message}")
    false
  end

  def enviar_dm(cliente, comentario, texto, regra_id: nil)
    comentario.with_lock do # varredura × clique manual: uma DM só (a Meta só aceita uma)
      raise Invalido, DM_USADA unless comentario.pode_dm?

      # recipient_id = IGSID de quem comentou: quando a pessoa responder no Direct, o lead herda o post (OrigemPostInstagram).
      resposta = cliente.resposta_privada(comentario.ig_id, texto)
      comentario.update!(dm_texto: texto, dm_enviada_em: Time.current, regra_id: regra_id, dm_recipient_id: resposta['recipient_id']&.to_s)
    end
    comentario
  end

  def hora(valor) = valor.present? ? Time.zone.parse(valor.to_s) : nil
end
