require 'rails_helper'

RSpec.describe 'Ramon andamento da conversa API', type: :request do
  let(:account) { create(:account) }
  let(:agente) { create(:user, account: account, role: :agent) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:inbox) { create(:inbox, account: account, portaria_enabled: true) }
  let(:contato) { create(:contact, account: account, phone_number: '+5548999990000') }
  let(:conversa) { create(:conversation, account: account, inbox: inbox, contact: contato) }
  let(:base) { "/api/v1/accounts/#{account.id}/ramon_andamento/#{conversa.display_id}" }

  def ler(url = base, usuario = agente) = get(url, headers: usuario.create_new_auth_token, as: :json)

  def pedir_cpf(usuario = agente, customer_id: 9)
    post("#{base}/cpf", params: { customer_id: customer_id }, headers: usuario.create_new_auth_token, as: :json)
  end

  def vistas_de_cpf = Audited.audit_class.where(auditable_type: 'Conversation', auditable_id: conversa.id, action: 'ver_cpf')

  it 'agente sem acesso à caixa: 401' do
    ler
    expect(response).to have_http_status(:unauthorized)
  end

  it 'caixa comercial (portaria_enabled false): 404, mesmo admin' do
    inbox.update!(portaria_enabled: false)
    ler(base, admin)
    expect(response).to have_http_status(:not_found)
  end

  it 'cliente: agente sem acesso à caixa dá 401' do
    ler("#{base}/cliente")
    expect(response).to have_http_status(:unauthorized)
  end

  it 'cliente: caixa comercial dá 404, mesmo admin' do
    inbox.update!(portaria_enabled: false)
    ler("#{base}/cliente", admin)
    expect(response).to have_http_status(:not_found)
  end

  it 'cpf: agente sem acesso à caixa dá 401 e não chama o ADVBOX', :aggregate_failures do
    allow(Ramon::AdvboxClient).to receive(:customer)
    pedir_cpf
    expect(response).to have_http_status(:unauthorized)
    expect(Ramon::AdvboxClient).not_to have_received(:customer)
  end

  it 'cpf: caixa comercial dá 404, mesmo admin' do
    inbox.update!(portaria_enabled: false)
    pedir_cpf(admin)
    expect(response).to have_http_status(:not_found)
  end

  context 'with acesso à caixa' do
    before { create(:inbox_member, inbox: inbox, user: agente) }

    it 'sem customer_id: rascunho pelo telefone do contato', :aggregate_failures do
      allow(Ramon::Andamento).to receive(:rascunho).and_return({ situacao: 'ok', texto: 'Olá' })
      ler
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq('situacao' => 'ok', 'texto' => 'Olá')
      expect(Ramon::Andamento).to have_received(:rascunho).with(account, telefone: '+5548999990000', customer_id: nil)
    end

    it 'com customer_id: rascunho por ele' do
      allow(Ramon::Andamento).to receive(:rascunho).and_return({ situacao: 'escolher', texto: nil })
      ler("#{base}?customer_id=1")
      expect(Ramon::Andamento).to have_received(:rascunho).with(account, telefone: '+5548999990000', customer_id: 1)
    end

    it 'contato sem telefone: rascunho sem telefone nem customer_id e resposta repassada', :aggregate_failures do
      contato.update!(phone_number: nil)
      allow(Ramon::Andamento).to receive(:rascunho).and_return({ situacao: 'escolher', texto: nil })
      ler
      expect(response.parsed_body).to eq('situacao' => 'escolher', 'texto' => nil)
      expect(Ramon::Andamento).to have_received(:rascunho).with(account, telefone: nil, customer_id: nil)
    end

    it 'clientes: ADVBOX fora vira advbox_fora com lista vazia (200)', :aggregate_failures do
      allow(Ramon::Andamento).to receive(:buscar_clientes).and_raise(Ramon::AdvboxClient::UnavailableError)
      ler("#{base}/clientes?q=maria")
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq('situacao' => 'advbox_fora', 'clientes' => [])
    end

    it 'clientes: erro de requisição do ADVBOX também vira advbox_fora', :aggregate_failures do
      allow(Ramon::Andamento).to receive(:buscar_clientes).and_raise(Ramon::AdvboxClient::RequestError.new(422, 'erro'))
      ler("#{base}/clientes?q=maria")
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq('situacao' => 'advbox_fora', 'clientes' => [])
    end

    it 'clientes: devolve a busca' do
      lista = [{ id: 1, nome: 'MARIA DA SILVA', cidade: 'TUBARÃO' }]
      allow(Ramon::Andamento).to receive(:buscar_clientes).with('maria').and_return(lista)
      ler("#{base}/clientes?q=maria")
      expect(response.parsed_body).to eq('clientes' => [{ 'id' => 1, 'nome' => 'MARIA DA SILVA', 'cidade' => 'TUBARÃO' }])
    end

    it 'cliente: repassa o resultado do Ramon::ClienteDaConversa', :aggregate_failures do
      allow(Ramon::ClienteDaConversa).to receive(:consultar)
        .and_return({ situacao: 'fora_do_expediente', cliente: nil, processos: [], atualizado_em: nil, em_cache: false })
      ler("#{base}/cliente")
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq('situacao' => 'fora_do_expediente', 'cliente' => nil, 'processos' => [],
                                         'atualizado_em' => nil, 'em_cache' => false)
      expect(Ramon::ClienteDaConversa).to have_received(:consultar).with(conversa, customer_id: nil)
    end

    it 'cliente: customer_id numérico vai como Integer; lixo vira nil' do
      allow(Ramon::ClienteDaConversa).to receive(:consultar).and_return({ situacao: 'escolher' })
      ler("#{base}/cliente?customer_id=7")
      ler("#{base}/cliente?customer_id=abc")
      expect(Ramon::ClienteDaConversa).to have_received(:consultar).with(conversa, customer_id: 7).ordered
      expect(Ramon::ClienteDaConversa).to have_received(:consultar).with(conversa, customer_id: nil).ordered
    end

    it 'cliente: customer_id com zero à esquerda é decimal (010 vira 10, não octal)' do
      allow(Ramon::ClienteDaConversa).to receive(:consultar).and_return({ situacao: 'escolher' })
      ler("#{base}/cliente?customer_id=010")
      expect(Ramon::ClienteDaConversa).to have_received(:consultar).with(conversa, customer_id: 10)
    end

    it 'cliente: integração com relógio fixo fora do expediente não chama o ADVBOX' do
      travel_to(Time.zone.parse('2026-12-05 13:00:00 UTC')) do # sábado 10h SP
        allow(Ramon::AdvboxClient).to receive(:customers)
        ler("#{base}/cliente")
        expect(response.parsed_body['situacao']).to eq('fora_do_expediente')
        expect(Ramon::AdvboxClient).not_to have_received(:customers)
      end
    end

    it 'cpf: agente (não admin) vê o CPF inteiro, sem cache, e fica 1 linha no registro com ele', :aggregate_failures do
      allow(Ramon::AdvboxClient).to receive(:customer).with(9).and_return({ 'id' => 9, 'identification' => '11144477735' })
      pedir_cpf
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq('cpf' => '111.444.777-35')
      expect(response.headers['Cache-Control']).to eq('no-store')
      expect(vistas_de_cpf.sole.user).to eq(agente)
    end

    it 'cpf: cliente sem CPF dá 422 sem_cpf e nada no registro', :aggregate_failures do
      allow(Ramon::AdvboxClient).to receive(:customer).and_return({ 'identification' => '' })
      pedir_cpf
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body).to eq('situacao' => 'sem_cpf')
      expect(vistas_de_cpf).to be_empty
    end

    it 'cpf: customer_id ausente ou lixo dá 422 sem chamar o ADVBOX', :aggregate_failures do
      allow(Ramon::AdvboxClient).to receive(:customer)
      pedir_cpf(customer_id: nil)
      expect(response).to have_http_status(:unprocessable_entity)
      pedir_cpf(customer_id: 'abc')
      expect(response).to have_http_status(:unprocessable_entity)
      expect(Ramon::AdvboxClient).not_to have_received(:customer)
    end

    it 'cpf: ADVBOX fora dá 503 advbox_fora e nada no registro', :aggregate_failures do
      allow(Ramon::AdvboxClient).to receive(:customer).and_raise(Ramon::AdvboxClient::UnavailableError)
      pedir_cpf
      expect(response).to have_http_status(:service_unavailable)
      expect(response.parsed_body).to eq('situacao' => 'advbox_fora')
      expect(vistas_de_cpf).to be_empty
    end
  end
end
