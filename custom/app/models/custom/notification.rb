# Textos dos avisos do escritório. Os números dos tipos (9 a 19) ficam em Notification::NOTIFICATION_TYPES.
module Custom::Notification
  def push_message_title
    return titulo_do_escritorio if do_escritorio?

    Ramon::Equipe.titulo_marcacao(self) || super
  end

  def push_message_body
    return push_message_title if do_escritorio?

    super
  end

  private

  # Tipo ramon_* novo precisa do texto em config/locales/ramon.*.yml.
  def do_escritorio?
    notification_type.to_s.start_with?('ramon_')
  end

  # O ator pode ser o lead, a reunião ou a conversa; cada texto usa só os campos que cita.
  def titulo_do_escritorio
    nome = primary_actor.try(:name) || primary_actor.try(:contact)&.name
    I18n.t("notifications.notification_title.#{notification_type}",
           name: nome, quando: meta['quando'].to_s, label: meta['label'].to_s, minutos: meta['minutos'].to_s)
  end

  # O toast do sino usa este campo; na Equipe, "Ana te marcou em Geral".
  def primary_actor_data
    super.merge({ push_message_title: Ramon::Equipe.titulo_marcacao(self) }.compact)
  end
end
