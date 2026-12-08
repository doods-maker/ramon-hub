# Corpo da API da tela "Como a IA atende" (show e update devolvem o mesmo): catálogo + o que está salvo.
class Ramon::PerfilIa::Tela
  # Etapas onde a tela mostra a Logística (e a confirmação da reunião, que anda junto).
  ETAPAS_DA_LOGISTICA = [Ramon::EtapaAssinatura::PROPOSTA].freeze
  # Em que Etapa a linha da ação aparece na tela (citar_honorario aparece em duas).
  ETAPAS_DA_ACAO = {
    'fora_do_horario' => %w[fase-novo fase-documentos],
    'pedir_documentos' => %w[fase-qualificacao fase-documentos], 'desqualificar' => %w[fase-qualificacao],
    'mover_etapa' => %w[fase-qualificacao], 'marcar_reuniao' => %w[fase-qualificacao],
    'citar_honorario' => %w[fase-qualificacao fase-negociacao],
    'logistica' => ETAPAS_DA_LOGISTICA, 'contrato_zapsign' => %w[fase-negociacao]
  }.freeze

  def initialize(account)
    @account = account
  end

  def corpo
    { prontos: Ramon::PerfilIa::PRONTOS, inicial: Ramon::PerfilIa::INICIAL, acoes: acoes, gatilhos: gatilhos,
      etapas: etapas, conduzidas: conduzidas, padrao: Ramon::PerfilIa.cfg_salvo(@account, 'padrao') || Ramon::PerfilIa::INICIAL,
      teses: teses, caixas: caixas, limites: Ramon::IaLimites.corpo(@account), numeros: Ramon::PerfilIa::Numeros.todos(@account),
      assistente_id: assistente_global, avisos: Ramon::PerfilIa::Avisos.de(@account) }
  end

  # Caixas sem tese (a de tese segue a tese) que se configuram aqui: as com IA e as que têm perfil salvo sem IA
  # (o aviso "A IA não está conectada nesta caixa" precisa da linha).
  def self.caixas(account)
    account.inboxes.where(ramon_thesis_id: nil).order(:id)
           .select { |i| Ramon::PerfilIa.com_ia?(i) || Ramon::PerfilIa.cfg_salvo(account, 'caixas', i.id) }
  end

  private

  def acoes
    Ramon::PerfilIa::ACOES.map do |chave|
      { chave: chave, etapas: ETAPAS_DA_ACAO.fetch(chave), sem_nunca: Ramon::PerfilIa::SEM_NUNCA.include?(chave) }
    end
  end

  # so_documentos: a tela só mostra o gatilho nas etapas conduzidas.
  def gatilhos
    Ramon::PerfilIa::GATILHOS.map do |chave, g|
      { chave: chave, nome: g['nome'], pendente: g['texto'].nil?, so_documentos: Ramon::PerfilIa::Gatilhos::DOCUMENTOS.include?(chave) }
    end
  end

  def etapas
    @account.lead_stages.where(is_won: false, is_lost: false).map { |e| { chave: Ramon::PerfilIa.chave_da_etapa(e), nome: e.name } }
  end

  # Depois das abertas, fora da Trilha: a IA envia sozinha (Ramon::EtapaDeGanho::CONDUZIDAS). gatilhos_padrao = os ligados
  # enquanto o alvo não grava a lista da etapa (Ramon::PerfilIa#gatilhos), no lugar dos do perfil pronto.
  def conduzidas
    Ramon::EtapaDeGanho.conduzidas(@account).map do |e|
      { chave: Ramon::PerfilIa.chave_da_etapa(e), nome: e.name, gatilhos_padrao: Ramon::PerfilIa::Gatilhos::PADRAO_DOCUMENTOS }
    end
  end

  # "Testar este perfil" da tese: o assistente da caixa dela (ramon_thesis_id) ou, sem caixa com IA, o global.
  def teses
    @account.theses.map do |t|
      caixa = com_ia.find { |i| i.ramon_thesis_id == t.id }
      { id: t.id, nome: t.name, cfg: Ramon::PerfilIa.cfg_salvo(@account, 'teses', t.id),
        assistente_id: caixa ? caixa.captain_assistant.id : assistente_global }
    end
  end

  def assistente_global = com_ia.first&.captain_assistant&.id

  # Caixas com IA (captain_assistant, enterprise), na ordem: a 1ª é a do "Testar este perfil" do padrão e das teses.
  def com_ia = @com_ia ||= @account.inboxes.order(:id).select { |i| Ramon::PerfilIa.com_ia?(i) }

  def caixas
    self.class.caixas(@account).map do |i|
      { id: i.id, nome: i.name, cfg: Ramon::PerfilIa.cfg_salvo(@account, 'caixas', i.id), assistente_id: i.try(:captain_assistant)&.id }
    end
  end
end
