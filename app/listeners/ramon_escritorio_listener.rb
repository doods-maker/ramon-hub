# Menu Recepção / Meu processo da caixa do escritório: toda a regra mora em Ramon::MenuEscritorio, aqui só se delega.
class RamonEscritorioListener < BaseListener
  def message_created(event)
    Ramon::MenuEscritorio.processar(event.data[:message])
  end

  # conversa resolvida e reaberta volta a ter menu
  def conversation_resolved(event)
    Ramon::MenuEscritorio.reiniciar(event.data[:conversation])
  end

  # a IA de andamento pediu a Recepção (HandoffTool): sai o estado 'meu_processo' e a etiqueta
  def conversation_bot_handoff(event)
    Ramon::MenuEscritorio.para_recepcao(event.data[:conversation])
  end
end
