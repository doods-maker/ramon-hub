class Api::V1::Accounts::RamonEsteiraController < Api::V1::Accounts::BaseController
  FILAS = %w[minha time].freeze
  DESFAZIVEIS = [Ramon::EsteiraBuilder::DONE_KIND, Ramon::EsteiraBuilder::SNOOZE_KIND].freeze

  before_action :current_account
  before_action :check_authorization
  before_action :set_lead, only: [:done, :snooze]

  def show
    render json: Ramon::EsteiraBuilder.new(account: Current.account, leads: policy_scope(Current.account.leads),
                                           user: Current.user, fila: fila).perform
  end

  # "Feito": registra a atividade e o builder tira o lead da fila do dia. atividade_id = o "Desfazer" do aviso.
  def done
    atividade = @lead.lead_activities.create!(account: Current.account, user: Current.user, kind: Ramon::EsteiraBuilder::DONE_KIND)
    render json: { atividade_id: atividade.id }
  end

  # "Adiar": o lead sai da fila até a data escolhida (`ate`; sem ela, amanhã), mesmo que esteja na fila por parado,
  # SLA ou prescrição (HJ-01). A task do item vai para essa data; sem task, nasce um follow-up nela, só se o lead não
  # tiver outra aberta. Reunião não se adia (perderia lembretes e o horário no Google): Remarcar no painel do lead.
  def snooze
    authorize(@lead, :update?) # tarefa é parte do lead
    task = @lead.lead_tasks.open_tasks.find_by(id: params[:task_id])
    return render json: { error: 'REUNIAO_REMARCAR' }, status: :unprocessable_entity if task&.kind == 'meeting'

    atividade = Ramon::EsteiraBuilder::Acoes.adiar!(@lead, task, Ramon::EsteiraBuilder.volta_em(params[:ate]), Current.user)
    render json: { atividade_id: atividade.id }
  end

  # "Desfazer" do aviso (HJ-12), só de quem fez; a regra mora em Ramon::EsteiraBuilder::Acoes.
  def desfazer
    atividade = Current.account.lead_activities.where(user: Current.user, kind: DESFAZIVEIS).find(params[:atividade_id])
    Ramon::EsteiraBuilder::Acoes.desfazer!(atividade)
    head :ok
  rescue ArgumentError => e
    render json: { error: e.message }, status: :unprocessable_entity
  end

  private

  # Fila pedida ou a padrão: "Minha fila" para o vendedor (SDR/Closer), "Fila do time" para o gestor e os demais.
  def fila
    return params[:fila] if FILAS.include?(params[:fila])

    vendedor = !Current.account_user.administrator? && Ramon::Papeis.papel_de(Current.account, Current.user)
    vendedor ? 'minha' : 'time'
  end

  def set_lead
    @lead = policy_scope(Current.account.leads).find(params[:lead_id])
  end

  def check_authorization
    authorize(:ramon_esteira, :"#{action_name}?")
  end
end
