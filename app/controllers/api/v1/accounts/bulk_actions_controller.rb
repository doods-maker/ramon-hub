class Api::V1::Accounts::BulkActionsController < Api::V1::Accounts::BaseController
  before_action :validate_assignment_targets, only: :create, if: -> { normalized_type == 'Conversation' }

  def create
    case normalized_type
    when 'Conversation'
      return head :forbidden if Ramon::Equipe.inclui_conversa?(@current_account, params[:ids]) # ramon: ADR 0011

      enqueue_conversation_job
      head :ok
    when 'Contact'
      check_authorization_for_contact_action
      enqueue_contact_job
      head :ok
    when 'Lead'
      render json: enqueue_lead_job
    else
      render json: { success: false }, status: :unprocessable_entity
    end
  end

  private

  def normalized_type
    params[:type].to_s.camelize
  end

  def validate_assignment_targets
    fields = conversation_params[:fields] || {}

    assignee_id = fields[:assignee_id]
    return render_could_not_create_error('Invalid assignee_id') if !assignee_id.nil? && !@current_account.users.exists?(id: assignee_id)

    team_id = fields[:team_id]
    # The dashboard sends 0 to remove the team assignment; accept '0' from form-encoded requests too.
    return if [nil, 0, '0'].include?(team_id) || @current_account.teams.exists?(id: team_id)

    render_could_not_create_error('Invalid team_id')
  end

  def enqueue_conversation_job
    ::BulkActionsJob.perform_later(
      account: @current_account,
      user: current_user,
      params: conversation_params
    )
  end

  def enqueue_contact_job
    Contacts::BulkActionJob.perform_later(
      @current_account.id,
      current_user.id,
      contact_params
    )
  end

  # Só os leads que a pessoa pode alterar (LeadPolicy). A resposta conta quem ficou de fora e por quê (FU-06):
  # visto mas sem permissão = de outro vendedor; fora do Scope (apagado ou de outra visão) = não encontrado.
  # .to_h: hash simples serializa no ActiveJob sem depender de Parameters.
  def enqueue_lead_job
    pedidos = Array(lead_params[:ids]).map(&:to_i).uniq
    vistos = policy_scope(@current_account.leads).where(id: pedidos).to_a
    ids = vistos.select { |lead| policy(lead).update? }.map(&:id)
    Ramon::LeadBulkActionJob.perform_later(@current_account.id, current_user.id, lead_params.to_h.merge('ids' => ids))
    contagem_do_lote(pedidos.size, vistos.size, ids.size)
  end

  def contagem_do_lote(pedidos, vistos, aceitos)
    { aceitos: aceitos, de_outro_vendedor: vistos - aceitos, nao_encontrados: pedidos - vistos }
  end

  def lead_params
    # Papéis (playbook §13): só o gestor troca o SDR e o Closer, inclusive em lote (FU-19).
    papeis = Current.account_user&.administrator? ? %i[sdr_id closer_id] : []
    params.permit(
      :triage,
      ids: [],
      fields: [:lead_stage_id, :lost_reason, *papeis],
      task: [:due_at, :title]
    )
  end

  def delete_contact_action?
    params[:action_name] == 'delete'
  end

  def check_authorization_for_contact_action
    authorize(Contact, :destroy?) if delete_contact_action?
  end

  def conversation_params
    # TODO: Align conversation payloads with the `{ action_name, action_attributes }`
    # and then remove this method in favor of a common params method.
    base = params.permit(
      :snoozed_until,
      fields: [:status, :assignee_id, :team_id]
    )
    append_common_bulk_attributes(base)
  end

  def contact_params
    # TODO: remove this method in favor of a common params method.
    # once legacy conversation payloads are migrated.
    append_common_bulk_attributes({})
  end

  def append_common_bulk_attributes(base_params)
    # NOTE: Conversation payloads historically diverged per action. Going forward we
    # want all objects to share a common contract: `{ action_name, action_attributes }`
    common = params.permit(:type, :action_name, ids: [], labels: [add: [], remove: []])
    base_params.merge(common)
  end
end
