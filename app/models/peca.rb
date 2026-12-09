# Peça de conteúdo do Instagram (carrossel/estático): pauta da rotina cloud →
# aprovação → montagem (worker na VPS) → agenda → publicação.
# Spec: docs/superpowers/specs/2026-10-02-conteudo-instagram-design.md
class Peca < ApplicationRecord
  self.table_name = 'ramon_pecas'

  STATUSES = %w[rascunho aprovado montando montado agendado publicando publicado reprovado falhou].freeze
  TIPOS = %w[carrossel estatico reel story].freeze
  TRAVA = 15.minutes
  # O story de chamada sai depois da peça-mãe.
  STORY_DEPOIS = 30.minutes
  # Falha em que a Meta pode ter publicado sem devolver o id (textos de
  # Ramon::InstagramPublisher#publicar_container e PublicarPecasJob#interromper).
  AMBIGUA = /Pode ter ido ao ar|interrompida no meio/
  LINK_INSTAGRAM = %r{\Ahttps://(www\.)?instagram\.com/}
  # Quando a peça conta (calendário, anti-repetição): o agendamento ou, sem ele, a última mudança.
  QUANDO_SQL = 'COALESCE(agendado_para, updated_at)'.freeze

  NOTA_OUTRA_OPCAO = 'Outra opção deste horário foi escolhida.'.freeze

  class TransicaoInvalida < StandardError; end

  belongs_to :account
  belongs_to :mae, class_name: 'Peca', optional: true
  belongs_to :slot, class_name: 'ConteudoSlot', optional: true
  has_many :notas, class_name: 'PecaNota', inverse_of: :peca, dependent: nil
  has_many :versoes, class_name: 'PecaVersao', inverse_of: :peca, dependent: nil
  has_many :destinos, class_name: 'PecaDestino', dependent: :destroy
  has_one :story, -> { where(tipo: 'story') }, class_name: 'Peca', foreign_key: :mae_id, inverse_of: :mae, dependent: :destroy

  scope :do_quadro, -> { where(mae_id: nil) }
  # Pedido de blog que a rotina de quinta ainda não devolveu (spec 2026-12-08-blog-e-origem-post).
  scope :blog_pendente, -> { where.not(blog_pedido_em: nil).where(blog_url: nil) }

  validates :slug, presence: true, uniqueness: { scope: :account_id }
  validates :gancho, :rodada, presence: true
  validates :status, inclusion: { in: STATUSES }
  validates :tipo, inclusion: { in: TIPOS }

  before_validation :legenda_inicial, on: :create
  # Story é linha interna da mãe: sem espelho nem fluxo.
  after_update -> { PecaVersao.registrar(self, 'legenda') }, if: -> { saved_change_to_legenda? && tipo != 'story' }
  after_update_commit :espelhar_notion, if: :saved_change_to_status?

  def self.link_instagram?(texto) = LINK_INSTAGRAM.match?(texto.to_s.strip)

  # Toda mudança de status passa por aqui: trava a linha e confere a origem, pra
  # tela, worker e cron nunca atropelarem um ao outro.
  def transicionar!(de:, para:, **attrs) # rubocop:disable Naming/MethodParameterName
    with_lock do
      raise TransicaoInvalida, "#{status} → #{para}" unless Array(de).include?(status)

      update!(status: para, **attrs)
    end
  end

  # Aprova esta opção e reprova as irmãs do horário. Trava o slot antes: duas aprovações simultâneas ficam em fila
  # e a segunda já encontra a peça reprovada (TransicaoInvalida). As irmãs são lidas antes de aprovar: depois, esta
  # peça já conta como "em outra etapa" e o horário deixa de ter opções.
  def aprovar!
    transaction do
      slot&.lock!
      irmas = slot_id ? Ramon::Planner.opcoes_do_slot(slot_id).where.not(id: id).to_a : []
      transicionar!(de: 'rascunho', para: 'aprovado', erro: nil)
      irmas.each { |irma| irma.transicionar!(de: 'rascunho', para: 'reprovado', nota_reprovacao: NOTA_OUTRA_OPCAO) }
    end
  end

  # Agenda a peça e, se o story de chamada estiver montado (ou já agendado, ao reagendar), agenda ele 30 min depois.
  def agendar!(quando, de: 'montado', **attrs) # rubocop:disable Naming/MethodParameterName
    transaction do
      transicionar!(de: de, para: 'agendado', agendado_para: quando, **attrs)
      story&.transicionar!(de: %w[montado agendado], para: 'agendado', agendado_para: quando + STORY_DEPOIS) if story_na_origem?(de)
    end
  end

  def cancelar_agendamento!
    transaction do
      transicionar!(de: 'agendado', para: 'montado', agendado_para: nil)
      story&.transicionar!(de: 'agendado', para: 'montado', agendado_para: nil) if story&.status == 'agendado'
    end
  end

  # Falhou: volta pra Prontas e leva o story agendado junto (senão ele sairia sozinho sem a mãe).
  def voltar_prontas!
    transaction do
      transicionar!(de: 'falhou', para: 'montado', agendado_para: nil, erro: nil)
      story&.transicionar!(de: 'agendado', para: 'montado', agendado_para: nil) if story&.status == 'agendado'
    end
  end

  # Cria ou atualiza o único story de chamada (já em Prontas).
  def gravar_story!(imagem_url)
    return if imagem_url.blank?

    filho = story || build_story(account: account, slug: "#{slug}-story", rodada: rodada, gancho: gancho, tipo: 'story')
    filho.update!(status: 'montado', imagens: [imagem_url])
  end

  # Postada à mão no Instagram: grava o link e leva mãe e story para publicado.
  def marcar_publicada!(permalink)
    origem = %w[montado agendado falhou]
    transaction do
      transicionar!(de: origem, para: 'publicado', permalink: permalink, publicado_fora: true, ig_media_id: nil, erro: nil)
      story&.transicionar!(de: origem, para: 'publicado', publicado_fora: true) if origem.include?(story&.status)
    end
  end

  def video? = video_url.present?

  # Carrossel que passou da aprovação pode virar artigo do site.
  def pode_virar_blog? = tipo == 'carrossel' && !story? && %w[rascunho reprovado].exclude?(status)

  def quando = agendado_para || updated_at

  def story? = mae_id.present?

  def reel? = tipo == 'reel'

  # FluxoExecucao#alvo_nome
  def nome_de_alvo = "Peça: #{gancho}"

  # Revisão (Ramon::Notas / Ramon::RevisaoLink / página pública): mesmos nomes em ConteudoSlot.
  def titulo_revisao = gancho

  def chave_revisao = :peca

  def rotulo_revisao = 'na peça'

  def revisao_fechada? = %w[publicado reprovado].include?(status)

  def link_planner = "#{Ramon::Planner.url_base(account_id)}?peca=#{id}"

  def publicacao_ambigua?
    status == 'falhou' && AMBIGUA.match?(erro.to_s)
  end

  def travada?
    status == 'montando' && montagem_iniciada_em.present? && montagem_iniciada_em < TRAVA.ago
  end

  def facebook = destinos.find_by(rede: 'facebook')

  # Público: o PublicarPecasJob chama depois de update_columns (que pula o callback). N1 = B: o gatilho "Peça mudou
  # de status" ({evento} = o status novo) só avisa os fluxos comuns.
  def espelhar_notion
    return if story?

    Ramon::NotionEspelhoJob.perform_later(id)
    Ramon::Fluxos::Disparo.externo('peca_mudou_status', self, 'evento' => status)
  end

  private

  # Story montado sempre segue a mãe; agendado só quando a mãe também estava agendada (reagendamento).
  def story_na_origem?(de) # rubocop:disable Naming/MethodParameterName
    story&.status == 'montado' || (story&.status == 'agendado' && Array(de).include?('agendado'))
  end

  def legenda_inicial
    return if legenda.present?

    tags = Array(conteudo['hashtags']).join(' ')
    self.legenda = [conteudo['legenda'], tags.presence].compact.join("\n\n")
  end
end
