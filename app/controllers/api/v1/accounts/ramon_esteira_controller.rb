class Api::V1::Accounts::RamonEsteiraController < Api::V1::Accounts::BaseController
  FILAS = %w[minha time].freeze

  before_action :current_account
  before_action :check_authorization
  before_action :set_lead, only: [:done, :snooze]

  def show
    render json: Ramon::EsteiraBuilder.new(account: Current.account, leads: policy_scope(Current.account.leads),
                                           user: Current.user, fila: fila).perform
  end

  # "Feito": registra a atividade e o builder tira o lead da fila do dia.
  def done
    @lead.lead_activities.create!(account: Current.account, user: Current.user, kind: Ramon::EsteiraBuilder::DONE_KIND)
    head :ok
  end

  # "Adiar": o lead sai da fila até a data escolhida (`ate`; sem ela, amanhã), mesmo que esteja na fila por parado,
  # SLA ou prescrição (HJ-01). A task do item vai para essa data; sem task, nasce um follow-up nela, só se o lead não
  # tiver outra aberta. Reunião não se adia (perderia lembretes e o horário no Google): Remarcar no painel do lead.
  def snooze
    authorize(@lead, :update?) # tarefa é parte do lead
    task = @lead.lead_tasks.open_tasks.find_by(id: params[:task_id])
    return render json: { error: 'REUNIAO_REMARCAR' }, status: :unprocessable_entity if task&.kind == 'meeting'

    volta = Ramon::EsteiraBuilder.volta_em(params[:ate])
    adiar_task(task, volta)
    @lead.lead_activities.create!(account: Current.account, user: Current.user, kind: Ramon::EsteiraBuilder::SNOOZE_KIND,
                                  to_value: volta.iso8601)
    head :ok
  end

  private

  # Fila pedida ou a padrão: "Minha fila" para o vendedor (SDR/Closer), "Fila do time" para o gestor e os demais.
  def fila
    return params[:fila] if FILAS.include?(params[:fila])

    vendedor = !Current.account_user.administrator? && Ramon::Papeis.papel_de(Current.account, Current.user)
    vendedor ? 'minha' : 'time'
  end

  def adiar_task(task, volta)
    if task
      task.update!(due_at: no_dia(task.due_at, volta)) # mesma hora, no dia escolhido
    elsif @lead.lead_tasks.open_tasks.none?
      @lead.lead_tasks.create!(account: Current.account, user: Current.user, kind: 'follow_up',
                               title: I18n.t('ramon_esteira.snooze_task_title'), due_at: no_dia(Time.current, volta))
    end
  end

  def no_dia(hora, dia)
    hora.in_time_zone(Ramon::EsteiraBuilder::TIME_ZONE).change(year: dia.year, month: dia.month, day: dia.day)
  end

  def set_lead
    @lead = policy_scope(Current.account.leads).find(params[:lead_id])
  end

  def check_authorization
    authorize(:ramon_esteira, :"#{action_name}?")
  end
end
