# Tela "Conteúdo": kanban das peças do Instagram e ações de aprovação/agenda.
# Spec: docs/superpowers/specs/2026-10-02-conteudo-instagram-design.md §4.3
class Api::V1::Accounts::RamonConteudoController < Api::V1::Accounts::BaseController
  include RamonRevisaoDoAlvo

  LIMIT = 200

  before_action :current_account
  before_action :fetch_peca, except: [:index]
  before_action :check_authorization
  before_action :recusar_se_refazendo, only: %i[agendar publicar_agora]
  before_action :recusar_se_no_ar, :exigir_conferencia, only: %i[tentar_de_novo voltar_prontas]

  rescue_from Peca::TransicaoInvalida do |e|
    render json: { error: "A peça mudou de etapa (#{e.message}). Recarregue a tela." }, status: :conflict
  end

  def index
    pecas = Current.account.pecas.do_quadro.where.not(status: 'reprovado').order(created_at: :desc).limit(LIMIT)
    notas = Ramon::Planner.notas_das_pecas(pecas.map(&:id))
    linhas = agrupar_opcoes(pecas.to_a).map { |peca, n| linha(peca).merge(notas_do_cartao(notas, peca), n_opcoes: n) }
    render json: { payload: linhas, token_ig: GlobalConfigService.load('RAMON_IG_PUBLISH_TOKEN', nil).present?,
                   pode_editar: Current.account_user.administrator? }
  end

  def show
    render json: detalhe(@peca)
  end

  def aprovar
    @peca.aprovar!
    render json: detalhe(@peca)
  end

  def reprovar
    @peca.transicionar!(de: 'rascunho', para: 'reprovado', nota_reprovacao: params[:nota].presence)
    render json: detalhe(@peca)
  end

  def atualizar_legenda
    @peca.transicionar!(de: %w[montado agendado], para: @peca.status, legenda: params.require(:legenda))
    render json: detalhe(@peca)
  end

  def refazer
    unless %w[carrossel estatico].include?(@peca.tipo)
      return render json: { error: 'Refazer só vale para carrossel e estático.' }, status: :unprocessable_entity
    end

    cards = Array(params[:cards]).map(&:to_i).select { |n| n.between?(1, 5) }.uniq
    return render json: { error: 'Escolha ao menos um card' }, status: :unprocessable_entity if cards.empty?

    @peca.transicionar!(de: 'montado', para: 'montado', refazer_cards: cards)
    render json: detalhe(@peca)
  end

  def agendar
    quando = Time.zone.parse(params.require(:agendado_para).to_s)
    return render json: { error: 'Escolha um horário no futuro' }, status: :unprocessable_entity if quando.nil? || quando <= Time.current

    @peca.agendar!(quando)
    render json: detalhe(@peca)
  end

  def publicar_agora
    @peca.agendar!(Time.current, de: %w[montado agendado])
    Ramon::PublicarPecasJob.perform_later
    render json: detalhe(@peca)
  end

  def cancelar_agendamento
    @peca.cancelar_agendamento!
    render json: detalhe(@peca)
  end

  def tentar_de_novo
    @peca.agendar!(Time.current, de: 'falhou', erro: nil)
    Ramon::PublicarPecasJob.perform_later
    render json: detalhe(@peca)
  end

  # Falhou: volta pra Prontas pra corrigir a legenda e reagendar.
  def voltar_prontas
    @peca.voltar_prontas!
    render json: detalhe(@peca)
  end

  # Postada à mão no Instagram: o link prova e fecha a peça (e o story) como publicada.
  def marcar_publicada
    permalink = params[:permalink].to_s.strip
    return render json: { error: 'Cole o link do post no Instagram.' }, status: :unprocessable_entity unless Peca.link_instagram?(permalink)

    @peca.marcar_publicada!(permalink)
    render json: detalhe(@peca)
  end

  # Carrossel aprovado → post de blog: a rotina de quinta lê o pedido (GET conteudo/blogs) e devolve o link do PR.
  def pedir_blog
    return render json: { error: 'Só carrossel aprovado vira post de blog.' }, status: :unprocessable_entity unless @peca.pode_virar_blog?

    @peca.with_lock { @peca.update!(blog_pedido_em: Time.current) if @peca.blog_pedido_em.nil? }
    render json: detalhe(@peca)
  end

  def cancelar_blog
    @peca.with_lock do # a rotina pode estar devolvendo o link agora
      next render json: { error: 'O rascunho do blog já voltou — não dá mais para cancelar.' }, status: :conflict if @peca.blog_url.present?

      @peca.update!(blog_pedido_em: nil)
      render json: detalhe(@peca)
    end
  end

  # Caixinha "Publicar também no Facebook": só muda enquanto o post não saiu nem está saindo.
  def facebook
    destino = @peca.facebook
    return render json: { error: 'Já foi ao Facebook — não dá mais para desmarcar.' }, status: :conflict if destino&.travado?

    @peca.update!(tambem_facebook: ActiveModel::Type::Boolean.new.cast(params.require(:ativo)))
    render json: detalhe(@peca)
  end

  def facebook_tentar
    return render json: { error: 'Nada para tentar de novo no Facebook.' }, status: :unprocessable_entity unless facebook_json(@peca)[:pode_tentar]

    Ramon::PublicarFacebookJob.perform_later(@peca.id, tentar: true)
    render json: detalhe(@peca)
  end

  private

  # última barreira contra post duplicado: se a Meta já devolveu id, nunca republicar
  def recusar_se_no_ar
    return if @peca.ig_media_id.blank?

    render json: { error: 'Esta peça já foi ao ar — confira no Instagram.' }, status: :conflict
  end

  # Falha ambígua (pode ter ido ao ar): só segue com o "conferi no Instagram" marcado.
  def exigir_conferencia
    return unless @peca.publicacao_ambigua? && !ActiveModel::Type::Boolean.new.cast(params[:conferido])

    render json: { error: 'Confira no Instagram se o post não está lá antes de seguir.' }, status: :unprocessable_entity
  end

  def recusar_se_refazendo
    return if @peca.refazer_cards.blank?

    render json: { error: 'Há imagem sendo refeita — espere a peça voltar pra Prontas.' }, status: :conflict
  end

  def revisao_alvo = @peca

  # Opções do mesmo horário (regra do Ramon::Planner) viram um cartão só: o de menor id, com a contagem. Devolve [[peca, n_opcoes]].
  def agrupar_opcoes(pecas)
    grupos = Ramon::Planner.opcoes_das_pecas(pecas)
    escondidas = grupos.values.flat_map { |g| g.drop(1) }
    (pecas - escondidas).map { |p| [p, grupos[p.slot_id]&.first == p ? grupos[p.slot_id].size : 0] }
  end

  def opcoes_json(peca)
    return [] unless peca.status == 'rascunho' && peca.slot_id

    opcoes = Ramon::Planner.opcoes_do_slot(peca.slot_id).to_a
    opcoes.size > 1 ? opcoes.map { |o| { id: o.id, gancho: o.gancho } } : []
  end

  def notas_do_cartao(contagem, peca)
    total, novas = contagem.fetch(peca.id, [0, 0])
    { notas: total, notas_novas: novas }
  end

  def fetch_peca
    @peca = Current.account.pecas.find(params[:id])
  end

  def check_authorization
    authorize(:peca, :"#{action_name}?")
  end

  def linha(peca)
    {
      id: peca.id, slug: peca.slug, rodada: peca.rodada, tipo: peca.tipo, estilo: peca.estilo, tese: peca.tese,
      gancho: peca.gancho, status: peca.status, capa: peca.imagens.first, agendado_para: peca.agendado_para&.iso8601,
      erro: peca.erro, travada: peca.travada?, permalink: peca.permalink, ambigua: peca.publicacao_ambigua?,
      video_url: peca.video_url, trial: peca.trial, publicado_fora: peca.publicado_fora
    }
  end

  def detalhe(peca)
    linha(peca).merge(conteudo: peca.conteudo, legenda: peca.legenda, imagens: peca.imagens,
                      nota_reprovacao: peca.nota_reprovacao, colaboradores: Ramon::InstagramPublisher.colaboradores(peca.legenda),
                      story: story_json(peca.story), opcoes: opcoes_json(peca), **blog_json(peca),
                      facebook: facebook_json(peca),
                      sugestao_horario: peca.status == 'montado' ? Ramon::GradeConteudo.sugestao(peca)&.iso8601 : nil)
  end

  def blog_json(peca)
    { pode_blog: peca.pode_virar_blog?, blog_pedido_em: peca.blog_pedido_em&.iso8601, blog_url: peca.blog_url }
  end

  def facebook_json(peca)
    destino = peca.facebook
    ativo = (peca.mae || peca).tambem_facebook # o story segue a caixinha da mãe
    { ativo: ativo, conectado: Ramon::FacebookPublisher.conectado?, status: destino&.status, permalink: destino&.permalink,
      erro: destino&.erro, travado: destino&.travado? || false, pode_tentar: (ativo && destino&.retentavel?) || false }
  end

  def story_json(story)
    return unless story

    { id: story.id, status: story.status, imagem: story.imagens.first,
      agendado_para: story.agendado_para&.iso8601, permalink: story.permalink, facebook: facebook_json(story) }
  end
end
