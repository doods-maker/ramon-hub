# Tipo "configuracao" do Registro de ações: as coisas configuradas (caixa, time e seus membros, macro, webhook, robô,
# automação) e a Account quando não é mudança da IA. Se a linha da Account é "ia" quem diz é o SQL do Perfil da IA,
# lido numa coluna `ia` (uma fonte só, ver Ramon::RegistroAcoes#resultado). Fica de fora o que não foi ação de uma
# pessoa: job mexendo na conta, estado interno do fork no settings, caixa ou time renomeados pelo sistema.
class Ramon::RegistroAcoes::Configuracao
  # modelo auditado → o que a frase da tela diz ("criou a caixa", "colocou X no time"); a tela recebe `objeto` pronto
  OBJETOS = { 'Inbox' => 'CAIXA', 'InboxMember' => 'CAIXA_MEMBRO', 'Team' => 'TIME', 'TeamMember' => 'TIME_MEMBRO',
              'Macro' => 'MACRO', 'Webhook' => 'WEBHOOK', 'AgentBot' => 'ROBO', 'AutomationRule' => 'AUTOMACAO' }.freeze
  MODELOS = (OBJETOS.keys + ['Account']).freeze
  # membro de caixa/time: a pessoa e onde (o removido só existe na trilha)
  MEMBRO = { 'InboxMember' => ['inbox_id', :caixa], 'TeamMember' => ['team_id', :time] }.freeze
  COLUNAS = %w[name locale domain support_email auto_resolve_duration].freeze
  # chaves do settings que são configuração (cada uma com rótulo em RAMON.REGISTRO.CAMPO); o resto é estado interno
  CHAVES = %w[auto_resolve_after auto_resolve_message auto_resolve_ignore_waiting auto_resolve_label audio_transcriptions
              reporting_timezone keep_pending_on_bot_failure captain_auto_resolve_mode captain_features
              funil_automatico ramon_caderno_noturno].freeze
  IA = Ramon::PerfilIa::Historico::SQL
  CHAVE_MUDOU = CHAVES.map { |k| "audits.audited_changes #> '{settings,0,#{k}}' IS DISTINCT FROM audits.audited_changes #> '{settings,1,#{k}}'" }
  CONTA = {
    'ia' => IA,
    'configuracao' => "NOT #{IA} AND audits.user_id IS NOT NULL " \
                      "AND (audits.audited_changes ?| array['#{COLUNAS.join("','")}'] OR #{CHAVE_MUDOU.join(' OR ')})"
  }.freeze
  # caixa e time sem pessoa (ex.: whatsapp/reauthorization_service renomeando): não é configuração de ninguém
  SEM_PESSOA = "audits.auditable_type IN ('Inbox', 'Team') AND audits.user_id IS NULL".freeze

  # Condição das linhas da Account que entram no tipo (sem tipo da conta: as dos dois).
  def self.sql_conta(tipo) = "((#{CONTA.fetch(tipo) { CONTA.values.join(') OR (') }}))"

  # nome: (campo, id) → o nome que a tela mostra (o do Registro, que já carregou os nomes da página)
  def initialize(account, nome)
    @historico = Ramon::PerfilIa::Historico.new(account)
    @nome = nome
  end

  def tipo(audit) = audit['ia'] ? 'ia' : 'configuracao'

  # No lugar de alvo e mudanças da Account (o settings inteiro não vai): o que mudou na IA, ou os campos mexidos.
  def extra(audit)
    tipo(audit) == 'ia' ? { ia: @historico.mudancas(audit) } : { campos: campos(audit) }
  end

  def alvo(audit, registro)
    mudancas = audit.audited_changes
    campo, chave = MEMBRO[audit.auditable_type]
    return { :nome => registro&.user&.name || @nome.call('user_id', mudancas['user_id']), chave => @nome.call(campo, mudancas[campo]) } if campo

    trilha = mudancas.values_at('name', 'url').map { |valor| Array(valor).last }
    { nome: [registro&.try(:name), registro&.try(:url), *trilha].find(&:present?) }
  end

  private

  # Mesma regra do SQL: chave ausente × null conta como mudança.
  def campos(audit)
    antes, depois = Ramon::PerfilIa::Historico.settings(audit)
    (audit.audited_changes.keys & COLUNAS) + CHAVES.select { |k| antes.key?(k) != depois.key?(k) || antes[k] != depois[k] }
  end
end
