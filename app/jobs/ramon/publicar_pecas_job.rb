# Cron (1 min): publica no Instagram as peças agendadas que venceram. Sem retry
# automático — falha vira `falhou` + push, e o Eduardo decide tentar de novo.
class Ramon::PublicarPecasJob < ApplicationJob
  queue_as :scheduled_jobs

  # Carrossel de até 20 imagens com a Meta lenta passa de 15 min; varrer publicação ainda viva abriria janela de post em dobro.
  INTERROMPIDA = 30.minutes

  def perform
    marcar_interrompidas
    Peca.where(status: 'agendado').where(agendado_para: ..Time.current).find_each { |peca| publicar(peca) }
  end

  private

  def publicar(peca)
    return if peca.story? && story_sem_mae?(peca)

    peca.transicionar!(de: 'agendado', para: 'publicando', publicacao_iniciada_em: Time.current)
    # ig_media_id gravado = já está no ar; nunca mandar de novo pra Meta.
    return concluir_ja_no_ar(peca) if peca.ig_media_id.present?

    publisher = Ramon::InstagramPublisher.new(peca)
    peca.update!(ig_media_id: publisher.publicar) # grava no instante do publish
    peca.update!(status: 'publicado', permalink: publisher.permalink(peca.ig_media_id), erro: nil)
    pos_publicacao(peca)
  rescue Peca::TransicaoInvalida
    nil # outro processo já pegou esta peça
  rescue StandardError => e
    # id gravado = está no ar: nunca vira `falhou`.
    return no_ar_apos_erro(peca, e) if peca.ig_media_id.present?

    peca.update!(status: 'falhou', erro: e.message)
    avisar("Publicação falhou: #{peca.gancho}", e.message)
  end

  # Story só sai depois da mãe no ar. Mãe ainda publicando/agendada: o story espera (o cron tenta de novo em 1 min).
  # Mãe em outro status (falhou, montado...): o story volta pra Prontas.
  def story_sem_mae?(peca)
    status = peca.mae.status
    return false if status == 'publicado'

    peca.transicionar!(de: 'agendado', para: 'montado', agendado_para: nil) unless %w[publicando agendado].include?(status)
    true
  end

  def concluir_ja_no_ar(peca)
    peca.update!(status: 'publicado', erro: nil)
    pos_publicacao(peca)
  end

  def pos_publicacao(peca)
    disparar_facebook(peca)
    return if peca.story? # story: sem Drive, sem fluxo, sem aviso

    Ramon::ConteudoDriveJob.perform_later(peca.id)
    Ramon::Fluxos::Disparo.externo('peca_publicada', peca) # N1 = B: só os fluxos comuns
    avisar("Publicado no Instagram: #{peca.gancho}", peca.permalink || 'link indisponível — ver no app')
  end

  # Facebook nunca atrapalha o pós-publicação do Instagram.
  def disparar_facebook(peca)
    return unless (peca.mae || peca).tambem_facebook && Ramon::FacebookPublisher.conectado?

    Ramon::PublicarFacebookJob.perform_later(peca.id)
  rescue StandardError => e
    Rails.logger.warn("PublicarPecasJob: Facebook não enfileirou para peça #{peca.id}: #{e.message}")
  end

  # Algo falhou DEPOIS do id gravado (permalink, callback, fila): update_columns pula callbacks.
  def no_ar_apos_erro(peca, erro)
    Rails.logger.warn("PublicarPecasJob: peça #{peca.id} no ar (#{peca.ig_media_id}), pós-publicação falhou: #{erro.message}")
    peca.update_columns(status: 'publicado', erro: nil, ig_media_id: peca.ig_media_id) # rubocop:disable Rails/SkipsModelValidations
    peca.espelhar_notion # update_columns pula o espelho do after_update_commit
    pos_publicacao(peca)
  rescue StandardError => e
    Rails.logger.warn("PublicarPecasJob: peça #{peca.id} no ar, aviso/acervo não saiu: #{e.message}")
  end

  def marcar_interrompidas
    Peca.where(status: 'publicando').where(publicacao_iniciada_em: ...INTERROMPIDA.ago).find_each { |peca| interromper(peca) }
  end

  def interromper(peca)
    if peca.ig_media_id.present?
      peca.transicionar!(de: 'publicando', para: 'publicado', erro: nil)
      pos_publicacao(peca)
    else
      erro = 'Publicação interrompida no meio — conferir no Instagram antes de tentar de novo.'
      peca.transicionar!(de: 'publicando', para: 'falhou', erro: erro)
      avisar("Publicação interrompida: #{peca.gancho}", erro)
    end
  rescue Peca::TransicaoInvalida
    nil # outro processo já resolveu
  end

  def avisar(titulo, corpo)
    Ramon::NtfyPushJob.perform_later(nil, title: titulo, body: corpo)
  end
end
