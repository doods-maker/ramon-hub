# IA-10: Histórico → Automações. As execuções de TODOS os fluxos da conta (as por fluxo ficam em
# ramon_fluxo_execucoes), sem ensaios: "o que o hub fez sozinho hoje com o lead X?" e "o que falhou?".
# Filtros: status, fluxo_id, periodo (24h|hoje|7d|30d, pela última atividade, como o "Falharam 24h" da lista)
# e antes_de (id da última linha da tela) para carregar mais.
class Api::V1::Accounts::RamonAutomacoesExecucoesController < Api::V1::Accounts::BaseController
  LIMITE = 100
  PERIODOS = {
    '24h' => -> { 24.hours.ago.. },
    'hoje' => -> { Time.find_zone!(Ramon::CockpitMetrics::TIME_ZONE).now.beginning_of_day.. },
    '7d' => -> { 7.days.ago.. },
    '30d' => -> { 30.days.ago.. }
  }.freeze

  before_action { authorize(:ramon_fluxo, :gerenciar?) }

  def index
    execucoes = escopo.includes(:versao, :alvo, :fluxo).order(created_at: :desc, id: :desc).limit(LIMITE).to_a
    render json: {
      payload: execucoes.map { |execucao| execucao.resumo_json.merge(fluxo_nome: execucao.fluxo.nome) },
      # os do sistema não rodam pelo motor (B3): ficam fora do filtro
      fluxos: Current.account.fluxos.where.not(origem: 'sistema').order(:nome).map { |fluxo| { id: fluxo.id, nome: fluxo.nome } },
      mais: execucoes.size == LIMITE
    }
  end

  private

  # pelo fluxo_id (índice fluxo_id + created_at); a tabela não tem índice de conta
  def escopo
    execucoes = FluxoExecucao.where(fluxo_id: Current.account.fluxos.select(:id), ensaio: false)
    execucoes = execucoes.where(params.permit(:status, :fluxo_id).compact_blank.to_h)
    execucoes = execucoes.where(updated_at: PERIODOS[params[:periodo]].call) if PERIODOS.key?(params[:periodo])
    params[:antes_de].present? ? execucoes.where(id: ...params[:antes_de].to_i) : execucoes
  end
end
