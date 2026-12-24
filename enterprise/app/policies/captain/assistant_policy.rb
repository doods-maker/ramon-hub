class Captain::AssistantPolicy < ApplicationPolicy
  def index?
    true
  end

  def show?
    true
  end

  def metrics?
    true
  end

  # ramon: cartões da tela Assistentes
  def stats?
    true
  end

  def buscar_faq?
    true
  end

  def texto_final?
    true
  end

  def faq_stats?
    true
  end

  def summary?
    true
  end

  def drilldown?
    @account_user.administrator?
  end

  def tools?
    @account_user.administrator? || account.feature_enabled?('captain_integration')
  end

  def create?
    @account_user.administrator?
  end

  def update?
    @account_user.administrator?
  end

  def avatar?
    update?
  end

  def approve?
    update?
  end

  def dismiss?
    update?
  end

  def destroy?
    @account_user.administrator?
  end

  def sync?
    @account_user.administrator?
  end

  def playground?
    true
  end
end
