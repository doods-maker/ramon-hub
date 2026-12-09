# "Quem vê o quê" (Configurações, só leitura, só admin): os fatos de acesso de cada pessoa, lidos das MESMAS fontes
# que decidem hoje. Nada de regra nova aqui: as telas saem de navIntranet.js (admin, jurídico, painel) e as conversas
# do Conversations::PermissionFilterService (admin vê tudo; agente vê as caixas de que é membro, o que é dele e a
# fila dos times dele; a caixa Equipe só pela participação, ADR 0011).
class Ramon::QuemVe
  def initialize(account)
    @account = account
  end

  # ponytail: ~10 pessoas, 2 SELECTs por pessoa; agrupar se a equipe crescer muito
  def pessoas
    @account.account_users.includes(:user).map { |account_user| pessoa(account_user) }.sort_by { |pessoa| pessoa[:nome].to_s }
  end

  private

  def pessoa(account_user)
    user = account_user.user
    times = user.teams.where(account_id: @account.id).order(:name).pluck(:name)
    {
      id: user.id, nome: user.name, admin: account_user.administrator?, times: times,
      juridico: Ramon::Papeis.membro?(@account, user, Ramon::Papeis::JURIDICO),
      painel: Ramon::PainelAgentes.url_para(user).present?,
      # as caixas que o PermissionFilterService usa (membro de caixa, fora a Equipe); o spec confere contra o filtro
      caixas: user.inboxes.where(account_id: @account.id, equipe: false).order(:name)
                  .map { |caixa| { nome: caixa.name, escritorio: caixa.portaria_enabled } }
    }
  end
end
