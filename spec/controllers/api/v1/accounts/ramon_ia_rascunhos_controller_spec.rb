require 'rails_helper'

# IA-08: rascunhos da IA editados ou descartados viram lista clicável (conversa, fala do cliente, rascunho e o que
# foi enviado). A nota do Assistente entra por insert_all (sender Captain::Assistant sem instanciar): roda no CI FOSS.
RSpec.describe 'Ramon IA Rascunhos API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:inbox) { create(:inbox, account: account) }
  let(:contato) { create(:contact, account: account, name: 'Cliente Ficticio') }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_ia_rascunhos" }

  def rascunho_respondido(resposta, caixa: inbox, fala: 'Quero saber do auxilio')
    conversa = create(:conversation, account: account, inbox: caixa, contact: contato)
    create(:message, conversation: conversa, account: account, inbox: caixa, message_type: :incoming,
                     content: fala, created_at: 10.minutes.ago)
    # rubocop:disable Rails/SkipsModelValidations
    Message.insert_all([{ account_id: account.id, inbox_id: caixa.id, conversation_id: conversa.id, message_type: 1,
                          private: true, sender_type: 'Captain::Assistant', sender_id: 7,
                          content: "RASCUNHO (revisar antes de enviar):\nOla, tudo bem? Pode mandar o laudo",
                          content_attributes: {}, created_at: 5.minutes.ago, updated_at: 5.minutes.ago }])
    # rubocop:enable Rails/SkipsModelValidations
    create(:message, conversation: conversa, account: account, inbox: caixa, message_type: :outgoing, sender: admin,
                     content: resposta)
    conversa
  end

  def lista(user = admin, **params)
    get url, params: params, headers: user.create_new_auth_token
    response.parsed_body['items']
  end

  it 'lista editados e descartados com a conversa, a fala do cliente, o rascunho e o que foi enviado', :aggregate_failures do
    rascunho_respondido('Ola, tudo bem? Pode mandar o laudo')
    editada = rascunho_respondido('Ola, tudo bem? Pode mandar o laudo e a CTPS')
    descartada = rascunho_respondido('Bom dia')

    items = lista

    expect(response).to have_http_status(:success)
    expect(items.pluck('conversa_display_id')).to contain_exactly(editada.display_id, descartada.display_id)
    expect(items.find { |i| i['conversa_display_id'] == editada.display_id }).to include(
      'desfecho' => 'editado', 'contato_nome' => 'Cliente Ficticio', 'assistant_id' => 7, 'conversation_id' => editada.id,
      'fala_cliente' => 'Quero saber do auxilio', 'rascunho' => 'Ola, tudo bem? Pode mandar o laudo',
      'enviada' => 'Ola, tudo bem? Pode mandar o laudo e a CTPS'
    )
  end

  it 'filtra pelo desfecho e pelo periodo', :aggregate_failures do
    travel_to(10.days.ago) { rascunho_respondido('Bom dia') }
    descartada = rascunho_respondido('Boa tarde')
    rascunho_respondido('Ola, tudo bem? Pode mandar o laudo e a CTPS')

    expect(lista(desfecho: 'descartado', periodo: '7d').pluck('conversa_display_id')).to eq([descartada.display_id])
    expect(lista(desfecho: 'descartado', periodo: '30d').size).to eq(2)
  end

  it 'agente so ve rascunho de conversa que ele enxerga' do
    agente = create(:user, account: account, role: :agent)
    minha = create(:inbox, account: account)
    create(:inbox_member, user: agente, inbox: minha)
    rascunho_respondido('Bom dia')
    visivel = rascunho_respondido('Boa tarde', caixa: minha)

    expect(lista(agente).pluck('conversa_display_id')).to eq([visivel.display_id])
  end

  # O chip conta só o que a pessoa vê; a lista também filtra antes do LIMITE (senão o agente via "nenhum" com o chip em 12).
  it 'filtra quem ve antes do limite' do
    stub_const('Api::V1::Accounts::RamonIaRascunhosController::LIMITE', 1)
    agente = create(:user, account: account, role: :agent)
    minha = create(:inbox, account: account)
    create(:inbox_member, user: agente, inbox: minha)
    visivel = travel_to(1.hour.ago) { rascunho_respondido('Boa tarde', caixa: minha) }
    rascunho_respondido('Bom dia') # mais novo, de caixa que o agente não vê

    expect(lista(agente).pluck('conversa_display_id')).to eq([visivel.display_id])
  end

  # LGPD: é o texto que vira caso de teste; CPF, telefone, e-mail e o nome do contato saem mascarados.
  it 'mascara CPF, telefone, e-mail e o nome do contato', :aggregate_failures do
    rascunho_respondido('Bom dia', fala: 'Sou Cliente Ficticio, CPF 529.982.247-25, fone (48) 99999-8888, joao@exemplo.com')

    fala = lista.first['fala_cliente']
    expect(fala).to include('[cpf]', '[telefone]', '[email]', '[nome]')
    expect(fala).not_to include('529.982.247-25', '99999-8888', 'joao@exemplo.com', 'Ficticio')
  end

  it 'exige autenticacao' do
    get url, as: :json

    expect(response).to have_http_status(:unauthorized)
  end
end
