# Comentários do Instagram e regras comentário→DM: só administrador.
class IgComentarioPolicy < ApplicationPolicy
  %i[index? responder_comentario? direct? esconder? create? update? destroy?].each do |acao|
    define_method(acao) { @account_user.administrator? }
  end
end
