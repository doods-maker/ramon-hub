class Api::V1::Accounts::RamonEsteiraController < Api::V1::Accounts::BaseController
  SNOOZE_TASK_TITLE = 'Retomar contato (adiado na Esteira)'.freeze

  before_action :current_account
  before_action :check_authorization
  before_action :set_lead, only: [:done, :snooze]

  def show
    render json: Ramon::EsteiraBuilder.new(account: Current.account, leads: policy_scope(Current.account.leads),
                                           user: Current.user, fila: params[:fila]).perform
  end

  # "Feito": registra a atividade e o builder tira o lead da fila do dia.
  def done
    @lead.lead_activities.create!(account: Current.account, user: Current.user, kind: Ramon::EsteiraBuilder::DONE_KIND)
    head :ok
  end

  # "Adiar": o lead sai da fila de quem adiou até a data (amanhã, se não vier `ate`), mesmo que esteja na fila por
  # parado, SLA ou prescrição (HJ-01). A task do item vai pra frente; sem task, nasce um follow-up, só se o lead não
  # tiver outra aberta. Reunião não se adia (perderia lembretes e o horário no Google): Remarcar no painel do lead.
  def snooze
    authorize(@lead, :update?) # tarefa é parte do lead
    task = @lead.lead_tasks.open_tasks.find_by(id: params[:task_id])
    return render json: { error: 'REUNIAO_REMARCAR' }, status: :unprocessable_entity if task&.kind == 'meeting'

    adiar_task(task)
    @lead.lead_activities.create!(account: Current.account, user: Current.user, kind: Ramon::EsteiraBuilder::SNOOZE_KIND,
                                  to_value: volta_em.iso8601)
    head :ok
  end

  private

  def adiar_task(task)
    if task
      # max com agora: task vencida há dias adia pra amanhã, não pra ontem.
      task.update!(due_at: [task.due_at, Time.current].max + 1.day)
    elsif @lead.lead_tasks.open_tasks.none?
      @lead.lead_tasks.create!(account: Current.account, user: Current.user, kind: 'follow_up',
                               title: SNOOZE_TASK_TITLE, due_at: 1.day.from_now)
    end
  end

  # Data em que o lead volta à fila: a escolhida (futura) ou amanhã, no fuso do escritório.
  def volta_em
    hoje = Time.current.in_time_zone(Ramon::EsteiraBuilder::TIME_ZONE).to_date
    escolhida = Date.iso8601(params[:ate].to_s)
    escolhida > hoje ? escolhida : hoje + 1.day
  rescue Date::Error
    hoje + 1.day
  end

  def set_lead
    @lead = policy_scope(Current.account.leads).find(params[:lead_id])
  end

  def check_authorization
    authorize(:ramon_esteira, :"#{action_name}?")
  end
end
