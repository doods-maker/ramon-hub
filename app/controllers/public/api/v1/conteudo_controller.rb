# API de conteúdo do Instagram pra rotina cloud (cria pauta) e pro worker de
# montagem na VPS. Token no header X-Conteudo-Token; conta fixa por env.
# Spec: docs/superpowers/specs/2026-10-02-conteudo-instagram-design.md §4.2
class Public::Api::V1::ConteudoController < PublicController
  before_action :verify_token
  before_action :exigir_reel_completo, only: :criar
  before_action :exigir_slot_da_conta, only: :criar

  def criar
    peca = conta.pecas.find_by(slug: params.require(:slug))
    return reenviar(peca) if peca

    peca = Peca.transaction do
      conta.pecas.create(peca_params).tap { |nova| nova.gravar_story!(params[:story_imagem]) if nova.reel? && nova.persisted? }
    end
    return render_erro(peca.errors.full_messages.to_sentence) unless peca.persisted?

    render json: { id: peca.id, status: peca.status }, status: :created
  end

  def proxima
    peca = Peca.transaction do
      fila.order(:id).lock('FOR UPDATE SKIP LOCKED').first&.tap do |p|
        p.update!(status: 'montando', montagem_iniciada_em: Time.current)
      end
    end
    return head :no_content unless peca

    render json: peca.slice(:id, :slug, :rodada, :tipo, :conteudo, :refazer_cards)
  end

  def montada
    peca = conta.pecas.find(params[:id])
    Peca.transaction do
      peca.transicionar!(de: 'montando', para: 'montado', imagens: Array(params.require(:imagens)), refazer_cards: [],
                         erro: nil, montagem_iniciada_em: nil)
      peca.gravar_story!(params[:story])
    end
    head :no_content
  end

  # O motor avisa que o post saiu (publicado à mão ou por ele): leva mãe e story para publicado.
  def publicada
    peca = conta.pecas.find_by!(slug: params[:slug])
    permalink = params[:permalink].to_s.strip
    return render_erro('permalink deve ser um link do Instagram') unless Peca.link_instagram?(permalink)

    peca.marcar_publicada!(permalink)
    head :no_content
  rescue Peca::TransicaoInvalida => e
    render json: { error: e.message }, status: :conflict
  end

  # Refação que falha volta pra `montado` (as imagens antigas seguem válidas) e
  # zera refazer_cards — senão o worker pegaria a mesma peça a cada 30 s.
  def falha
    peca = conta.pecas.find(params[:id])
    destino = peca.refazer_cards.any? ? 'montado' : 'rascunho'
    peca.transicionar!(de: 'montando', para: destino, erro: params[:erro].to_s.truncate(2000), refazer_cards: [],
                       montagem_iniciada_em: nil)
    head :no_content
  end

  private

  def render_erro(msg) = render(json: { error: msg }, status: :unprocessable_entity)

  # Pedido de criação de reel (decide pelo corpo; na peça já gravada vale Peca#reel?).
  def pedido_reel? = params[:tipo] == 'reel'

  def exigir_reel_completo
    return unless pedido_reel? && (params[:video_url].blank? || params[:capa].blank?)

    render_erro('video_url e capa são obrigatórios no reel')
  end

  def exigir_slot_da_conta
    return if params[:slot_id].blank? || conta.conteudo_slots.exists?(id: params[:slot_id])

    render_erro('Horário do Calendário não encontrado.')
  end

  # Decide pelo tipo GRAVADO. Carrossel/estático: idempotente. Reel: só troca o vídeo enquanto está em Prontas (montado).
  def reenviar(peca)
    return render json: { id: peca.id, status: peca.status }, status: :ok unless peca.reel?

    peca.with_lock do # reconfere o status com a linha travada (um agendar! no meio não pode passar)
      next render json: { error: 'Esta peça já saiu de Prontas — não dá para trocar o vídeo.' }, status: :conflict if peca.status != 'montado'

      peca.update!(troca_do_reel)
      peca.gravar_story!(params[:story_imagem])
      render json: { id: peca.id, status: peca.status }, status: :ok
    end
  end

  # Só o que veio no corpo muda; trial ausente mantém o atual.
  def troca_do_reel
    troca = { video_url: params[:video_url].presence, imagens: params[:capa].presence&.then { |capa| [capa] },
              legenda: params[:legenda].presence }.compact
    troca[:trial] = params[:trial] == true if params.key?(:trial)
    troca
  end

  # aprovadas, refações pedidas e montagens presas (worker morreu / relatório falhou) há mais de TRAVA
  def fila
    conta.pecas.where(status: 'aprovado')
         .or(conta.pecas.where(status: 'montado').where('cardinality(refazer_cards) > 0'))
         .or(conta.pecas.where(status: 'montando').where(montagem_iniciada_em: ...Peca::TRAVA.ago))
  end

  def conta
    @conta ||= Account.find(ENV.fetch('RAMON_CONTEUDO_ACCOUNT_ID'))
  end

  def peca_params
    base = { slug: params[:slug], rodada: params.require(:rodada), tipo: params.require(:tipo), gancho: params.require(:gancho),
             estilo: params[:estilo], tese: params[:tese], notion_page_id: params[:notion_page_id], slot_id: params[:slot_id].presence }
    pedido_reel? ? base.merge(reel_params) : base.merge(conteudo: params.require(:conteudo).to_unsafe_h)
  end

  # Reel nasce pronto (sem pauta/montagem): conteúdo vazio, direto em Prontas.
  def reel_params
    { conteudo: {}, status: 'montado', video_url: params[:video_url], imagens: [params[:capa]], legenda: params[:legenda],
      trial: params[:trial] == true }
  end

  def verify_token
    secret = ENV.fetch('RAMON_CONTEUDO_TOKEN', nil)
    provided = request.headers['X-Conteudo-Token'].to_s
    return if secret.present? && provided.present? && ActiveSupport::SecurityUtils.secure_compare(provided, secret)

    head :unauthorized
  end
end
