# Remover etapa do funil: as regras que recusam e a fusão. O mesmo caminho para a
# tela (LeadStagesController#destroy) e para os comandos de operação na VPS.
#
#   erro(stage, destino_id)        → String com o motivo da recusa, ou nil (pode remover)
#   fluxos_que_usam(stage)         → nomes dos fluxos executáveis da conta que citam a etapa
#   remover!(stage, destino, user) → enfileira o StageMergeJob (não revalida: chame `erro` antes)
module Ramon::RemoverEtapa
  module_function

  # Ordem: quiz → fluxos → destino obrigatório → destino ≠ própria → última etapa → destino da mesma conta.
  def erro(stage, destino_id)
    return 'etapa usada pelas automações (quiz) — não pode ser removida' if stage.automacao?

    fluxos = fluxos_que_usam(stage)
    return "Etapa usada por automação ativa: #{fluxos.join(', ')}. Edite esses fluxos antes de remover." if fluxos.any?
    return 'destino obrigatório' if destino_id.blank?
    return 'destino não pode ser a própria etapa' if destino_id.to_s == stage.id.to_s
    return 'não é possível remover a última etapa' if stage.account.lead_stages.count <= 1

    'etapa destino inválida' unless stage.account.lead_stages.exists?(id: destino_id)
  end

  # Só o grafo publicado de Fluxo.executaveis: rascunho, inativo e do sistema não rodam.
  # ponytail: lê todos os grafos publicados da conta (dezenas); indexar se passar de centenas.
  def fluxos_que_usam(stage)
    stage.account.fluxos.executaveis.includes(:versao_publicada)
         .select { |fluxo| usa?(fluxo.versao_publicada.grafo, stage.id, stage.name) }
         .map(&:nome).uniq.sort_by { |nome| Ramon::Fluxos::Condicao.normal(nome) }
  end

  # Mover N leads é trabalho de fundo (com centenas, travava o request);
  # a etapa some do config na hora e os cards migram via broadcast.
  def remover!(stage, destino, user)
    Ramon::StageMergeJob.perform_later(stage.id, destino.id, user&.id)
  end

  # Onde um grafo cita a etapa: filtros do gatilho, passo mover_etapa e as decisões
  # Se/Escolha (campo 'etapa' compara o NOME, como o editor grava; 'etapa_id' o id).
  def usa?(grafo, id, nome)
    Ramon::Fluxos::Grafo.new(grafo).nos.any? { |passo| no_usa?(passo, id.to_s, nome) }
  end

  def no_usa?(passo, id, nome)
    config = passo['config'] || {}
    case passo['tipo']
    when 'gatilho' then gatilho_usa?(config, id)
    when 'mover_etapa' then config['etapa_id'].to_s == id
    when 'se' then condicoes_usam?(config, id, nome)
    when 'escolha' then cita?(config['campo'], valores_da_escolha(config), id, nome)
    else false
    end
  end

  def gatilho_usa?(config, id)
    %w[de_etapa_ids para_etapa_ids etapa_ids].any? { |k| Array(config[k]).map(&:to_s).include?(id) }
  end

  def condicoes_usam?(config, id, nome)
    Array(config['condicoes']).any? { |c| cita?(c['campo'], [c['valor']], id, nome) }
  end

  def valores_da_escolha(config) = Array(config['casos']).flat_map { |c| Array(c['valores']) }

  def cita?(campo, valores, id, nome)
    case campo
    when 'etapa' then valores.any? { |v| Ramon::Fluxos::Condicao.normal(v) == Ramon::Fluxos::Condicao.normal(nome) }
    when 'etapa_id' then valores.any? { |v| v.to_s == id }
    else false
    end
  end
end
