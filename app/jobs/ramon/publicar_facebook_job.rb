# Publica a peça na Página do Facebook. Estado só no destino: a peça (status, erro, ig_media_id) nunca é tocada.
class Ramon::PublicarFacebookJob < ApplicationJob
  queue_as :scheduled_jobs

  # tentar: só o botão "Tentar de novo" re-publica um destino falhou (timeout pode ter ido ao ar: automático nunca repete).
  def perform(peca_id, tentar: false)
    peca = Peca.find_by(id: peca_id)
    return unless peca && (peca.mae || peca).tambem_facebook # desmarcada entre o enfileirar e o rodar: não vai

    destino = peca.destinos.create_or_find_by!(rede: 'facebook')
    publicar(peca, destino) if reservar(destino, tentar)
  end

  private

  # Só um processo passa: publicado, publicando recente ou falhou (sem tentar) = sai sem mandar de novo.
  def reservar(destino, tentar)
    destino.with_lock do
      next false unless destino.parado? || (tentar && destino.retentavel?)

      destino.update!(status: 'publicando', iniciado_em: Time.current, erro: nil)
    end
  end

  def publicar(peca, destino)
    publisher = Ramon::FacebookPublisher.new(peca)
    destino.update!(post_id: publisher.publicar) # grava no instante do publish
    destino.update!(status: 'publicado', permalink: publisher.permalink(destino.post_id), erro: nil)
  rescue StandardError => e
    # post_id gravado = está no ar: nunca vira `falhou`.
    return destino.update!(status: 'publicado', erro: nil) if destino.post_id.present?

    destino.update!(status: 'falhou', erro: e.message)
    Ramon::NtfyPushJob.perform_later(nil, title: "Facebook falhou: #{peca.gancho}", body: e.message)
  end
end
