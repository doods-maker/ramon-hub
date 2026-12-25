# Etiquetar a fila Prescrevendo pra campanha de resgate é do gestor (a tela de campanhas também é só de administrador).
class RamonPrescriptionRadarPolicy < ApplicationPolicy
  def resgate?
    @account_user.administrator?
  end
end
