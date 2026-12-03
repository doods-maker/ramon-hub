# Conteúdo do Instagram: só administrador (Eduardo) aprova, agenda e publica; o jurídico (time advogados) só lê.
class PecaPolicy < ApplicationPolicy
  %i[index? show?].each do |acao|
    define_method(acao) { @account_user.administrator? || Ramon::Papeis.membro?(@account, @user, Ramon::Papeis::JURIDICO) }
  end

  %i[aprovar? reprovar? atualizar_legenda? refazer? agendar? publicar_agora?
     cancelar_agendamento? tentar_de_novo? voltar_prontas? marcar_publicada?].each do |acao|
    define_method(acao) { @account_user.administrator? }
  end
end
