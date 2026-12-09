# O que um passo enxerga: o alvo (lead/conversa) recarregado a cada passo + variáveis
# da execução. `dados` alimenta condições e o `{chave}` dos textos.
class Ramon::Fluxos::Contexto
  # o que o gatilho traz e vira variável: {texto} da mensagem, {quando} da reunião,
  # {regra} do evento do ADVBOX, {documento} do anexo casado com o checklist;
  # B4.1: os textos prontos da reunião ({evento}, {titulo}, {titulo_tarefa}, {resumo}, {resumo_antes}, {primeiro_nome});
  # B4.5: {hoje} (dd/mm/aaaa, a data que o código do ADVBOX escreve)
  DO_GATILHO = %w[texto quando regra documento evento titulo titulo_tarefa resumo resumo_antes primeiro_nome hoje].freeze

  # chaves que o próprio hub monta em `dados`: preencher_campo recusa (o campo nunca apareceria)
  RESERVADAS = (DO_GATILHO + %w[nome nome_completo telefone responsavel responsavel_id etapa etapa_id tese tese_id origem canal
                                valor prioridade caixa caixa_id status etiquetas documentos_completos documentos_faltantes
                                resposta_ia reuniao_de_pe horario_passou primeira_resposta sla_minutos escalada_minutos tentativa dias_parado]).freeze

  # O que pode sair no push (ntfy.sh é público): lista fechada, sem dado pessoal. Fora dela — {texto} (mensagem do
  # cliente), {resposta_ia}, {responsavel}, {titulo}, campos livres — sai o marcador; nome vira a tese; telefone some.
  # tese, etapa, origem e caixa são texto de cadastro da conta (não do lead).
  NO_PUSH = %w[tese etapa prioridade origem canal caixa status quando hoje regra evento sla_minutos escalada_minutos tentativa dias_parado
               documentos_completos reuniao_de_pe horario_passou primeira_resposta].freeze
  # {texto} depende do gatilho: no evento do ADVBOX é o nome da etapa/tarefa de lá ("SENTENCA PROFERIDA"), que o código
  # também manda (Ramon::AdvboxEventRegras#marco); nos demais é a mensagem do cliente.
  NO_PUSH_DO_GATILHO = { 'evento_advbox' => %w[texto] }.freeze
  FORA_DO_PUSH = '(ver no hub)'.freeze

  attr_reader :execucao

  def initialize(execucao)
    @execucao = execucao
  end

  def lead = @lead ||= execucao.lead

  def conversa = @conversa ||= execucao.conversa

  def ensaio? = execucao.ensaio

  # campos livres primeiro: um campo chamado "nome" nunca pisa no nome do lead
  def dados
    @dados ||= campos_livres.merge(dados_lead, dados_funil, dados_conversa, dados_docs, dados_reuniao, dados_sla, dados_retomada, dados_gatilho,
                                   execucao.contexto['vars'] || {})
  end

  def interpolar(texto, valores = dados)
    texto.to_s.gsub(/\{(\w+)\}/) { valores.key?(Regexp.last_match(1)) ? valores[Regexp.last_match(1)].to_s : Regexp.last_match(0) }
  end

  # Push vai pro ntfy.sh (servidor público): só as chaves de NO_PUSH saem como são; o nome do lead vira a tese
  # (Ramon::NtfyPushJob.rotulo). O sino do hub segue com `interpolar` (tudo).
  def interpolar_push(texto)
    rotulo = Ramon::NtfyPushJob.rotulo(lead)
    livres = NO_PUSH + NO_PUSH_DO_GATILHO.fetch(execucao.fluxo&.gatilho_tipo, [])
    seguros = dados.to_h { |chave, valor| [chave, livres.include?(chave) ? valor : FORA_DO_PUSH] }
    interpolar(texto, seguros.merge('nome' => rotulo, 'nome_completo' => rotulo, 'primeiro_nome' => rotulo, 'telefone' => ''))
  end

  # Valor cru que o gatilho trouxe (ids e horários que não viram texto: inicio, quem_marcou_id, tarefa_ids, lead_id).
  def gatilho(chave) = execucao.contexto.dig('gatilho', chave)

  # Horário da reunião (B4.1): o 'inicio' que o gatilho mandou; sem ele ("Testar com um lead…", Rodar na mão),
  # a próxima reunião aberta do lead.
  def reuniao_em
    return @reuniao_em if defined?(@reuniao_em)

    iso = gatilho('inicio')
    @reuniao_em = iso.present? ? Time.zone.parse(iso) : proxima_reuniao
  end

  # Quem marcou/remarcou/cancelou (o usuário do painel; legado = ninguém) — dono da tarefa e da atividade, como no código.
  def quem_marcou
    id = gatilho('quem_marcou_id')
    return if id.blank? || lead.nil?

    lead.account.users.find_by(id: id)
  end

  private

  def contato = lead&.contact || conversa&.contact

  # locais (l, c, r): `&.` repetido na mesma variável conta 1 vez só na complexidade do Rubocop
  def dados_lead
    l = lead
    c = contato
    r = l&.closer || l&.sdr
    nome = c&.name.presence || l&.name
    {
      'nome' => nome.to_s.split.first, 'nome_completo' => nome, 'telefone' => c&.phone_number,
      'responsavel' => r&.name, 'responsavel_id' => r&.id
    }
  end

  def dados_funil
    l = lead
    {
      'etapa' => l&.lead_stage&.name, 'etapa_id' => l&.lead_stage_id,
      'tese' => l&.thesis&.name, 'tese_id' => l&.thesis_id,
      'origem' => l&.source, 'canal' => l&.channel, 'valor' => l&.value&.to_f,
      'prioridade' => Ramon::PrioridadeUnica.rotulo((l || conversa)&.priority)
    }
  end

  def dados_conversa
    {
      'caixa' => conversa&.inbox&.name, 'caixa_id' => conversa&.inbox_id,
      'status' => conversa&.status, 'etiquetas' => conversa ? conversa.label_list.to_a : []
    }
  end

  # B4.2: SLA da 1ª resposta — as mesmas regras do código (Ramon::FirstResponseSlaJob, Ramon::Cadencia.sla_minutes).
  # GL-17: {escalada_minutos} = max(60, SLA + 15), a espera de prazo 'escalada_caixa'.
  def dados_sla
    c = conversa
    return { 'primeira_resposta' => nil, 'sla_minutos' => nil, 'escalada_minutos' => nil } if c&.inbox.nil?

    sla = Ramon::Cadencia.sla_minutes(c.inbox)
    { 'primeira_resposta' => c.first_reply_created_at.present? ? 'sim' : 'nao', 'sla_minutos' => sla,
      'escalada_minutos' => Ramon::Cadencia.escalada_minutes(sla) }
  end

  # B4.3: {tentativa} = a próxima retomada do lead (as contadas + 1; o passo Registrar a retomada devolve, em vars, o nº que
  # gravou) e {dias_parado} = dias na etapa — as mesmas contas do código (Ramon::Fluxos::Retomada).
  def dados_retomada
    l = lead
    return {} if l.nil?

    { 'tentativa' => Ramon::Fluxos::Retomada.tentativa(l), 'dias_parado' => Ramon::Fluxos::Retomada.dias_parado(l) }
  end

  def dados_gatilho
    gatilho = execucao.contexto['gatilho'] || {}
    DO_GATILHO.index_with { |chave| gatilho[chave] }
  end

  # {reuniao_de_pe}: a mesma regra do lembrete do código (Ramon::Fluxos::Reunioes.reuniao_aberta?), na hora do passo.
  # ponytail: 1 consulta por passo em fluxo de lead (a próxima reunião); cachear se virar gargalo.
  def dados_reuniao
    inicio = lead && reuniao_em
    return { 'reuniao_de_pe' => nil } unless inicio

    { 'reuniao_de_pe' => Ramon::Fluxos::Reunioes.reuniao_aberta?(lead, inicio) ? 'sim' : 'nao' }
  end

  def proxima_reuniao
    return if lead.nil?

    lead.lead_tasks.open_tasks.where(kind: 'meeting', due_at: Time.current..).minimum(:due_at)
  end

  # preencher_campo grava em custom_attributes['campos'] (Passos::Lead)
  def campos_livres
    campos = lead&.custom_attributes&.dig('campos')
    campos.is_a?(Hash) ? campos : {}
  end

  # Checklist da tese (LeadDocs): conta só o que a equipe confirmou ('recebido');
  # sugestão da IA (doc_sugestao) não conta. Sem checklist → nil ("igual sim" dá não).
  def dados_docs
    lista = lead&.doc_checklist || []
    faltam = lista.reject { |doc| doc[:status] == 'recebido' }
    completos = faltam.empty? ? 'sim' : 'nao'
    { 'documentos_completos' => (completos if lista.any?), 'documentos_faltantes' => faltam.pluck(:title).join(', ') }
  end
end
