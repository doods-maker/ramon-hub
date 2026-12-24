# Botões e listas da IA no WhatsApp (Ramon::Roteiro::Opcoes).
module Custom::Whatsapp::Providers::BaseService
  # Título que não cabe num botão vai como lista, mesmo com até 3 opções.
  def use_list_payload?(items)
    super || items.any? { |item| item['title'].to_s.length > Ramon::Roteiro::Opcoes::BOTAO }
  end

  # O envio roda num job sem o idioma da conta: o botão da lista saía em inglês ("Choose an item").
  def create_list_payload(message)
    I18n.with_locale(whatsapp_channel.account.locale) { super }
  end
end
