# Conteúdo do Instagram: só administrador (Eduardo) aprova, agenda e publica; o jurídico (time advogados) só lê.
class PecaPolicy < ApplicationPolicy
  %i[index? show? notas? criar_nota? versoes?].each do |acao|
    define_method(acao) { @account_user.administrator? || Ramon::Papeis.membro?(@account, @user, Ramon::Papeis::JURIDICO) }
  end

  def revisao_link? = @account_user.administrator?

  %i[aprovar? reprovar? atualizar_legenda? refazer? agendar? publicar_agora?
     cancelar_agendamento? tentar_de_novo? voltar_prontas? marcar_publicada? pedir_blog? cancelar_blog?
     facebook? facebook_tentar?].each do |acao|
    define_method(acao) { @account_user.administrator? }
  end
end
