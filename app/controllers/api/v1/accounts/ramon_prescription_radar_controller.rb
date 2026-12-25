class Api::V1::Accounts::RamonPrescriptionRadarController < Api::V1::Accounts::BaseController
  RESGATE_LABEL = 'resgate-prescricao'.freeze

  before_action :current_account
  before_action :check_authorization

  # Campanha de resgate (só gestor): etiqueta os contatos com WhatsApp de TODA a fila Prescrevendo do Funil.
  # Consentimento vem do contrato/procuração (regra do escritório) — sem filtrar pela flag do hub. Nada é
  # criado nem enviado aqui: a campanha quem monta e envia é o gestor.
  def resgate
    Current.account.labels.find_or_create_by!(title: RESGATE_LABEL)
    contatos = filas.contatos_resgate.each { |contact| contact.add_labels([RESGATE_LABEL]) }
    render json: { label: RESGATE_LABEL, count: contatos.size }
  end

  private

  def check_authorization
    authorize(:ramon_prescription_radar, :resgate?)
  end

  def filas
    Ramon::FilasDoFunil.new(account: Current.account, user: Current.user, leads: policy_scope(Current.account.leads).funil)
  end
end
