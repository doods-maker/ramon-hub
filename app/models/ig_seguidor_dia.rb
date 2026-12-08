# Seguidores que o @ramonantonioadvogados ganhou e perdeu num dia (São Paulo), lidos da Meta por Ramon::IgSeguidoresJob.
class IgSeguidorDia < ApplicationRecord
  self.table_name = 'ramon_ig_seguidores_dia'

  belongs_to :account

  validates :data, presence: true, uniqueness: { scope: :account_id }
end
