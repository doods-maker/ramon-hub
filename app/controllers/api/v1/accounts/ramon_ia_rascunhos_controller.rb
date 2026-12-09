# IA-08: os rascunhos da IA que o humano editou ou descartou, para o erro virar correção (caso de teste, FAQ)
# sem caçar conversa no inbox. Leitura pura sobre a view bi_ia_rascunhos (D8); ?desfecho=editado|descartado e
# ?periodo=hoje|7d|30d|mes, o mesmo período da Visão geral.
class Api::V1::Accounts::RamonIaRascunhosController < Api::V1::Accounts::BaseController
  LIMITE = 50
  DESFECHOS = %w[editado descartado].freeze
  SQL = <<~SQL.squish.freeze
    SELECT r.nota_id, r.desfecho, EXTRACT(EPOCH FROM r.criado_em)::bigint AS criado_em, r.conversation_id,
           n.sender_id AS assistant_id, n.content AS rascunho, e.content AS enviada,
           (SELECT i.content FROM messages i WHERE i.conversation_id = r.conversation_id AND i.message_type = 0
              AND i.created_at < r.criado_em ORDER BY i.created_at DESC LIMIT 1) AS fala_cliente
    FROM bi_ia_rascunhos r
    JOIN messages n ON n.id = r.nota_id
    LEFT JOIN messages e ON e.id = r.mensagem_id
    WHERE r.account_id = ? AND r.criado_em >= ? AND r.criado_em < ? AND r.desfecho IN (?)
    ORDER BY r.criado_em DESC LIMIT ?
  SQL

  before_action :current_account
  before_action :check_authorization

  def index
    conversas = visiveis.where(id: linhas.map { |linha| linha['conversation_id'].to_i }).includes(:contact).index_by(&:id)
    render json: { items: linhas.filter_map { |linha| item(linha, conversas[linha['conversation_id'].to_i]) } }
  end

  private

  def linhas
    @linhas ||= begin
      faixa = Ramon::Periodo.new(params[:periodo].to_s).atual
      sql = ActiveRecord::Base.sanitize_sql_array([SQL, Current.account.id, faixa.begin, faixa.end, desfechos, LIMITE])
      ActiveRecord::Base.connection.select_all(sql).to_a
    end
  end

  # Mesmas permissões da Visão geral (admin + agent).
  def check_authorization
    authorize(:ramon_dashboard, :show?)
  end

  def desfechos = DESFECHOS.include?(params[:desfecho]) ? [params[:desfecho]] : DESFECHOS

  # ponytail: o filtro de quem vê vem depois do LIMITE; o agente pode ver menos de 50. SQL com a lista se incomodar.
  def visiveis = Conversations::PermissionFilterService.new(Current.account.conversations, Current.user, Current.account).perform

  def item(linha, conversa)
    return unless conversa

    {
      nota_id: linha['nota_id'].to_i, desfecho: linha['desfecho'], criado_em: linha['criado_em'].to_i,
      conversa_display_id: conversa.display_id, contato_nome: conversa.contact&.name, assistant_id: linha['assistant_id'].to_i,
      rascunho: linha['rascunho'].to_s.delete_prefix(Ramon::RascunhoCarimbo::PREFIXO).strip,
      enviada: linha['enviada'], fala_cliente: linha['fala_cliente']
    }
  end
end
