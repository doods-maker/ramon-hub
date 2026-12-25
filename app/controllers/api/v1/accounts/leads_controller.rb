class Api::V1::Accounts::LeadsController < Api::V1::Accounts::BaseController
  include ParametroDeData

  ASSIGNMENT_KEYS = %w[sdr_id closer_id].freeze
  # O que a tela grava no jsonb do lead (checklists, sugestão de documento, NPS, simulador). O resto (zapsign, advbox,
  # colheita, temperatura, roteiro…) é de serviço: vindo do cliente, é descartado em silêncio, porque os checklists
  # devolvem o jsonb inteiro no PATCH.
  ATRIBUTOS_DA_TELA = %i[doc_status doc_anexos doc_sugestao colheita_status qualificacao_status nps ultima_simulacao].index_with { {} }.freeze

  before_action :current_account
  before_action :fetch_lead, except: [:index, :create, :for_conversation, :encaminhar_comercial]
  before_action :check_authorization

  def index
    @leads = filtered_leads
    # `limit` só vem do Ctrl+K (até 20, por relevância); sem ele a busca do Funil não muda.
    @leads = @leads.ordem_relevancia(params[:q]).limit(params[:limit].to_i.clamp(1, 20)) if params[:limit].present?
    @total_quadro = total_quadro if params[:limit].blank? && params[:contact_id].blank?
  end

  def show; end

  def create
    existing = duplicate_open_lead
    if existing
      render json: { error: 'DUPLICATE_LEAD', existing: existing.push_event_data }, status: :conflict
      return
    end

    attrs = gestor? ? permitted_params : permitted_params.except(*ASSIGNMENT_KEYS)
    @lead = Current.account.leads.create!(attrs)
  end

  def update
    ensure_assignment_permission!
    return if performed?

    @lead.update!(merged_params)
  end

  def destroy
    @lead.destroy!
    head :ok
  end

  # Portal do cliente: gera (ou reusa) o token e devolve a URL pública completa.
  def portal_link
    render json: { url: "#{ENV.fetch('FRONTEND_URL', '')}/portal/#{@lead.ensure_portal_token!}" }
  end

  # "Sugerir horários" da caixa de resposta: livres do Closer do lead; sem Closer ou sem vaga → vazio.
  def horarios_livres
    livres = Ramon::Agenda::Disponibilidade.livres_do_lead(@lead, fixar: false)
    render json: { horarios: livres.map(&:iso8601), texto: livres.empty? ? '' : Ramon::Agenda::Disponibilidade.texto(livres) }
  end

  # Retomada W4 sob demanda (Onda D): botão "Preparar retomada" do painel.
  # Resultado (nota RASCUNHO + tarefa) chega pelos broadcasts de sempre.
  # Inelegível → 422 com o motivo (reason) pro painel explicar, sem enfileirar.
  def follow_up_draft
    motivo = Ramon::Fluxos::Retomada.motivo(@lead)
    return render json: { error: 'FOLLOW_UP_NOT_ELIGIBLE', **motivo }, status: :unprocessable_entity if motivo

    Ramon::FollowUpDraftJob.perform_later(@lead.id)
    head :accepted
  end

  # Closer registra a reunião: qualificada ou não (base do prêmio do SDR);
  # vou_pensar=true marca à parte que o cliente vai pensar (Painel do time).
  def reuniao
    resultado = params[:resultado].to_s
    return render json: { error: 'RESULTADO_INVALIDO' }, status: :unprocessable_entity unless Lead::REUNIAO_RESULTADOS.include?(resultado)

    task = @lead.lead_tasks.open_tasks.find_by(id: params[:task_id], kind: 'meeting')
    @lead.registrar_reuniao!(resultado, Current.user, task: task, vou_pensar: ActiveModel::Type::Boolean.new.cast(params[:vou_pensar]))
    render :show
  end

  def for_conversation
    # o front manda o id do objeto de conversa da SPA, que é o display_id (por conta)
    conversation = conversa_visivel
    # readonly: só consulta (banner da conversa) — nunca cria nem adota lead.
    # Caixa com Portaria (setores do escritório) também nunca cria lead ao abrir:
    # lead lá só nasce pelo "Encaminhar ao comercial".
    readonly = params[:readonly] || conversation.inbox.portaria_enabled? || conversation.inbox.equipe? # Equipe: nunca lead
    @lead = readonly ? find_readonly_lead_for(conversation) : find_or_create_lead_for(conversation)
    return head :no_content if @lead.nil?

    authorize(@lead, :show?)
  end

  # Portaria: a Recepção manda um lead orgânico pro comercial — time Comercial + lead no funil.
  def encaminhar_comercial
    conversation = conversa_visivel
    conversation.update!(team: Current.account.teams.find_by!(name: 'comercial'))
    @lead = find_or_create_lead_for(conversation)
    # quem chega sem anúncio presume-se indicado (glossário: Indicação); não pisa em canal já derivado
    @lead.update!(channel: 'indicacao') if @lead.channel == 'outro'
    authorize(@lead, :show?)
    render :for_conversation
  end

  private

  # Ação de um lead autoriza pelo registro (LeadPolicy: visibilidade, Closer da reunião); lista e criar, pela classe.
  def check_authorization
    super(@lead)
  end

  # Só a conversa que a pessoa vê (ConversationPolicy): nem abre, nem cria, nem adota lead nas outras.
  def conversa_visivel = Current.account.conversations.find_by!(display_id: params[:conversation_id]).tap { |conversa| authorize(conversa, :show?) }

  def find_readonly_lead_for(conversation)
    lead = Current.account.leads.find_by(conversation_id: conversation.id)
    return lead if lead
    return if conversation.contact_id.blank?

    Current.account.leads.open.find_by(contact_id: conversation.contact_id)
  end

  def find_or_create_lead_for(conversation)
    lead = Current.account.leads.find_by(conversation_id: conversation.id)
    return lead if lead

    lead = find_lead_for_contact(conversation)
    return lead if lead

    create_lead_for(conversation)
  end

  def find_lead_for_contact(conversation)
    return if conversation.contact_id.blank?

    lead = Current.account.leads.open.find_by(contact_id: conversation.contact_id)
    return if lead.blank?

    lead.update!(conversation_id: conversation.id) if lead.conversation_id != conversation.id
    lead
  end

  # Dedup por telefone na criação manual: o front resolve o contato pelo
  # telefone antes do create, então mesmo telefone == mesmo contact_id.
  # `force` presente = usuário confirmou "criar mesmo assim" após o 409.
  def duplicate_open_lead
    return if params[:force].present? || permitted_params[:contact_id].blank?

    Current.account.leads.open.find_by(contact_id: permitted_params[:contact_id])
  end

  def fetch_lead
    @lead = Current.account.leads.find(params[:id])
  end

  def filtered_leads
    # includes mata o N+1 do índice do Kanban: o partial toca 7 belongs_to +
    # lead_triages (latest_triage) + thesis_items (docs_counts) por lead. Sem
    # isto, board de N leads = ~10N SELECTs.
    leads = base_do_quadro
            .includes(:lead_stage, { thesis: :thesis_items }, :sdr, :closer, :contact, :lead_triages, :lead_tasks, { conversation: :inbox })
    leads = apply_equality_filters(leads)
    leads = leads.where('sdr_id = :a OR closer_id = :a', a: params[:agent_id]) if params[:agent_id].present?
    leads = apply_cadence_filters(apply_period_filters(leads))
    leads = search_leads(leads, params[:q]) if params[:q].present?
    leads
  end

  # O que a pessoa pode ver no quadro, antes de qualquer filtro. Caso de cálculo só aparece nas visões por pessoa
  # (Cálculos, gaveta, Linha da Vida).
  def base_do_quadro
    leads = policy_scope(Current.account.leads)
    params[:contact_id].blank? ? leads.funil : leads
  end

  # "N de M" do Funil (FU-03): M = a base do quadro sem os filtros, no mesmo universo do N: filtro que fura a janela
  # dos 90 dias (busca, etapa, fila, closed_all, won_since) conta o M também sem ela.
  def total_quadro
    Ramon::LeadRadar.closed_window(Current.account, base_do_quadro, sem_janela: sem_janela?).count
  end

  def sem_janela? = Ramon::LeadRadar.janela_dispensada?(params)

  def apply_equality_filters(leads)
    return leads.none if params[:priority].present? && Lead.priorities.exclude?(params[:priority])

    %i[priority lead_stage_id source channel contact_id].each do |key|
      leads = leads.where(key => params[key]) if params[key].present?
    end
    leads
  end

  def apply_period_filters(leads)
    leads = leads.where(created_at: data_do_parametro(:created_after).beginning_of_day..) if params[:created_after].present?
    leads = leads.where(created_at: ..data_do_parametro(:created_before).end_of_day) if params[:created_before].present?
    Ramon::LeadRadar.closed_window(Current.account, leads, sem_janela: sem_janela?)
  end

  def apply_cadence_filters(leads)
    leads = Ramon::FilasDoFunil.new(account: Current.account, user: Current.user, leads: base_do_quadro).filtrar(leads, params[:fila])
    leads = Ramon::Cadencia.parados(leads) if params[:stalled].present?
    leads = leads.where.not(id: Current.account.lead_tasks.open_tasks.select(:lead_id)) if params[:no_open_task].present?
    Ramon::LeadRadar.kpi_filters(Current.account, leads, params)
  end

  # Papéis (playbook §13): só o gestor troca SDR/Closer — o normal é a atribuição automática.
  def ensure_assignment_permission!
    return if gestor?
    return if ASSIGNMENT_KEYS.none? { |key| permitted_params.key?(key) && permitted_params[key].to_s != @lead[key].to_s }

    render json: { error: 'ASSIGNMENT_FORBIDDEN' }, status: :forbidden
  end

  def gestor? = Current.account_user&.administrator?

  # Telefone é gravado em E.164 (+5548998123456): "(48) 99812-3456" só casa
  # pelos dígitos. Com 8+ dígitos a busca também compara só os números.
  def search_leads(leads, query)
    conditions = ['leads.name ILIKE :q', 'contacts.name ILIKE :q', 'contacts.phone_number ILIKE :q']
    digits = query.to_s.delete('^0-9')
    conditions << 'contacts.phone_number LIKE :digits' if digits.length >= 8
    leads.left_joins(:contact).where(conditions.join(' OR '), q: "%#{query}%", digits: "%#{digits}%")
  end

  def create_lead_for(conversation)
    Current.account.leads.create!(
      conversation: conversation,
      contact: conversation.contact,
      lead_stage: default_lead_stage,
      name: lead_name_for(conversation)
    )
  end

  def default_lead_stage
    Current.account.lead_stages.order(:position).first
  end

  def lead_name_for(conversation)
    contact = conversation.contact
    contact&.name.presence || contact&.phone_number.presence || contact&.identifier.presence || "Lead ##{conversation.display_id}"
  end

  def permitted_params
    params.permit(:name, :lead_stage_id, :priority, :thesis_id,
                  :contact_id, :conversation_id, :sdr_id, :closer_id,
                  :position, :lost_reason, :value, :source, :channel, :dcb_em, :benefit_monthly_value,
                  custom_attributes: ATRIBUTOS_DA_TELA)
  end

  # PATCH parcial de custom_attributes: o cliente pode mandar só a chave que
  # mudou (checklists) sem apagar as demais (colheita/advbox/zapsign) — o merge
  # da base atual acontece AQUI, não no cliente (que pode ter um record slim).
  def merged_params
    attrs = permitted_params.to_h
    attrs = mark_valor_manual(attrs) if attrs['value'].present?
    return attrs if attrs['custom_attributes'].nil?

    attrs.merge('custom_attributes' => @lead.custom_attributes.to_h.deep_merge(attrs['custom_attributes'].to_h))
  end

  # Onda 3 (LeadValorEstimado): PATCH com :value é mão humana editando
  # o campo — grava a flag de origem manual pro before_save nunca mais pisar
  # nesse valor. Deep-merge aqui (não substitui) pra não apagar custom_attributes
  # que o cliente tenha mandado junto no mesmo PATCH.
  def mark_valor_manual(attrs)
    flag = { 'valor_estimado' => { 'origem' => 'manual', 'em' => Time.zone.now.iso8601 } }
    attrs.merge('custom_attributes' => (attrs['custom_attributes'] || {}).to_h.deep_merge(flag))
  end
end
