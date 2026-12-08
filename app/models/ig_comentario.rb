# Comentário de um post do Instagram, lido pela varredura (Ramon::IgComentariosJob). Não vira conversa nem lead.
class IgComentario < ApplicationRecord
  self.table_name = 'ramon_ig_comentarios'

  JANELA_DM = 7.days # a Meta só aceita a resposta privada até 7 dias depois do comentário

  belongs_to :account

  validates :ig_id, :media_id, :comentado_em, presence: true

  scope :recentes, -> { order(comentado_em: :desc, id: :desc) }
  scope :sem_resposta, -> { where(escondido: false, resposta: nil, dm_enviada_em: nil) }

  def pode_dm? = dm_enviada_em.nil? && comentado_em.present? && comentado_em > JANELA_DM.ago

  def json
    { id: id, autor: autor, texto: texto, comentado_em: comentado_em, media_permalink: media_permalink, media_capa: media_capa,
      escondido: escondido, resposta: resposta, respondido_em: respondido_em, dm_texto: dm_texto, dm_enviada_em: dm_enviada_em,
      pode_dm: pode_dm? }
  end
end
