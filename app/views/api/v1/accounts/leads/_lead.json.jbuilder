json.id lead.id
json.name lead.name
json.lead_stage_id lead.lead_stage_id
json.priority lead.priority
json.thesis_id lead.thesis_id
json.contact_id lead.contact_id
json.conversation_id lead.conversation_id
json.sdr_id lead.sdr_id
json.closer_id lead.closer_id
json.position lead.position
json.lost_reason lead.lost_reason
# slim = índice do Kanban: o card não lê custom_attributes (colheita/advbox/
# zapsign) e o jsonb inteiro × N leads incha o payload — a gaveta busca o show.
# O resumo_ia só vai para quem vê a conversa do lead (LeadResumoIa#custom_attributes_para).
unless local_assigns[:slim]
  json.custom_attributes lead.custom_attributes_para(user: Current.user, account: Current.account, account_user: Current.account_user)
end
# Retomadas (cadência de follow-up): escalares presentes TAMBÉM no slim — o
# badge do card precisa deles sem carregar o jsonb inteiro.
json.follow_up_count lead.custom_attributes&.dig('follow_up', 'tentativas').to_i
json.follow_up_last_at lead.custom_attributes&.dig('follow_up', 'ultima_em')
# Checklist de documentos: escalares presentes TAMBÉM no slim — o badge do
# card precisa deles sem carregar o jsonb inteiro.
docs = lead.docs_counts
json.docs_received docs[:received]
json.docs_total docs[:total]
# Chip "Aguardando: …" (slim TAMBÉM): documentos que o cliente ainda deve, gravados pela peça `pendencias`.
json.pendencias_docs Array(lead.custom_attributes&.dig('pendencias_docs'))
# Chip "IA: …" do card (slim TAMBÉM): última ação automática viva das últimas 24h — a query é por lead
# (o índice passa `funil_acoes` já agrupado: 1 query, sem N+1).
json.funil_acao(local_assigns[:funil_acoes] ? local_assigns[:funil_acoes][lead.id] : FunilAcao.chip(lead))
# Chip de temperatura do card (slim TAMBÉM): só o nível gravado pela peça `temperatura`.
json.temperatura lead.custom_attributes&.dig('temperatura', 'nivel')
# SLA de 1ª resposta (slim TAMBÉM: o timer do card precisa dele no índice).
if (sla = lead.sla_info)
  json.sla do
    json.due_at sla[:due_at]
    json.replied_at sla[:replied_at]
    json.minutes sla[:minutes]
  end
else
  json.sla nil
end

json.value lead.value
json.source lead.source
json.channel lead.channel

json.stage_entered_at lead.stage_entered_at
# "Lead desde …" do painel: só fora do índice slim do Kanban (a gaveta busca o show)
json.created_at lead.created_at unless local_assigns[:slim]
json.won_at lead.won_at
json.lost_at lead.lost_at
# Operação SDR+Closer (reunião qualificada + contrato limpo) — mesmo shape do broadcast.
json.merge! lead.comercial_event_data
# Contrato apto: os botões do painel (validar/devolver) só para quem pode; fora do slim (depende de quem pede).
json.apto_pode_validar Ramon::ContratoApto.pode_validar?(lead, Current.user) unless local_assigns[:slim]
json.dcb_em lead.dcb_em
json.benefit_monthly_value lead.benefit_monthly_value
json.stalled lead.stalled?
json.open_tasks_count lead.open_tasks_count
next_task = lead.next_open_task
json.next_task_due_at next_task&.due_at
json.next_task_title next_task&.title
json.next_task_kind next_task&.kind

json.stage_name lead.lead_stage&.name
json.stage_color lead.lead_stage&.color
json.thesis_name lead.thesis&.name
# arrastar para Fechado pula Documentos? (pede o motivo no funil — helpers/stage.js pulaDocumentos)
json.thesis_passa_documentos lead.thesis&.passa_documentos == true
# pré-preenche o honorário contratual da Liquidação (continua editável)
json.thesis_honorario_percentual lead.thesis&.honorario_percentual
json.sdr_name lead.sdr&.name
json.closer_name lead.closer&.name

json.contact_name lead.contact&.name
json.contact_phone lead.contact&.phone_number
json.contact_email lead.contact&.email
json.contact_cpf lead.contact&.cpf
# Link "Painel do cliente" no painel do lead: casa pelo CPF do contato (só fora do
# índice slim — 1 consulta por lead aberto, não por card do Kanban).
json.portal_cliente_id PortalCliente.where(account_id: lead.account_id).from_cpf(lead.contact&.cpf)&.id unless local_assigns[:slim]
json.contact_data_nascimento lead.contact&.data_nascimento
json.contact_sexo lead.contact&.sexo
json.contact_consent_marketing lead.contact&.custom_attributes&.dig('consent_marketing')

if lead.latest_triage
  json.latest_triage do
    json.id lead.latest_triage.id
    json.status lead.latest_triage.status
    json.viability lead.latest_triage.viability
  end
else
  json.latest_triage nil
end
