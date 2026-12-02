# Aviso de andamento sem conferir (caixa do escritório): conversa Pendente em "meu_processo" parada há mais de 24h
# → sino para cada membro da caixa. 1 aviso por rodada de silêncio: o marcador guarda o last_activity_at avisado, então
# cliente que volta a escrever (last_activity_at novo) rearma. Sem ntfy: o push é público.
class Ramon::EscritorioConferirAvisoJob < ApplicationJob
  queue_as :low

  MARCADOR = 'ramon_escritorio_aviso'.freeze
  ROTULO = 'Conferir andamento há mais de 24h'.freeze

  def perform
    Inbox.where(portaria_enabled: true).find_each do |inbox|
      pendentes(inbox).find_each do |conversation|
        avisar(inbox, conversation)
      rescue StandardError => e
        ChatwootExceptionTracker.new(e, account: inbox.account).capture_exception
        Rails.logger.error("EscritorioConferirAvisoJob: conversa #{conversation.id} falhou (#{e.class})") # sem e.message (LGPD)
      end
    end
  end

  private

  def pendentes(inbox)
    inbox.conversations.pending.where(last_activity_at: ...24.hours.ago)
         .where("additional_attributes->>'#{Ramon::MenuEscritorio::CHAVE}' = 'meu_processo'")
  end

  # Com lock e releitura: um para_recepcao concorrente não é sobrescrito pela cópia carregada em lote.
  def avisar(inbox, conversation)
    conversation.reload.with_lock do
      marca = conversation.last_activity_at.to_i
      atributos = conversation.additional_attributes
      next unless conversation.pending? && atributos[Ramon::MenuEscritorio::CHAVE] == 'meu_processo' && atributos[MARCADOR] != marca

      inbox.members.each do |user|
        user.notifications.create!(notification_type: 'ramon_fluxo_aviso', account: inbox.account, primary_actor: conversation,
                                   meta: { 'label' => ROTULO })
      end
      conversation.update!(additional_attributes: atributos.merge(MARCADOR => marca))
    end
  end
end
