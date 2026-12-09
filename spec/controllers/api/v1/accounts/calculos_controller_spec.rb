require 'rails_helper'

RSpec.describe 'Calculos API', type: :request do
  let(:account) { create(:account) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:lead) { create(:lead, account: account) }
  let(:cnis) do
    {
      'entrada' => { 'segurado' => { 'nascimento' => '1980-05-10', 'sexo' => 'F' }, 'competencias' => [] },
      'vinculos' => [{ 'seq' => 1, 'tipo' => 'EMPREGO' }],
      'filename' => 'cnis.pdf',
      'segurado_nome' => 'MARIA DAS DORES',
      'segurado_cpf' => '52998224725'
    }
  end

  # Comercial tem visão total do funil (LeadPolicy::Scope).
  before { create(:team_member, team: create(:team, account: account, name: 'comercial'), user: agent) }

  def cria_calculo(nome: 'MARIA DAS DORES', tipo: 'painel', snapshot_cnis: nil)
    Calculo.create!(account: account, lead: lead, user: agent, tipo: tipo, segurado_nome: nome,
                    segurado_cpf: '52998224725', der: '2026-03-10',
                    snapshot: { 'params' => { 'der' => '2026-03-10' }, 'cnis' => snapshot_cnis })
  end

  describe 'GET /calculos' do
    let(:url) { "/api/v1/accounts/#{account.id}/calculos" }

    it 'exige login' do
      get url
      expect(response).to have_http_status(:unauthorized)
    end

    it 'lista com cliente, tipo e data/hora, do mais novo pro mais velho' do
      antigo = cria_calculo(tipo: 'honorario')
      antigo.update!(created_at: 2.days.ago)
      novo = cria_calculo(tipo: 'painel')

      get url, headers: agent.create_new_auth_token, as: :json
      payload = response.parsed_body['payload']
      expect(payload.map { |c| c['id'] }).to eq([novo.id, antigo.id])
      expect(payload.first).to include('segurado_nome' => 'MARIA DAS DORES', 'tipo' => 'painel',
                                       'der' => '2026-03-10', 'user_name' => agent.name)
      expect(payload.first['created_at']).to be_present
    end

    it 'filtra por nome do cliente e por CPF digitado com pontuação' do
      maria = cria_calculo
      cria_calculo(nome: 'JOÃO PEDRO')

      get url, params: { q: 'maria' }, headers: agent.create_new_auth_token, as: :json
      expect(response.parsed_body['payload'].map { |c| c['id'] }).to eq([maria.id])

      get url, params: { q: '529.982.247-25' }, headers: agent.create_new_auth_token, as: :json
      expect(response.parsed_body['payload'].length).to eq(2)
    end

    # "Cálculos deste cliente" na tela do lead (CL-02): só os cálculos daquele caso.
    it 'filtra pelo lead' do
      deste = cria_calculo
      Calculo.create!(account: account, lead: create(:lead, account: account), user: agent, tipo: 'painel', snapshot: {})

      get url, params: { lead_id: lead.id }, headers: agent.create_new_auth_token, as: :json
      expect(response.parsed_body['payload'].map { |c| c['id'] }).to eq([deste.id])
    end
  end

  describe 'POST /calculos/:id/reabrir' do
    it 'devolve o CNIS ao caso e responde com os parâmetros do cálculo' do
      calculo = cria_calculo(snapshot_cnis: cnis)
      lead.update!(cnis: nil)

      post "/api/v1/accounts/#{account.id}/calculos/#{calculo.id}/reabrir",
           params: { substituir: true }, headers: agent.create_new_auth_token, as: :json

      expect(response).to have_http_status(:success)
      corpo = response.parsed_body
      expect(corpo['lead_id']).to eq(lead.id)
      expect(corpo['tipo']).to eq('painel')
      expect(corpo.dig('params', 'der')).to eq('2026-03-10')
      expect(corpo.dig('cnis', 'filename')).to eq('cnis.pdf')
      # é o servidor que lê lead.cnis na hora de recalcular
      expect(lead.reload.cnis['filename']).to eq('cnis.pdf')
    end
  end

  describe 'visibilidade: agente sem visão do lead' do
    let(:advogada) { create(:user, account: account, role: :agent) }

    it 'não lista nem reabre cálculo de lead que não vê', :aggregate_failures do
      calculo = cria_calculo(snapshot_cnis: cnis)
      lead.update!(cnis: nil)

      get "/api/v1/accounts/#{account.id}/calculos", headers: advogada.create_new_auth_token, as: :json
      expect(response.parsed_body['payload']).to eq([])

      post "/api/v1/accounts/#{account.id}/calculos/#{calculo.id}/reabrir",
           params: { destino: 'rascunho' }, headers: advogada.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
      expect(Lead.rascunho_de!(account, advogada).cnis).to be_nil
    end

    it 'pedir lead_id de um lead que não vê devolve a lista vazia' do
      cria_calculo

      get "/api/v1/accounts/#{account.id}/calculos", params: { lead_id: lead.id }, headers: advogada.create_new_auth_token, as: :json
      expect(response.parsed_body['payload']).to eq([])
    end
  end

  describe 'DELETE /calculos/:id' do
    it 'apaga o registro' do
      calculo = cria_calculo
      delete "/api/v1/accounts/#{account.id}/calculos/#{calculo.id}",
             headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:no_content)
      expect(Calculo.exists?(calculo.id)).to be(false)
    end

    it 'não deixa um agente apagar o cálculo de outra pessoa (o admin pode)' do
      calculo = Calculo.create!(account: account, lead: lead, user: create(:user, account: account, role: :agent),
                                tipo: 'painel', snapshot: {})
      delete "/api/v1/accounts/#{account.id}/calculos/#{calculo.id}",
             headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
      expect(Calculo.exists?(calculo.id)).to be(true)

      admin = create(:user, account: account, role: :administrator)
      delete "/api/v1/accounts/#{account.id}/calculos/#{calculo.id}",
             headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:no_content)
    end
  end

  describe 'POST /calculos/:id/reabrir — destino seguro' do
    let(:outro) { create(:user, account: account, role: :agent) }
    let(:rascunho_do_outro) { Lead.rascunho_de!(account, outro) }

    def reabrir(calculo, params = {})
      post "/api/v1/accounts/#{account.id}/calculos/#{calculo.id}/reabrir",
           params: params, headers: agent.create_new_auth_token, as: :json
    end

    it 'cálculo rápido de outra pessoa volta no MEU rascunho e não mexe no dela' do
      rascunho_do_outro.update!(cnis: { 'filename' => 'atual-do-outro.pdf' })
      calculo = Calculo.create!(account: account, lead: rascunho_do_outro, user: outro, tipo: 'painel',
                                snapshot: { 'params' => { 'der' => '2026-03-10' }, 'cnis' => cnis })

      reabrir(calculo)

      meu = Lead.rascunho_de!(account, agent)
      expect(response.parsed_body['lead_id']).to eq(meu.id)
      expect(meu.reload.cnis['filename']).to eq('cnis.pdf')
      expect(rascunho_do_outro.reload.cnis['filename']).to eq('atual-do-outro.pdf')
    end

    it 'de lead real com destino=rascunho copia pro meu rascunho (com a tese) e deixa o lead intacto' do
      tese = create(:thesis, account: account)
      lead.update!(cnis: { 'filename' => 'cnis-atual.pdf' }, thesis: tese)
      calculo = cria_calculo(snapshot_cnis: cnis)

      reabrir(calculo, destino: 'rascunho')

      meu = Lead.rascunho_de!(account, agent)
      expect(response.parsed_body).to include('lead_id' => meu.id, 'thesis_id' => tese.id)
      expect(meu.reload.cnis['filename']).to eq('cnis.pdf')
      expect(lead.reload.cnis['filename']).to eq('cnis-atual.pdf')
    end

    it 'no próprio lead não troca outro CNIS sem substituir=true (linha do Dossiê)', :aggregate_failures do
      lead.update!(cnis: { 'filename' => 'cnis-atual.pdf' })
      calculo = cria_calculo(snapshot_cnis: cnis)

      reabrir(calculo)
      expect(response).to have_http_status(:conflict)
      expect(response.parsed_body).to include('error' => 'LEAD_TEM_CNIS', 'lead_tem_cnis' => true,
                                              'created_at' => calculo.created_at.iso8601)
      expect(lead.reload.cnis['filename']).to eq('cnis-atual.pdf')

      reabrir(calculo, substituir: true)
      expect(response).to have_http_status(:success)
      expect(lead.reload.cnis['filename']).to eq('cnis.pdf')
    end

    it 'no próprio lead sem CNIS hoje também pergunta antes de gravar o do cálculo', :aggregate_failures do
      lead.update!(cnis: nil)
      calculo = cria_calculo(snapshot_cnis: cnis)

      reabrir(calculo)
      expect(response).to have_http_status(:conflict)
      expect(response.parsed_body).to include('error' => 'LEAD_SEM_CNIS', 'lead_tem_cnis' => false)
      expect(lead.reload.cnis).to be_blank
    end

    it 'no próprio lead com o mesmo CNIS reabre sem perguntar' do
      lead.update!(cnis: cnis)
      calculo = cria_calculo(snapshot_cnis: cnis)

      reabrir(calculo)
      expect(response).to have_http_status(:success)
    end
  end

  describe 'GET /calculos — linha completa' do
    it 'traz valor principal, quem calculou, se é rascunho, se troca o CNIS do lead e se posso apagar' do
      lead.update!(cnis: { 'filename' => 'outro.pdf' })
      calculo = cria_calculo(snapshot_cnis: cnis)
      calculo.update!(snapshot: calculo.snapshot.merge('valor' => '3651.92'))
      alheio = Calculo.create!(account: account, lead: lead, user: create(:user, account: account, role: :agent),
                               tipo: 'pensao', snapshot: {})

      get "/api/v1/accounts/#{account.id}/calculos", headers: agent.create_new_auth_token, as: :json

      linhas = response.parsed_body['payload'].index_by { |c| c['id'] }
      expect(linhas[calculo.id]).to include('valor' => '3651.92', 'user_name' => agent.name, 'rascunho' => false,
                                            'substitui_cnis' => true, 'pode_apagar' => true)
      expect(linhas[alheio.id]).to include('pode_apagar' => false, 'substitui_cnis' => false)
    end
  end

  describe 'POST /calculos/:id/vincular' do
    let(:cliente) { create(:lead, account: account, contact: create(:contact, account: account, name: 'João Carlos Pereira')) }

    def vincular(calculo, params = {})
      post "/api/v1/accounts/#{account.id}/calculos/#{calculo.id}/vincular",
           params: { lead_id: cliente.id }.merge(params), headers: agent.create_new_auth_token, as: :json
    end

    it 'leva o CNIS do cálculo rápido pro cliente e o cálculo passa a ser dele' do
      calculo = Calculo.create!(account: account, lead: Lead.rascunho_de!(account, agent), user: agent,
                                tipo: 'painel', snapshot: { 'params' => { 'der' => '2026-03-10' }, 'cnis' => cnis })

      vincular(calculo)

      expect(response).to have_http_status(:success)
      expect(response.parsed_body).to include('lead_id' => cliente.id, 'tipo' => 'painel')
      expect(cliente.reload.cnis['filename']).to eq('cnis.pdf')
      expect(calculo.reload.lead_id).to eq(cliente.id)
      expect(calculo.segurado_nome).to eq('João Carlos Pereira')
    end

    it 'não sobrescreve outro CNIS do cliente sem substituir=true' do
      cliente.update!(cnis: { 'filename' => 'cnis-do-cliente.pdf' })
      calculo = cria_calculo(snapshot_cnis: cnis)

      vincular(calculo)
      expect(response).to have_http_status(:conflict)
      expect(response.parsed_body['error']).to eq('LEAD_TEM_CNIS')
      expect(cliente.reload.cnis['filename']).to eq('cnis-do-cliente.pdf')

      vincular(calculo, substituir: true)
      expect(response).to have_http_status(:success)
      expect(cliente.reload.cnis['filename']).to eq('cnis.pdf')
    end
  end

  describe 'gravação automática' do
    it 'painel calculado vira registro com CNIS e nome do segurado' do
      lead.update!(cnis: cnis)
      stub_request(:post, 'http://motor:8000/painel')
        .to_return(status: 200, headers: { 'Content-Type' => 'application/json' },
                   body: { resumo: {}, cartoes: [], avisos: [] }.to_json)

      expect do
        with_modified_env MOTOR_CALCULOS_URL: 'http://motor:8000' do
          post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/painel",
               params: { der: '2026-03-10', nascimento: '1980-05-10', sexo: 'F' },
               headers: agent.create_new_auth_token, as: :json
        end
      end.to change(Calculo, :count).by(1)

      calculo = Calculo.last
      expect(calculo.tipo).to eq('painel')
      expect(calculo.der.to_s).to eq('2026-03-10')
      expect(calculo.segurado_nome).to eq('MARIA DAS DORES')
      expect(calculo.cnis_snapshot['filename']).to eq('cnis.pdf')
    end

    it 'nome digitado na tela vence o do CNIS no registro' do
      lead.update!(cnis: cnis)
      stub_request(:post, 'http://motor:8000/painel')
        .to_return(status: 200, headers: { 'Content-Type' => 'application/json' },
                   body: { resumo: {}, cartoes: [], avisos: [] }.to_json)

      with_modified_env MOTOR_CALCULOS_URL: 'http://motor:8000' do
        post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/painel",
             params: { der: '2026-03-10', nascimento: '1980-05-10', sexo: 'F', segurado_nome: 'Dona Zilda' },
             headers: agent.create_new_auth_token, as: :json
      end

      expect(Calculo.last.segurado_nome).to eq('Dona Zilda')
    end

    it 'guarda o valor principal (maior RMI elegível) e não grava com sem_historico' do
      lead.update!(cnis: cnis)
      cartoes = [{ id: 'a', elegivel: true, rmi: '2100.00' }, { id: 'b', elegivel: true, rmi: '3651.92' },
                 { id: 'c', elegivel: false, rmi: '5000.00' }]
      stub_request(:post, 'http://motor:8000/painel')
        .to_return(status: 200, headers: { 'Content-Type' => 'application/json' },
                   body: { resumo: {}, cartoes: cartoes, avisos: [] }.to_json)
      url = "/api/v1/accounts/#{account.id}/leads/#{lead.id}/painel"

      with_modified_env MOTOR_CALCULOS_URL: 'http://motor:8000' do
        post url, params: { der: '2026-03-10' }, headers: agent.create_new_auth_token, as: :json
        expect(Calculo.last.snapshot['valor']).to eq('3651.92')

        expect do
          post url, params: { der: '2026-03-10', sem_historico: true }, headers: agent.create_new_auth_token, as: :json
        end.not_to change(Calculo, :count)
      end
      expect(response).to have_http_status(:success)
    end
  end
end
