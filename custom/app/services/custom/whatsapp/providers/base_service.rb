# Botões e listas da IA no WhatsApp (Ramon::Roteiro::Opcoes).
module Custom::Whatsapp::Providers::BaseService
  # Título que não cabe num botão vai como lista, mesmo com até 3 opções.
  def create_payload_based_on_items(message)
    nao_cabe = message.content_attributes['items'].any? { |item| item['title'].to_s.length > Ramon::Roteiro::Opcoes::BOTAO }
    nao_cabe ? create_list_payload(message) : super
  end

  # O 4.21.0 já põe a descrição; apagar este método no merge.
  def create_rows(items)
    super.zip(items).map { |linha, item| linha.merge({ 'description' => item['description'].presence }.compact) }
  end

  # O envio roda num job sem o idioma da conta: o botão da lista saía em inglês ("Choose an item").
  def create_list_payload(message)
    I18n.with_locale(whatsapp_channel.account.locale) { super }
  end
end
