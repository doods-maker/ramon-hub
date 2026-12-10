# Visão geral da área Inteligência (I-VG1–3): junta o que o hub já grava —
# views bi_ia (rascunhos, 1ª resposta, transferências), sugestões pendentes da
# IA e a trilha do agente Claude. Leitura pura. Vigia, Ferramentas 24h e Base
# de conhecimento a tela busca nos endpoints que já existem (ramon_watchdog,
# captain_tool_runs, captain/assistants/stats) — este não toca Captain::* e
# roda igual no CI FOSS.
class Api::V1::Accounts::RamonInteligenciaController < Api::V1::Accounts::BaseController
  TETO_AGENTE = AgenteExecucao::TETO_DIA

  SQL_RASCUNHOS = <<~SQL.squish.freeze
    SELECT desfecho, COUNT(*) AS total FROM bi_ia_rascunhos
    WHERE account_id = ? AND criado_em >= ? AND criado_em < ? AND conversation_id IN (:visiveis) GROUP BY desfecho
  SQL
  # Mediana, não média: uma conversa que chegou de madrugada não distorce.
  SQL_RESPOSTA = <<~SQL.squish.freeze
    SELECT com_ia, COUNT(*) AS conversas,
           percentile_cont(0.5) WITHIN GROUP (ORDER BY minutos_primeira_resposta) AS mediana
    FROM bi_ia_conversas
    WHERE account_id = ? AND iniciada_em >= ? AND iniciada_em < ? AND conversation_id IN (:visiveis)
      AND minutos_primeira_resposta IS NOT NULL
    GROUP BY com_ia
  SQL
  SQL_TRANSFERENCIAS = <<~SQL.squish.freeze
    SELECT conversation_id FROM bi_ia_conversas
    WHERE account_id = ? AND iniciada_em >= ? AND iniciada_em < ? AND conversation_id IN (:visiveis) AND handoffs > 0
    ORDER BY iniciada_em DESC
  SQL
  # I-X6: a última rodada concluída do caderno de provas, por assistente (SQL: ramon_ia_rodadas é do enterprise).
  SQL_CADERNO = <<~SQL.squish.freeze
    SELECT DISTINCT ON (r.assistant_id) r.assistant_id, a.name, r.passou, r.total,
           EXTRACT(EPOCH FROM r.created_at)::bigint AS em
    FROM ramon_ia_rodadas r JOIN captain_assistants a ON a.id = r.assistant_id
    WHERE r.account_id = ? AND r.status = 'concluida'
    ORDER BY r.assistant_id, r.created_at DESC
  SQL

  before_action :current_account
  before_action :check_authorization

  # IA-09: ?periodo=hoje|7d|30d|mes (padrão 30d) recorta rascunhos, 1ª resposta e transferências; `anterior` traz
  # os mesmos números um passo atrás, para a variação. Aprovações, agente (hoje) e caderno não têm período.
  def show
    render json: {
      periodo: periodo, rascunhos: rascunhos(atual), primeira_resposta: primeira_resposta(atual),
      transferencias: transferencias, aprovacoes: aprovacoes, agente: agente, caderno: caderno, anterior: anterior
    }
  end

  private

  # Mesmas permissões do Centro de Comando e do Vigia (admin + agent).
  def check_authorization
    authorize(:ramon_dashboard, :show?)
  end

  def periodo = @periodo ||= Ramon::Periodo.chave(params[:periodo], padrao: '30d')

  def atual = Ramon::Periodo.intervalo(periodo)

  def anterior
    faixa = Ramon::Periodo.anterior(periodo)
    { inicio: faixa.begin.iso8601, fim: faixa.end.iso8601, rascunhos: rascunhos(faixa),
      primeira_resposta: primeira_resposta(faixa), transferencias: ids_transferidas(faixa).size }
  end

  # :visiveis = as conversas que a pessoa vê (Ramon::ConversasVisiveis): rascunhos, 1ª resposta e transferências
  # contam só o que ela enxerga, como a lista dos rascunhos (IA-08).
  def linhas(sql, *binds)
    texto = ActiveRecord::Base.sanitize_sql_array([sql, *binds]).sub(':visiveis') { Ramon::ConversasVisiveis.sql }
    ActiveRecord::Base.connection.select_all(texto).to_a
  end

  # desfecho => quantos: igual, editado, descartado, sem_resposta, pendente.
  def rascunhos(faixa)
    linhas(SQL_RASCUNHOS, Current.account.id, faixa.begin, faixa.end).to_h { |linha| [linha['desfecho'], linha['total'].to_i] }
  end

  def primeira_resposta(faixa)
    linhas(SQL_RESPOSTA, Current.account.id, faixa.begin, faixa.end).to_h do |linha|
      [linha['com_ia'] ? 'com_ia' : 'sem_ia', { conversas: linha['conversas'].to_i, mediana_min: linha['mediana'].to_f.round(1) }]
    end
  end

  # handoffs é 0/1 por conversa (bi_ia_conversas); a tela linka as 5 mais novas.
  def ids_transferidas(faixa) = linhas(SQL_TRANSFERENCIAS, Current.account.id, faixa.begin, faixa.end).pluck('conversation_id')

  def transferencias
    ids = ids_transferidas(atual)
    { total: ids.size, conversas: Current.account.conversations.where(id: ids.first(5)).order(id: :desc).pluck(:display_id) }
  end

  # Tipo = a ação em sistema (zapsign, advbox, reuniao, perdido) ou o kind (draft, move_stage, alert).
  def aprovacoes
    pendentes = Current.account.copilot_suggestions.pending
    { sugestoes: pendentes.count, sugestoes_por_tipo: pendentes.group(Arel.sql("COALESCE(payload->>'acao', kind)")).count }
  end

  # "Hoje" no fuso de Brasília — o servidor roda em UTC.
  def agente
    execucoes = Current.account.agente_execucoes
    hoje = execucoes.de_hoje
    {
      hoje: hoje.consumiu_cota.count, teto: TETO_AGENTE, problemas_hoje: hoje.where.not(status: 'ok').count,
      ultima_em: execucoes.maximum(:created_at)
    }
  end

  def caderno
    linhas(SQL_CADERNO, Current.account.id).map do |linha|
      { assistant_id: linha['assistant_id'].to_i, nome: linha['name'], passou: linha['passou'].to_i,
        total: linha['total'].to_i, em: linha['em'].to_i }
    end
  end
end
