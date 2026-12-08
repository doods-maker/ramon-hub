# API de conteúdo do Instagram pra rotina cloud (cria pauta) e pro worker de
# montagem na VPS. Token no header X-Conteudo-Token; conta fixa por env.
# Spec: docs/superpowers/specs/2026-10-02-conteudo-instagram-design.md §4.2
class Public::Api::V1::ConteudoController < PublicController
  CAMPOS_DA_PECA = %i[slug rodada tipo gancho estilo tese notion_page_id video_url capa legenda trial story_imagem].freeze

  FORMATOS_COM_OPCAO = %w[carrossel estatico].freeze

  CAMPOS_DO_BLOG = %i[slug gancho tese legenda conteudo imagens permalink].freeze

  before_action :verify_token

  def criar
    dados = dados_da_peca
    Ramon::NovaPeca.validar_pedido!(conta, dados)
    peca = conta.pecas.find_by(slug: params.require(:slug))
    return reenviar(peca) if peca

    peca = criar_respeitando_limite(dados)
    return render_erro(Ramon::Planner::MSG_LIMITE) unless peca
    return render_erro(peca.errors.full_messages.to_sentence) unless peca.persisted?

    render json: { id: peca.id, status: peca.status }, status: :created
  rescue Ramon::NovaPeca::Erro => e
    render_erro(e.message)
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

  # A rotina lê os horários do período + o que já saiu (anti-repetição) ...
  def calendario
    slots = conta.conteudo_slots.where(inicio: janela).order(:inicio)
    render json: { slots: slots.map { |slot| slot_json(slot) }, recentes: recentes_json, teses: teses_json }
  rescue Date::Error, TypeError
    render_erro('Período inválido.')
  end

  # ... e devolve roteiros (do slot indicado ou, na novidade, do próximo Reel livre).
  def roteiro
    return render_erro('Roteiro vazio.') if params[:roteiro].blank?

    slot_id = params[:slot_id].presence
    return render_erro('Informe o horário do roteiro.') unless slot_id || novidade?

    slot = Ramon::CalendarioConteudo.gravar_roteiro(conta, slot_id: slot_id, tema: params[:tema].presence, roteiro: params[:roteiro].to_s,
                                                           novidade: novidade?)
    render json: { slot_id: slot.id }, status: :created
  rescue Ramon::CalendarioConteudo::Erro => e
    render json: { error: e.message }, status: :not_found
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Horário do Calendário não encontrado.' }, status: :not_found
  end

  # A rodada semanal reserva temas nos horários livres das próximas semanas.
  def reservar_temas
    reservas = params.require(:reservas).map { |r| r.respond_to?(:to_unsafe_h) ? r.to_unsafe_h : r }
    render json: Ramon::CalendarioConteudo.reservar_temas(conta, reservas)
  rescue Ramon::CalendarioConteudo::Erro, ActionController::ParameterMissing => e
    render_erro(e.message)
  end

  # A rotina lê a memória de temas (entregues dos últimos `dias` + fila) ...
  def temas
    render json: Ramon::MemoriaTemas.consulta(conta, dias: params[:dias].presence&.to_i || 60)
  end

  # ... e devolve o que entregou e as sugestões novas (idempotente pela chave).
  def registrar_temas
    resultado = Ramon::MemoriaTemas.registrar(conta, origem: 'rotina', entregues: lista(:entregues),
                                                     fila_add: lista(:fila_add), fila_remove: Array(params[:fila_remove]))
    render json: resultado.slice(:gravados, :removidos), status: :created
  rescue Ramon::MemoriaTemas::Erro => e
    render_erro(e.message)
  end

  # Rotina de quinta: carrosséis com "Virar post de blog" pedido e ainda sem rascunho no site.
  def blogs
    pecas = conta.pecas.blog_pendente.order(:blog_pedido_em)
    render json: { blogs: pecas.map { |p| p.slice(*CAMPOS_DO_BLOG).merge(blog_pedido_em: p.blog_pedido_em.iso8601) } }
  end

  # ... e devolve o link do PR (draft) do artigo.
  def blog
    peca = conta.pecas.find_by!(slug: params[:slug])
    url = params[:url].to_s.strip
    return render_erro('url deve ser um link http(s)') unless url.match?(%r{\Ahttps?://\S+\z})

    peca.with_lock do # Eduardo pode estar cancelando o pedido agora
      next render json: { error: 'O blog desta peça não foi pedido (ou foi cancelado).' }, status: :conflict if peca.blog_pedido_em.nil?

      peca.update!(blog_url: url, blog_feito_em: Time.current)
      head :no_content
    end
  end

  private

  # Carrossel/estático com horário: trava o slot e confere o limite de opções; nil = horário cheio.
  def criar_respeitando_limite(dados)
    slot = conta.conteudo_slots.find_by(id: dados[:slot_id]) if dados[:slot_id] && FORMATOS_COM_OPCAO.include?(params[:tipo])
    return Ramon::NovaPeca.criar(conta, dados_completos(dados)) unless slot

    slot.with_lock do
      Ramon::NovaPeca.criar(conta, dados_completos(dados)) if Ramon::Planner.aceita_opcao?(slot)
    end
  end

  def lista(chave)
    Array(params[chave]).map { |item| item.respond_to?(:to_unsafe_h) ? item.to_unsafe_h : item }
  end

  # de 00:00 a 23:59:59 em Brasília (sem `de`: hoje em Brasília)
  def janela
    zona = Time.find_zone(Ramon::GradeConteudo::FUSO)
    inicio = params[:de].present? ? Date.parse(params[:de]) : zona.today
    fim = params[:ate].present? ? Date.parse(params[:ate]) : inicio + 28.days
    zona.parse(inicio.to_s).beginning_of_day..zona.parse(fim.to_s).end_of_day
  end

  # ponytail: aceita_opcao? por horário (N+1, algumas consultas cada); a janela é curta (padrão 28 dias). Se pesar,
  # tirar do Ramon::Planner.periodo (vazio + peça + opcoes), como o planner_slots_livres do MCP.
  def slot_json(slot)
    slot.slice(:id, :inicio, :formato, :tema, :tese, :roteiro_aprovado, :gravado, :novidade)
        .merge(tem_roteiro: slot.roteiro.present?, aceita_opcao: FORMATOS_COM_OPCAO.include?(slot.formato) && Ramon::Planner.aceita_opcao?(slot))
  end

  def teses_json
    conta.conteudo_teses.ativas.map { |t| t.json.slice(:nome, :foco, :peso) }
  end

  def recentes_json
    quando = Peca::QUANDO_SQL
    conta.pecas.do_quadro.where.not(status: 'reprovado').where("#{quando} >= ?", 60.days.ago).order(Arel.sql("#{quando} DESC")).map do |p|
      { gancho: p.gancho, tese: p.tese, tipo: p.tipo, trial: p.trial, status: p.status, quando: p.quando.iso8601 }
    end
  end

  def render_erro(msg) = render(json: { error: msg }, status: :unprocessable_entity)

  def novidade? = ActiveModel::Type::Boolean.new.cast(params[:novidade]) == true

  # Pedido de criação de reel (decide pelo corpo; na peça já gravada vale Peca#reel?).
  def pedido_reel? = params[:tipo] == 'reel'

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

  def dados_da_peca
    params.to_unsafe_h.symbolize_keys.slice(*CAMPOS_DA_PECA).merge(slot_id: params[:slot_id].presence)
  end

  # Só aqui (peça nova) rodada/tipo/gancho e, fora do reel, conteudo são exigidos.
  def dados_completos(dados)
    dados = dados.merge(rodada: params.require(:rodada), tipo: params.require(:tipo), gancho: params.require(:gancho))
    pedido_reel? ? dados : dados.merge(conteudo: params.require(:conteudo).to_unsafe_h)
  end

  def verify_token
    secret = ENV.fetch('RAMON_CONTEUDO_TOKEN', nil)
    provided = request.headers['X-Conteudo-Token'].to_s
    return if secret.present? && provided.present? && ActiveSupport::SecurityUtils.secure_compare(provided, secret)

    head :unauthorized
  end
end
