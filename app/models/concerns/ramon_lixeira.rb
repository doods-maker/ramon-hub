# Lixeira com "Desfazer" (Padrões Astryx, IA-02): o destroy grava o registro inteiro na trilha (audits, só inclusão) e
# restaurar! o traz de volta com o MESMO id — o que apontava para ele (handoff da skill, resultado de rodada) segue
# valendo. Sem coluna nova: a trilha é o retrato. A volta grava a linha 'restaurar'. Quem inclui precisa de
# belongs_to :account.
module RamonLixeira
  extend ActiveSupport::Concern

  included do
    audited on: [:destroy], associated_with: :account
  end

  class_methods do
    # donos: onde o registro morava ({ 'account_id' => 1, 'assistant_id' => 2 }). O de outro dono, ou o que nunca foi
    # apagado = RecordNotFound. Já de volta (2º clique) = devolve o que está lá. Volta sem validar: é o que já valia.
    def restaurar!(id, donos)
      return where(donos).find(id) if exists?(id)

      dados = Audited.audit_class.where(auditable_type: name, auditable_id: id, action: 'destroy').reorder(:id).last&.audited_changes
      raise ActiveRecord::RecordNotFound, "#{name} #{id} fora da lixeira" unless dados && donos.all? { |k, v| dados[k] == v }

      new(dados.slice(*column_names).merge(primary_key => id)).tap do |registro|
        registro.save!(validate: false)
        # a volta também fica na trilha (Registro de ações, tipo ia): quem desfez e o quê
        Audited.audit_class.create!(auditable: registro, associated: registro.account, action: 'restaurar', audited_changes: dados)
      end
    end
  end
end
