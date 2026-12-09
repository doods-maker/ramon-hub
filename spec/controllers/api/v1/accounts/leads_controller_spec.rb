require 'rails_helper'

RSpec.describe 'Leads API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:novo) { account.lead_stages.find_by(name: 'Novo') }
  let(:qualif) { account.lead_stages.find_by(name: 'Qualificação') }
  let(:perdido) { account.lead_stages.find_by(is_lost: true) }

  it 'cria um lead na etapa Novo' do
    post "/api/v1/accounts/#{account.id}/leads",
         params: { name: 'João', lead_stage_id: novo.id },
         headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:success)
    expect(response.parsed_body['name']).to eq('João')
    expect(account.leads.count).to eq(1)
  end

  describe 'dedup por telefone na criação manual (contato já resolvido pelo front)' do
    let(:contact) { create(:contact, account: account, phone_number: '+5548999887766') }

    it 'devolve 409 com o lead ABERTO existente do mesmo contato, sem criar' do
      existing = create(:lead, account: account, lead_stage: novo, contact: contact, name: 'Ana')
      expect do
        post "/api/v1/accounts/#{account.id}/leads",
             params: { name: 'Ana de novo', lead_stage_id: novo.id, contact_id: contact.id },
             headers: admin.create_new_auth_token, as: :json
      end.not_to change(account.leads, :count)
      expect(response).to have_http_status(:conflict)
      expect(response.parsed_body['error']).to eq('DUPLICATE_LEAD')
      expect(response.parsed_body['existing']['id']).to eq(existing.id)
      expect(response.parsed_body['existing']['stage_name']).to eq('Novo')
    end

    it 'force cria mesmo assim, apesar do lead aberto existente' do
      create(:lead, account: account, lead_stage: novo, contact: contact)
      expect do
        post "/api/v1/accounts/#{account.id}/leads",
             params: { name: 'Ana de novo', lead_stage_id: novo.id, contact_id: contact.id, force: true },
             headers: admin.create_new_auth_token, as: :json
      end.to change(account.leads, :count).by(1)
      expect(response).to have_http_status(:success)
    end

    it 'lead fechado (perdido) do contato não bloqueia a criação' do
      create(:lead, account: account, lead_stage: perdido, contact: contact, lost_reason: 'x')
      expect do
        post "/api/v1/accounts/#{account.id}/leads",
             params: { name: 'Ana volta', lead_stage_id: novo.id, contact_id: contact.id },
             headers: admin.create_new_auth_token, as: :json
      end.to change(account.leads, :count).by(1)
      expect(response).to have_http_status(:success)
    end
  end

  it 'move um lead de etapa via update' do
    lead = create(:lead, account: account, lead_stage: novo, name: 'Ana')
    patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
          params: { lead_stage_id: qualif.id, position: 1.5 },
          headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:success)
    expect(lead.reload.lead_stage).to eq(qualif)
    expect(lead.position).to eq(1.5)
  end

  it 'lista os leads da conta' do
    create(:lead, account: account, lead_stage: novo)
    get "/api/v1/accounts/#{account.id}/leads",
        headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body['payload'].size).to eq(1)
  end

  describe 'caso de cálculo (source calculo-advbox)' do
    let(:contact) { create(:contact, account: account) }
    let!(:caso) do
      create(:lead, account: account, lead_stage: novo, contact: contact, source: Lead::FONTE_CALCULO)
    end

    it 'não aparece no board (sem contact_id)' do
      get "/api/v1/accounts/#{account.id}/leads",
          headers: admin.create_new_auth_token, as: :json
      expect(response.parsed_body['payload'].pluck('id')).not_to include(caso.id)
    end

    it 'aparece na visão por pessoa (contact_id)' do
      get "/api/v1/accounts/#{account.id}/leads",
          params: { contact_id: contact.id },
          headers: admin.create_new_auth_token, as: :json
      expect(response.parsed_body['payload'].pluck('id')).to include(caso.id)
    end

    it 'não bloqueia a criação de lead comercial do mesmo contato (dedup ignora)' do
      expect do
        post "/api/v1/accounts/#{account.id}/leads",
             params: { name: 'Lead real', lead_stage_id: novo.id, contact_id: contact.id },
             headers: admin.create_new_auth_token, as: :json
      end.to change(account.leads.reorder(nil), :count).by(1)
      expect(response).to have_http_status(:success)
    end
  end

  it 'serializa value/source + nomes desnormalizados + contato', :aggregate_failures do
    contact = create(:contact, account: account, name: 'Cliente X',
                               phone_number: '+5547999990000', email: 'x@cli.com')
    tese = account.theses.find_by!(name: 'Auxílio-acidente (B36)')
    lead = create(:lead, account: account, lead_stage: novo, contact: contact,
                         thesis: tese, value: 12_000.50, source: 'Meta Ads')
    get "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
        headers: admin.create_new_auth_token, as: :json
    body = response.parsed_body
    expect(body['value'].to_f).to eq(12_000.50)
    expect(body['source']).to eq('Meta Ads')
    expect(body['stage_name']).to eq('Novo')
    expect(body['stage_color']).to eq('#6b7280')
    expect(body['thesis_name']).to eq('Auxílio-acidente (B36)')
    expect(body['thesis_passa_documentos']).to be(false)
    expect(body['contact_name']).to eq('Cliente X')
    expect(body['contact_phone']).to eq('+5547999990000')
    expect(body['contact_email']).to eq('x@cli.com')
  end

  it 'show expõe cnis_resumo pra pagina Calculos reconhecer CNIS a frio', :aggregate_failures do
    lead = create(:lead, account: account, lead_stage: novo,
                         cnis: { 'filename' => 'cnis.pdf', 'vinculos' => [{ 'seq' => 1 }],
                                 'entrada' => { 'competencias' => [{ 'ano' => 2020, 'mes' => 1 }] } })
    get "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
        headers: admin.create_new_auth_token, as: :json
    resumo = response.parsed_body['cnis_resumo']
    expect(resumo).to be_present
    expect(resumo['filename']).to eq('cnis.pdf')
    expect(resumo['vinculos']).to eq(1)
  end

  it 'show devolve cnis_resumo nulo quando o lead nao tem CNIS' do
    lead = create(:lead, account: account, lead_stage: novo)
    get "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
        headers: admin.create_new_auth_token, as: :json
    expect(response.parsed_body['cnis_resumo']).to be_nil
  end

  it 'update aceita value/source' do
    lead = create(:lead, account: account, lead_stage: novo)
    patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
          params: { value: 8500.25, source: 'Meta Ads' },
          headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:success)
    lead.reload
    expect(lead.value).to eq(8500.25)
    expect(lead.source).to eq('Meta Ads')
  end

  it 'updates dcb_em and benefit_monthly_value' do
    lead = create(:lead, account: account, lead_stage: novo)
    patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
          params: { dcb_em: '2020-01-15', benefit_monthly_value: 800 },
          headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:success)
    expect(lead.reload.dcb_em).to eq(Date.new(2020, 1, 15))
    expect(lead.benefit_monthly_value).to eq(BigDecimal(800))
  end

  describe 'POST /api/v1/accounts/{account}/leads/for_conversation' do
    let(:contact) { create(:contact, account: account) }
    let(:conversation) { create(:conversation, account: account, contact: contact) }

    it 'creates a lead in the default stage when none exists' do
      expect do
        post "/api/v1/accounts/#{account.id}/leads/for_conversation",
             params: { conversation_id: conversation.display_id },
             headers: admin.create_new_auth_token, as: :json
      end.to change(account.leads, :count).by(1)
      expect(response).to have_http_status(:success)
      body = response.parsed_body
      expect(body['conversation_id']).to eq(conversation.id)
      expect(body['stage_name']).to be_present
    end

    it 'returns the existing lead without creating a duplicate' do
      existing = account.leads.create!(conversation: conversation, contact: contact,
                                       lead_stage: account.lead_stages.order(:position).first,
                                       name: 'X')
      expect do
        post "/api/v1/accounts/#{account.id}/leads/for_conversation",
             params: { conversation_id: conversation.display_id },
             headers: admin.create_new_auth_token, as: :json
      end.not_to(change(account.leads, :count))
      expect(response.parsed_body['id']).to eq(existing.id)
    end

    it 'dedupes by contact when the same contact has a lead on a different conversation' do
      existing = account.leads.create!(conversation: conversation, contact: contact,
                                       lead_stage: account.lead_stages.order(:position).first,
                                       name: 'X')
      new_conversation = create(:conversation, account: account, contact: contact)

      expect do
        post "/api/v1/accounts/#{account.id}/leads/for_conversation",
             params: { conversation_id: new_conversation.display_id },
             headers: admin.create_new_auth_token, as: :json
      end.not_to(change(account.leads, :count))

      expect(response.parsed_body['id']).to eq(existing.id)
      expect(existing.reload.conversation_id).to eq(new_conversation.id)
    end

    it 'readonly: devolve o lead existente sem adotar a conversa' do
      other_conversation = create(:conversation, account: account, contact: contact)
      existing = account.leads.create!(conversation: other_conversation, contact: contact,
                                       lead_stage: account.lead_stages.order(:position).first,
                                       name: 'X')
      post "/api/v1/accounts/#{account.id}/leads/for_conversation",
           params: { conversation_id: conversation.display_id, readonly: true },
           headers: admin.create_new_auth_token, as: :json
      expect(response.parsed_body['id']).to eq(existing.id)
      expect(existing.reload.conversation_id).to eq(other_conversation.id)
    end

    it 'caixa com Portaria: 204 e não cria lead ao abrir a conversa' do
      inbox = create(:inbox, account: account, portaria_enabled: true)
      conversation = create(:conversation, account: account, inbox: inbox, contact: contact)
      expect do
        post "/api/v1/accounts/#{account.id}/leads/for_conversation",
             params: { conversation_id: conversation.display_id },
             headers: admin.create_new_auth_token, as: :json
      end.not_to(change(account.leads, :count))
      expect(response).to have_http_status(:no_content)
    end

    it 'readonly: 204 sem criar lead quando a conversa não tem funil' do
      expect do
        post "/api/v1/accounts/#{account.id}/leads/for_conversation",
             params: { conversation_id: conversation.display_id, readonly: true },
             headers: admin.create_new_auth_token, as: :json
      end.not_to(change(account.leads, :count))
      expect(response).to have_http_status(:no_content)
    end

    it 'cria lead novo no for_conversation quando os leads do contato estão fechados' do
      lost_stage = account.lead_stages.find_by(is_lost: true)
      contact = create(:contact, account: account)
      create(:lead, account: account, contact: contact, lead_stage: lost_stage, lost_reason: 'sem viabilidade')
      conversation = create(:conversation, account: account, contact: contact)

      expect do
        post "/api/v1/accounts/#{account.id}/leads/for_conversation",
             params: { conversation_id: conversation.display_id },
             headers: admin.create_new_auth_token
      end.to change { account.leads.count }.by(1)
    end

    it 'resolve a conversa pelo display_id, não pela PK global' do
      create(:conversation) # noutra conta: desloca a PK global da tabela
      conversation = create(:conversation, account: account, contact: contact)
      expect(conversation.id).not_to eq(conversation.display_id)

      post "/api/v1/accounts/#{account.id}/leads/for_conversation",
           params: { conversation_id: conversation.display_id },
           headers: admin.create_new_auth_token, as: :json

      expect(response).to have_http_status(:success)
      expect(response.parsed_body['conversation_id']).to eq(conversation.id)
    end
  end

  describe 'POST /api/v1/accounts/{account}/leads/encaminhar_comercial' do
    let(:contact) { create(:contact, account: account) }
    let(:inbox) { create(:inbox, account: account, portaria_enabled: true) }
    let(:conversation) { create(:conversation, account: account, inbox: inbox, contact: contact) }
    let!(:comercial) { create(:team, account: account, name: 'Comercial') }

    it 'move a conversa pro time Comercial e cria o lead como indicação' do
      expect do
        post "/api/v1/accounts/#{account.id}/leads/encaminhar_comercial",
             params: { conversation_id: conversation.display_id },
             headers: admin.create_new_auth_token, as: :json
      end.to change(account.leads, :count).by(1)
      expect(response).to have_http_status(:success)
      expect(conversation.reload.team).to eq(comercial)
      lead = account.leads.last
      expect(lead.conversation_id).to eq(conversation.id)
      expect(lead.channel).to eq('indicacao')
      expect(response.parsed_body['id']).to eq(lead.id)
    end

    it 'reaponta o lead aberto do contato em vez de duplicar' do
      existing = create(:lead, account: account, contact: contact, lead_stage: novo,
                               conversation: create(:conversation, account: account, contact: contact))
      expect do
        post "/api/v1/accounts/#{account.id}/leads/encaminhar_comercial",
             params: { conversation_id: conversation.display_id },
             headers: admin.create_new_auth_token, as: :json
      end.not_to(change(account.leads, :count))
      expect(response.parsed_body['id']).to eq(existing.id)
      expect(existing.reload.conversation_id).to eq(conversation.id)
    end

    it '404 sem o time Comercial' do
      comercial.destroy!
      post "/api/v1/accounts/#{account.id}/leads/encaminhar_comercial",
           params: { conversation_id: conversation.display_id },
           headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:not_found)
    end
  end

  describe 'GET /api/v1/accounts/{account}/leads (filtros)' do
    def ids(response)
      response.parsed_body['payload'].map { |l| l['id'] }
    end

    it 'expõe a temperatura no índice slim (cartão)' do
      account.leads.create!(name: 'Quente', lead_stage: novo, custom_attributes: { 'temperatura' => { 'nivel' => 'quente' } })
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      expect(response.parsed_body['payload'].pluck('temperatura')).to eq(['quente'])
    end

    it 'sem params retorna todos os leads' do
      a = account.leads.create!(name: 'A', lead_stage: novo)
      b = account.leads.create!(name: 'B', lead_stage: novo)
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      expect(ids(response)).to contain_exactly(a.id, b.id)
    end

    it 'index é slim (sem custom_attributes); show traz o jsonb completo' do
      lead = account.leads.create!(name: 'A', lead_stage: novo, custom_attributes: { 'colheita_status' => { 'x' => true } })
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      expect(response.parsed_body['payload'].first).not_to have_key('custom_attributes')
      get "/api/v1/accounts/#{account.id}/leads/#{lead.id}", headers: admin.create_new_auth_token
      expect(response.parsed_body['custom_attributes']).to eq('colheita_status' => { 'x' => true })
    end

    it 'expõe follow_up_count e follow_up_last_at também no índice slim (badge do card)' do
      account.leads.create!(name: 'A', lead_stage: novo,
                            custom_attributes: { 'follow_up' => { 'tentativas' => 2, 'ultima_em' => '2026-07-20T11:00:00Z' } })
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      row = response.parsed_body['payload'].first
      expect(row['follow_up_count']).to eq(2)
      expect(row['follow_up_last_at']).to eq('2026-07-20T11:00:00Z')
      expect(row).not_to have_key('custom_attributes')
    end

    it 'expõe next_task_due_at e next_task_title da tarefa aberta mais próxima no índice slim' do
      lead = account.leads.create!(name: 'A', lead_stage: novo)
      create(:lead_task, account: account, lead: lead, title: 'Depois', due_at: 3.days.from_now)
      create(:lead_task, account: account, lead: lead, title: 'Ligar pós-perícia', due_at: 1.day.from_now)
      create(:lead_task, account: account, lead: lead, title: 'Feita', due_at: 1.hour.from_now, completed_at: Time.current)
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      row = response.parsed_body['payload'].first
      expect(row['next_task_title']).to eq('Ligar pós-perícia')
      expect(Time.zone.parse(row['next_task_due_at'])).to be_within(1.minute).of(1.day.from_now)
    end

    it 'lead sem tarefa aberta expõe next_task_due_at e next_task_title nulos' do
      account.leads.create!(name: 'A', lead_stage: novo)
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      row = response.parsed_body['payload'].first
      expect(row['next_task_due_at']).to be_nil
      expect(row['next_task_title']).to be_nil
    end

    it 'expõe o bloco sla calculado da conversa no índice slim' do
      inbox = create(:inbox, account: account, auto_create_lead: true, first_response_sla_minutes: 60)
      conversation = create(:conversation, account: account, inbox: inbox)
      account.leads.create!(name: 'A', lead_stage: novo, conversation_id: conversation.id)
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      sla = response.parsed_body['payload'].first['sla']
      expect(sla['minutes']).to eq(60)
      expect(Time.zone.parse(sla['due_at'])).to be_within(1.minute).of(conversation.created_at + 60.minutes)
      expect(sla['replied_at']).to be_nil
    end

    it 'lead sem conversa ou com inbox sem auto_create_lead expõe sla nulo' do
      inbox = create(:inbox, account: account, auto_create_lead: false, first_response_sla_minutes: 60)
      conversation = create(:conversation, account: account, inbox: inbox)
      account.leads.create!(name: 'Sem conversa', lead_stage: novo)
      account.leads.create!(name: 'Inbox comum', lead_stage: novo, conversation_id: conversation.id)
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      expect(response.parsed_body['payload'].pluck('sla')).to eq([nil, nil])
    end

    it 'lead sem retomadas expõe follow_up_count zero' do
      account.leads.create!(name: 'A', lead_stage: novo)
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      expect(response.parsed_body['payload'].first['follow_up_count']).to eq(0)
    end

    it 'expõe docs_received e docs_total também no índice slim (badge do card)' do
      thesis = create(:thesis, account: account)
      doc_item = create(:thesis_item, thesis: thesis, section: 'documento', content: 'RG')
      create(:thesis_item, thesis: thesis, section: 'colheita', content: 'Renda')
      account.leads.create!(name: 'A', lead_stage: novo, thesis: thesis,
                            custom_attributes: { 'doc_status' => { doc_item.id.to_s => 'recebido' } })
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      row = response.parsed_body['payload'].first
      expect(row['docs_received']).to eq(1)
      expect(row['docs_total']).to eq(1)
      expect(row).not_to have_key('custom_attributes')
    end

    it 'expõe pendencias_docs no índice slim sem custom_attributes (chip Aguardando)' do
      account.leads.create!(name: 'A', lead_stage: novo, custom_attributes: { 'pendencias_docs' => %w[laudo CNIS] })
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      row = response.parsed_body['payload'].first
      expect(row['pendencias_docs']).to eq(%w[laudo CNIS])
      expect(row).not_to have_key('custom_attributes')
    end

    it 'lead sem tese expõe docs_received e docs_total zerados' do
      account.leads.create!(name: 'A', lead_stage: novo)
      get "/api/v1/accounts/#{account.id}/leads", headers: admin.create_new_auth_token
      row = response.parsed_body['payload'].first
      expect(row['docs_received']).to eq(0)
      expect(row['docs_total']).to eq(0)
    end

    it 'filtra por source' do
      a = account.leads.create!(name: 'A', lead_stage: novo, source: 'meta-ads')
      account.leads.create!(name: 'B', lead_stage: novo, source: 'indicacao')
      get "/api/v1/accounts/#{account.id}/leads",
          params: { source: 'meta-ads' },
          headers: admin.create_new_auth_token
      expect(ids(response)).to eq([a.id])
    end

    it 'filtra por channel' do
      a = account.leads.create!(name: 'A', lead_stage: novo, channel: 'meta_ads')
      account.leads.create!(name: 'B', lead_stage: novo, channel: 'indicacao')
      get "/api/v1/accounts/#{account.id}/leads",
          params: { channel: 'meta_ads' },
          headers: admin.create_new_auth_token
      expect(ids(response)).to eq([a.id])
    end

    it 'filtra por contact_id' do
      contact = create(:contact, account: account)
      a = account.leads.create!(name: 'A', lead_stage: novo, contact: contact)
      account.leads.create!(name: 'B', lead_stage: novo)
      get "/api/v1/accounts/#{account.id}/leads",
          params: { contact_id: contact.id },
          headers: admin.create_new_auth_token
      expect(ids(response)).to eq([a.id])
    end

    it 'filtra por agent_id casando sdr OU closer' do
      agent = create(:user, account: account, role: :agent)
      as_sdr = account.leads.create!(name: 'S', lead_stage: novo, sdr_id: agent.id)
      as_closer = account.leads.create!(name: 'C', lead_stage: novo, closer_id: agent.id)
      account.leads.create!(name: 'N', lead_stage: novo)
      get "/api/v1/accounts/#{account.id}/leads",
          params: { agent_id: agent.id },
          headers: admin.create_new_auth_token
      expect(ids(response)).to contain_exactly(as_sdr.id, as_closer.id)
    end

    it 'busca q por nome do lead mesmo sem contato' do
      hit = account.leads.create!(name: 'Joana Silva', lead_stage: novo)
      account.leads.create!(name: 'Outro', lead_stage: novo)
      get "/api/v1/accounts/#{account.id}/leads",
          params: { q: 'joana' },
          headers: admin.create_new_auth_token
      expect(ids(response)).to eq([hit.id])
    end

    describe 'limit (busca do Ctrl+K)' do
      def busca(params)
        get "/api/v1/accounts/#{account.id}/leads", params: params, headers: admin.create_new_auth_token
        response.parsed_body['payload'].pluck('name')
      end

      it 'com limit e q: quem começa com o termo primeiro, o resto pelo nome, até o limite', :aggregate_failures do
        ['Mariana Teste', 'Analia Lima', 'Bruna Silvana', 'Ana Beatriz', 'Outro'].each do |nome|
          account.leads.create!(name: nome, lead_stage: novo)
        end
        expect(busca(q: 'ana', limit: 3)).to eq(['Ana Beatriz', 'Analia Lima', 'Bruna Silvana'])
        expect(busca(q: 'ana').size).to eq(4)
      end

      it 'lead sem nome (achado pelo contato) vai para o fim, não para o topo' do
        contato = create(:contact, account: account, name: 'Ana Contato')
        account.leads.create!(name: nil, lead_stage: novo, contact: contato)
        account.leads.create!(name: 'Mariana Teste', lead_stage: novo)
        account.leads.create!(name: 'Ana Beatriz', lead_stage: novo)
        expect(busca(q: 'ana', limit: 20)).to eq(['Ana Beatriz', 'Mariana Teste', nil])
      end

      it 'limit nunca passa de 20' do
        21.times { |i| account.leads.create!(name: "Ana #{i}", lead_stage: novo) }
        expect(busca(q: 'ana', limit: 500).size).to eq(20)
      end
    end

    it 'busca q por telefone formatado casando os dígitos do E.164' do
      contato = create(:contact, account: account, phone_number: '+5548998123456')
      hit = account.leads.create!(name: 'Fulano', lead_stage: novo, contact: contato)
      account.leads.create!(name: 'Outro', lead_stage: novo)
      ['(48) 99812-3456', '99812-3456'].each do |q|
        get "/api/v1/accounts/#{account.id}/leads", params: { q: q }, headers: admin.create_new_auth_token
        expect(ids(response)).to eq([hit.id])
      end
    end

    it 'filtra por lead_stage_id' do
      a = account.leads.create!(name: 'A', lead_stage: qualif)
      account.leads.create!(name: 'B', lead_stage: novo)
      get "/api/v1/accounts/#{account.id}/leads",
          params: { lead_stage_id: qualif.id },
          headers: admin.create_new_auth_token
      expect(ids(response)).to eq([a.id])
    end

    it 'filtra por created_after' do
      recente = account.leads.create!(name: 'Recente', lead_stage: novo)
      antigo = account.leads.create!(name: 'Antigo', lead_stage: novo)
      antigo.update_column(:created_at, 10.days.ago) # rubocop:disable Rails/SkipsModelValidations
      get "/api/v1/accounts/#{account.id}/leads",
          params: { created_after: 2.days.ago.to_date.to_s },
          headers: admin.create_new_auth_token
      expect(ids(response)).to eq([recente.id])
    end

    it 'data inválida em created_after/created_before responde 422, não 500', :aggregate_failures do
      [{ created_after: 'ontem' }, { created_before: 'ontem' }, { created_after: ['2026-01-01'] }, { created_before: '1' * 500 }].each do |filtro|
        get "/api/v1/accounts/#{account.id}/leads", params: filtro, headers: admin.create_new_auth_token
        expect(response).to have_http_status(:unprocessable_entity)
        expect(response.parsed_body['error']).to eq('DATA_INVALIDA')
      end
    end

    it 'filtra por created_before' do
      antigo = account.leads.create!(name: 'Antigo', lead_stage: novo)
      antigo.update_column(:created_at, 10.days.ago) # rubocop:disable Rails/SkipsModelValidations
      account.leads.create!(name: 'Recente', lead_stage: novo)
      get "/api/v1/accounts/#{account.id}/leads", params: { created_before: 2.days.ago.to_date.to_s }, headers: admin.create_new_auth_token
      expect(ids(response)).to eq([antigo.id])
    end

    it 'filtra por stalled numa etapa com stalled_after_days' do
      parado = account.leads.create!(name: 'Parado', lead_stage: qualif)
      parado.update_column(:stage_entered_at, 10.days.ago) # rubocop:disable Rails/SkipsModelValidations
      account.leads.create!(name: 'Fresco', lead_stage: qualif)
      get "/api/v1/accounts/#{account.id}/leads",
          params: { stalled: 'true' },
          headers: admin.create_new_auth_token
      expect(ids(response)).to eq([parado.id])
    end

    it 'filtra por no_open_task' do
      sem_tarefa = account.leads.create!(name: 'Livre', lead_stage: novo)
      com_tarefa = account.leads.create!(name: 'Ocupado', lead_stage: novo)
      create(:lead_task, account: account, lead: com_tarefa)
      get "/api/v1/accounts/#{account.id}/leads",
          params: { no_open_task: 'true' },
          headers: admin.create_new_auth_token
      expect(ids(response)).to eq([sem_tarefa.id])
    end

    describe 'atalhos dos KPIs do Centro de Comando' do
      around { |example| travel_to(Time.utc(2026, 10, 7, 13, 0, 0)) { example.run } } # quarta, 10h em São Paulo

      def leads_with(params)
        get "/api/v1/accounts/#{account.id}/leads", params: params, headers: admin.create_new_auth_token
        ids(response)
      end

      it 'filtra por overdue_task (tarefa aberta já vencida)' do
        vencida = account.leads.create!(name: 'Vencida', lead_stage: novo)
        create(:lead_task, account: account, lead: vencida, due_at: 1.hour.ago)
        futura = account.leads.create!(name: 'Futura', lead_stage: novo)
        create(:lead_task, account: account, lead: futura, due_at: 1.day.from_now)
        feita = account.leads.create!(name: 'Feita', lead_stage: novo)
        create(:lead_task, account: account, lead: feita, due_at: 1.hour.ago, completed_at: Time.current)
        expect(leads_with(overdue_task: 'true')).to eq([vencida.id])
      end

      it 'filtra por task_due_today no dia de São Paulo' do
        hoje = account.leads.create!(name: 'Hoje', lead_stage: novo)
        create(:lead_task, account: account, lead: hoje, due_at: Time.utc(2026, 10, 8, 2, 0, 0)) # 23h SP de 07/10
        amanha = account.leads.create!(name: 'Amanhã', lead_stage: novo)
        create(:lead_task, account: account, lead: amanha, due_at: Time.utc(2026, 10, 8, 4, 0, 0)) # 01h SP de 08/10
        expect(leads_with(task_due_today: 'true')).to eq([hoje.id])
      end

      it 'filtra por won_since (desde 00h da data em São Paulo) junto com a etapa' do
        ganho = account.lead_stages.find_by(is_won: true)
        da_semana = account.leads.create!(name: 'Semana', lead_stage: ganho)
        antigo = account.leads.create!(name: 'Antigo', lead_stage: ganho)
        antigo.update_column(:won_at, Time.utc(2026, 10, 5, 2, 0, 0)) # rubocop:disable Rails/SkipsModelValidations
        account.leads.create!(name: 'Aberto', lead_stage: novo)
        expect(leads_with(won_since: '2026-10-05', lead_stage_id: ganho.id)).to eq([da_semana.id])
      end

      it 'filtra por new_from_lp com a mesma regra do radar (LP, 48h, ninguém tocou)' do
        da_lp = account.leads.create!(name: 'LP', lead_stage: novo, source: 'lp-auxilio')
        tocado = account.leads.create!(name: 'Tocado', lead_stage: novo, source: 'lp-auxilio')
        create(:lead_task, account: account, lead: tocado)
        account.leads.create!(name: 'Sem fonte', lead_stage: novo)
        expect(leads_with(new_from_lp: 'true')).to eq([da_lp.id])
      end

      # RS-29: o número do Painel do time abre o Funil com a mesma regra do KPI.
      it 'filtra por sem_resposta (conversa de lead aberta, sem 1ª resposta, +1h comercial)' do
        inbox = create(:inbox, account: account, auto_create_lead: true)
        parada, recente = Array.new(2) { create(:conversation, account: account, inbox: inbox) }
        parada.update_columns(created_at: 4.hours.ago) # rubocop:disable Rails/SkipsModelValidations
        recente.update_columns(created_at: 10.minutes.ago) # rubocop:disable Rails/SkipsModelValidations
        esperando = account.leads.create!(name: 'Esperando', lead_stage: novo, conversation: parada)
        account.leads.create!(name: 'Recente', lead_stage: novo, conversation: recente)
        account.leads.create!(name: 'Sem conversa', lead_stage: novo)
        expect(leads_with(sem_resposta: 'true')).to eq([esperando.id])
      end

      it 'filtra por vou_pensar_sem_retorno no período (fim exclusivo), só as marcas com +48h sem retomada', :aggregate_failures do
        marcar = lambda do |nome, quando|
          account.leads.create!(name: nome, lead_stage: novo).tap do |alvo|
            alvo.lead_activities.create!(account: account, kind: 'vou_pensar', created_at: quando)
          end
        end
        parado = marcar.call('Parado', 3.days.ago)
        marcar.call('No prazo', 1.hour.ago)
        marcar.call('Mês passado', Time.utc(2026, 9, 20, 13, 0, 0))
        retomado = marcar.call('Retomado', 3.days.ago)
        create(:lead_task, account: account, lead: retomado, kind: 'follow_up', due_at: Time.current, created_at: 2.days.ago)
        expect(leads_with(vou_pensar_sem_retorno: '2026-10-01..2026-11-01')).to eq([parado.id])
        # data única, malformada ou invertida = sem filtro (nunca intervalo sem fim)
        todos = account.leads.pluck(:id)
        %w[lixo 2026-10-01 2026-10-01.. 2026-13-01..2026-11-01 2026-11-01..2026-10-01].each do |valor|
          expect(leads_with(vou_pensar_sem_retorno: valor)).to match_array(todos), valor
        end
      end

      it 'filtra pelo papel em foco: sdr_ids só olha o SDR e closer_ids só o Closer', :aggregate_failures do
        ana = create(:user, account: account, role: :agent)
        bia = create(:user, account: account, role: :agent)
        de_ana = account.leads.create!(name: 'SDR Ana', lead_stage: novo, sdr: ana)
        ana_closer = account.leads.create!(name: 'Closer Ana', lead_stage: novo, closer: ana)
        de_bia = account.leads.create!(name: 'SDR Bia', lead_stage: novo, sdr: bia)
        expect(leads_with(sdr_ids: ana.id.to_s)).to eq([de_ana.id])
        expect(leads_with(sdr_ids: "#{ana.id},#{bia.id}")).to contain_exactly(de_ana.id, de_bia.id)
        expect(leads_with(closer_ids: ana.id.to_s)).to eq([ana_closer.id])
        expect(leads_with(sdr_ids: 'abc')).to eq([])
      end
    end

    describe 'janela de 90 dias dos ganhos/perdidos' do
      let(:ganho) { account.lead_stages.find_by(is_won: true) }
      let!(:aberto_antigo) { travel_to(200.days.ago) { account.leads.create!(name: 'Aberto antigo', lead_stage: novo) } }
      let!(:ganho_recente) { travel_to(10.days.ago) { account.leads.create!(name: 'Ganho recente', lead_stage: ganho) } }
      let!(:ganho_antigo) { travel_to(120.days.ago) { account.leads.create!(name: 'Ganho antigo', lead_stage: ganho) } }
      let!(:perdido_recente) { travel_to(5.days.ago) { account.leads.create!(name: 'Perdido recente', lead_stage: perdido, lost_reason: 'x') } }
      let!(:perdido_antigo) { travel_to(150.days.ago) { account.leads.create!(name: 'Perdido antigo', lead_stage: perdido, lost_reason: 'x') } }

      def leads_with(params = {})
        get "/api/v1/accounts/#{account.id}/leads", params: params, headers: admin.create_new_auth_token
        ids(response)
      end

      it 'por padrão traz abertos de qualquer idade e só fechados dos últimos 90 dias' do
        expect(leads_with).to contain_exactly(aberto_antigo.id, ganho_recente.id, perdido_recente.id)
      end

      it 'closed_all traz todos os fechados' do
        expect(leads_with(closed_all: 'true'))
          .to contain_exactly(aberto_antigo.id, ganho_recente.id, ganho_antigo.id, perdido_recente.id, perdido_antigo.id)
      end

      it 'won_since anterior à janela não é cortado' do
        since = 130.days.ago.in_time_zone('America/Sao_Paulo').to_date.iso8601
        expect(leads_with(won_since: since)).to contain_exactly(ganho_recente.id, ganho_antigo.id)
      end

      it 'filtro pela etapa ganha traz o histórico da etapa' do
        expect(leads_with(lead_stage_id: ganho.id)).to contain_exactly(ganho_recente.id, ganho_antigo.id)
      end

      it 'busca por nome acha o fechado antigo' do
        expect(leads_with(q: 'Perdido antigo')).to eq([perdido_antigo.id])
      end

      # "N de M" do Funil (FU-03): M = o quadro sem os filtros, no mesmo universo do N (janela de 90 dias ou não).
      it 'meta.total_quadro conta o quadro sem filtro, na janela de 90 dias', :aggregate_failures do
        leads_with
        expect(response.parsed_body.dig('meta', 'total_quadro')).to eq(3)
        leads_with(source: 'lp-meta')
        expect(response.parsed_body.dig('meta', 'total_quadro')).to eq(3)
      end

      it 'filtro que fura a janela (busca, etapa, closed_all) conta o M também sem a janela', :aggregate_failures do
        leads_with(q: 'Perdido antigo')
        expect(response.parsed_body.dig('meta', 'total_quadro')).to eq(5)
        leads_with(closed_all: 'true')
        expect(response.parsed_body.dig('meta', 'total_quadro')).to eq(5)
      end

      it 'a busca do Ctrl+K (limit) não conta o total' do
        leads_with(q: 'Ganho', limit: 5)
        expect(response.parsed_body).not_to have_key('meta')
      end
    end
  end

  describe 'trava de motivo de perda no update' do
    it 'bloqueia mover para etapa perdida sem motivo com 422', :aggregate_failures do
      lead = create(:lead, account: account, lead_stage: novo, name: 'Sem motivo')
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { lead_stage_id: perdido.id },
            headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['message']).to eq('Escolha o motivo da perda para marcar o lead como perdido.')
      expect(lead.reload.lead_stage).to eq(novo)
    end

    it 'não deixa apagar o motivo de quem já está perdido', :aggregate_failures do
      lead = create(:lead, account: account, lead_stage: perdido, lost_reason: 'Honorário')
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { lost_reason: '' }, headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unprocessable_entity)
      expect(lead.reload.lost_reason).to eq('Honorário')
    end

    it 'permite mover para etapa perdida com motivo e grava lost_at', :aggregate_failures do
      lead = create(:lead, account: account, lead_stage: novo, name: 'Com motivo')
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { lead_stage_id: perdido.id, lost_reason: 'Honorário' },
            headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      lead.reload
      expect(lead.lead_stage).to eq(perdido)
      expect(lead.lost_at).to be_present
    end

    it 'grava do jsonb só o que é da tela; chave de serviço vinda do cliente é descartada', :aggregate_failures do
      lead = create(:lead, account: account, lead_stage: novo, custom_attributes: { 'zapsign' => { 'status' => 'pending' } })
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { custom_attributes: { nps: { score: 9 }, zapsign: { status: 'signed' }, advbox: { lawsuits_id: 1 } } },
            headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      expect(lead.reload.custom_attributes).to eq('nps' => { 'score' => 9 }, 'zapsign' => { 'status' => 'pending' })
    end

    it 'update parcial de custom_attributes faz merge — não apaga as demais chaves' do
      lead = create(:lead, account: account, lead_stage: novo,
                           custom_attributes: { 'colheita_status' => { 'a' => true }, 'advbox' => { 'lawsuits_id' => 9 } })
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { custom_attributes: { doc_status: { 'rg' => true } } },
            headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      expect(lead.reload.custom_attributes).to eq(
        'colheita_status' => { 'a' => true }, 'advbox' => { 'lawsuits_id' => 9 }, 'doc_status' => { 'rg' => true }
      )
    end
  end

  describe 'DELETE /leads/:id (excluir: só o administrador)' do
    let(:agent) { create(:user, account: account, role: :agent) }
    let!(:lead) { create(:lead, account: account, lead_stage: novo) }

    it 'agente recebe 401 e o lead fica', :aggregate_failures do
      delete "/api/v1/accounts/#{account.id}/leads/#{lead.id}", headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
      expect(Lead.where(id: lead.id)).to exist
    end

    it 'admin exclui o lead com atividades, notas e sugestões; o Registro de ações guarda a exclusão', :aggregate_failures do
      lead.lead_notes.create!(account: account, user: admin, body: 'nota')
      create(:copilot_suggestion, account: account, lead: lead)
      expect(lead.lead_activities.where(kind: 'created')).to exist

      delete "/api/v1/accounts/#{account.id}/leads/#{lead.id}", headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:ok)
      expect(Lead.where(id: lead.id)).not_to exist
      expect(LeadActivity.where(lead_id: lead.id)).to be_empty
      expect(Audited::Audit.where(auditable_type: 'Lead', auditable_id: lead.id, action: 'destroy')).to exist
    end
  end

  describe 'visibilidade do lead (LeadPolicy::Scope)' do
    let(:agent) { create(:user, account: account, role: :agent) }
    let(:inbox) { create(:inbox, account: account) }
    let!(:alheio) { create(:lead, account: account, lead_stage: novo, name: 'Alheio') }
    let!(:da_caixa) { create(:lead, account: account, lead_stage: novo, conversation: create(:conversation, account: account, inbox: inbox)) }

    def listar(user)
      get "/api/v1/accounts/#{account.id}/leads", headers: user.create_new_auth_token, as: :json
      response.parsed_body['payload'].pluck('id')
    end

    it 'agente sem visão total lista, abre e altera só o lead da conversa que ele vê', :aggregate_failures do
      create(:inbox_member, inbox: inbox, user: agent)
      expect(listar(agent)).to include(da_caixa.id)
      expect(listar(agent)).not_to include(alheio.id)

      get "/api/v1/accounts/#{account.id}/leads/#{alheio.id}", headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
      patch "/api/v1/accounts/#{account.id}/leads/#{alheio.id}", params: { name: 'X' }, headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
      expect(alheio.reload.name).to eq 'Alheio'

      get "/api/v1/accounts/#{account.id}/leads/#{da_caixa.id}", headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
    end

    it 'cliente ganho fica visível pro jurídico (passagem do caso)' do
      alheio.update_column(:won_at, Time.current) # rubocop:disable Rails/SkipsModelValidations -- sem os efeitos do ganho
      get "/api/v1/accounts/#{account.id}/leads/#{alheio.id}", headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
    end

    it 'o Resumo da IA (resumo_ia) só sai para quem vê a conversa do lead', :aggregate_failures do
      da_caixa.update_column(:won_at, Time.current) # rubocop:disable Rails/SkipsModelValidations -- sem os efeitos do ganho
      da_caixa.gravar_resumo_ia!('resumo com dado sensível', autor: admin.name)

      get "/api/v1/accounts/#{account.id}/leads/#{da_caixa.id}", headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      expect(response.parsed_body['custom_attributes']).not_to have_key('resumo_ia')

      create(:inbox_member, inbox: inbox, user: agent)
      get "/api/v1/accounts/#{account.id}/leads/#{da_caixa.id}", headers: agent.create_new_auth_token, as: :json
      expect(response.parsed_body.dig('custom_attributes', 'resumo_ia', 'texto')).to eq('resumo com dado sensível')
    end

    it 'SDR e admin veem todos', :aggregate_failures do
      create(:team_member, team: create(:team, account: account, name: 'sdr'), user: agent)
      expect(listar(agent)).to include(alheio.id, da_caixa.id)
      expect(listar(admin)).to include(alheio.id, da_caixa.id)
    end

    it 'não abre o lead de conversa que o agente não vê (nem cria lead nela)' do
      post "/api/v1/accounts/#{account.id}/leads/for_conversation",
           params: { conversation_id: da_caixa.conversation.display_id }, headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe 'vendedor vê o funil todo, mas só altera o lead dele' do
    let(:ana) { create(:user, account: account, role: :agent) }
    let(:bia) { create(:user, account: account, role: :agent) }
    let(:time_closer) { create(:team, account: account, name: 'closer') }
    let(:perda) { { lead_stage_id: perdido.id, lost_reason: 'Sem interesse' } }

    before { [ana, bia].each { |pessoa| create(:team_member, team: time_closer, user: pessoa) } }

    def alterar(lead, user, params)
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}", params: params, headers: user.create_new_auth_token, as: :json
    end

    it 'Closer não move para Perdido o lead de outro Closer, mas abre', :aggregate_failures do
      lead = create(:lead, account: account, lead_stage: novo, closer: bia)
      alterar(lead, ana, perda)
      expect(response).to have_http_status(:unauthorized)
      expect(lead.reload.lead_stage).to eq(novo)

      get "/api/v1/accounts/#{account.id}/leads/#{lead.id}", headers: ana.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
    end

    it 'Closer altera o lead dele e o lead ainda sem Closer', :aggregate_failures do
      dela = create(:lead, account: account, lead_stage: novo, closer: ana)
      sem_closer = create(:lead, account: account, lead_stage: novo, sdr: bia)
      [dela, sem_closer].each do |lead|
        alterar(lead, ana, { name: 'Editado' })
        expect(lead.reload.name).to eq('Editado')
      end
    end

    it 'Closer não cria nem apaga tarefa no lead de outro Closer', :aggregate_failures do
      lead = create(:lead, account: account, lead_stage: novo, closer: bia)
      tarefa = create(:lead_task, account: account, lead: lead)
      post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/tasks",
           params: { title: 'Ligar', due_at: 1.day.from_now }, headers: ana.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
      delete "/api/v1/accounts/#{account.id}/leads/#{lead.id}/tasks/#{tarefa.id}", headers: ana.create_new_auth_token, as: :json
      expect(response).to have_http_status(:unauthorized)
      expect(lead.lead_tasks.count).to eq(1)
    end

    it 'ação em lote pula o lead de outro Closer' do
      dela = create(:lead, account: account, lead_stage: novo, closer: ana)
      da_bia = create(:lead, account: account, lead_stage: novo, closer: bia)
      expect do
        post "/api/v1/accounts/#{account.id}/bulk_actions", headers: ana.create_new_auth_token,
                                                            params: { type: 'Lead', ids: [dela.id, da_bia.id], fields: perda }
      end.to have_enqueued_job(Ramon::LeadBulkActionJob).with(account.id, ana.id, hash_including('ids' => [dela.id]))
    end
  end

  describe 'tese travada depois do contrato apto (a comissão sai da tese)' do
    let(:closer) { create(:user, account: account, role: :agent) }
    let(:menor) { create(:thesis, account: account, name: 'Tese de comissão menor') }
    let(:maior) { create(:thesis, account: account, name: 'Tese de comissão maior') }
    let(:lead) { create(:lead, account: account, lead_stage: novo, thesis: menor, closer: closer) }

    before { create(:team_member, team: create(:team, account: account, name: 'closer'), user: closer) }

    def trocar_tese(user)
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}", params: { thesis_id: maior.id }, headers: user.create_new_auth_token, as: :json
    end

    it 'antes do apto o Closer troca a tese' do
      trocar_tese(closer)
      expect(lead.reload.thesis).to eq(maior)
    end

    it 'depois do apto o Closer recebe 422 e a tese fica', :aggregate_failures do
      lead.update_column(:apto_em, Time.current) # rubocop:disable Rails/SkipsModelValidations
      trocar_tese(closer)
      expect(response).to have_http_status(:unprocessable_entity)
      expect(lead.reload.thesis).to eq(menor)
    end

    it 'depois do apto o gestor troca, e a troca fica no Registro de ações', :aggregate_failures do
      lead.update_column(:apto_em, Time.current) # rubocop:disable Rails/SkipsModelValidations
      trocar_tese(admin)
      expect(lead.reload.thesis).to eq(maior)
      expect(lead.audits.last.audited_changes).to include('thesis_id' => [menor.id, maior.id])
    end
  end

  describe 'papéis: só o gestor troca SDR/Closer' do
    let(:agent) { create(:user, account: account, role: :agent) }
    let(:lead) { create(:lead, account: account, lead_stage: novo) }

    # Comercial tem visão total do funil (LeadPolicy); sdr/closer mexeriam na distribuição automática.
    before { create(:team_member, team: create(:team, account: account, name: 'comercial'), user: agent) }

    it 'agente recebe 403 ao trocar o SDR', :aggregate_failures do
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { sdr_id: agent.id }, headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:forbidden)
      expect(lead.reload.sdr_id).to be_nil
    end

    it 'agente edita o resto mandando o mesmo SDR de volta' do
      lead.update!(sdr_id: agent.id)
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { sdr_id: agent.id, name: 'Novo nome' }, headers: agent.create_new_auth_token, as: :json
      expect(lead.reload.name).to eq('Novo nome')
    end

    it 'gestor troca o Closer' do
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { closer_id: agent.id }, headers: admin.create_new_auth_token, as: :json
      expect(lead.reload.closer_id).to eq(agent.id)
    end

    it 'agente criando lead não escolhe dono (ignorado)' do
      post "/api/v1/accounts/#{account.id}/leads",
           params: { name: 'X', lead_stage_id: novo.id, closer_id: agent.id }, headers: agent.create_new_auth_token, as: :json
      expect(account.leads.find_by(name: 'X').closer_id).to be_nil
    end
  end

  describe 'POST /leads/:id/reuniao (reunião qualificada)' do
    let(:closer) { create(:user, account: account, role: :agent) }
    let(:outro) { create(:user, account: account, role: :agent) }
    let(:lead) { create(:lead, account: account, lead_stage: novo) }
    let(:proposta) { account.lead_stages.find_by(label: 'fase-negociacao') }

    def registrar(user, resultado = 'qualificada')
      post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/reuniao",
           params: { resultado: resultado }, headers: user.create_new_auth_token, as: :json
    end

    def na_agenda(user: closer) = create(:lead_task, account: account, lead: lead, user: user, kind: 'meeting', due_at: 1.hour.ago)

    it 'sem reunião na agenda o Closer não registra resultado (422); o gestor registra', :aggregate_failures do
      lead.update!(closer: closer)
      registrar(closer)
      expect(response).to have_http_status(:unprocessable_entity)
      expect(lead.reload.reuniao_resultado).to be_nil

      registrar(admin)
      expect(lead.reload.reuniao_resultado).to eq('qualificada')
    end

    it 'reunião que a IA marcou segue da IA mesmo cancelada e remarcada à mão (não paga o SDR)', :aggregate_failures do
      lead.update!(closer: closer)
      Ramon::ReuniaoAgendamento.call(lead: lead, starts_at: 1.day.from_now, title: 'Reunião', user: nil)
      Ramon::ReuniaoAgendamento.cancelar(task: lead.lead_tasks.find_by!(kind: 'meeting'), user: outro)
      lead.lead_tasks.destroy_all
      na_agenda(user: outro)
      registrar(closer)

      expect(lead.reload).to have_attributes(reuniao_resultado: 'qualificada', reuniao_pela_ia: true)
    end

    it 'outro lead do mesmo contato herda a origem da IA (lead duplicado não lava a reunião)' do
      contato = create(:contact, account: account)
      antigo = create(:lead, account: account, lead_stage: novo, contact: contato)
      antigo.marcar_reuniao_da_ia!
      lead.update!(closer: closer, contact: contato)
      na_agenda(user: outro)
      registrar(closer)

      expect(lead.reload.reuniao_pela_ia).to be(true)
    end

    it 'resultado já registrado só o gestor corrige', :aggregate_failures do
      lead.update!(closer: closer, reuniao_resultado: 'nao_qualificada', reuniao_registrada_em: 3.days.ago)
      registrar(closer)
      expect(response).to have_http_status(:unprocessable_entity)
      expect(lead.reload.reuniao_resultado).to eq('nao_qualificada')

      registrar(admin)
      expect(lead.reload.reuniao_resultado).to eq('qualificada')
    end

    it 'reunião marcada por gente, sem IA no histórico, não é da IA' do
      lead.update!(closer: closer)
      na_agenda(user: outro)
      registrar(closer)

      expect(lead.reload.reuniao_pela_ia).to be(false)
    end

    it 'Closer do lead marca: grava, anda pra Proposta e registra a atividade', :aggregate_failures do
      lead.update!(closer: closer)
      na_agenda
      registrar(closer)

      expect(response).to have_http_status(:success)
      lead.reload
      expect(lead.reuniao_resultado).to eq('qualificada')
      expect(lead.reuniao_registrada_em).to be_present
      expect(lead.lead_stage).to eq(proposta)
      expect(lead.lead_activities.find_by(kind: 'reuniao_registrada').to_value).to eq('qualificada')
    end

    it 'conta sem a etapa Proposta: grava o resultado, não move e não quebra', :aggregate_failures do
      proposta.destroy!
      lead.update!(closer: closer)
      na_agenda
      registrar(closer)

      expect(response).to have_http_status(:success)
      expect(lead.reload).to have_attributes(reuniao_resultado: 'qualificada', lead_stage: novo)
    end

    it 'registrar com o lead em Assinatura não volta para Proposta', :aggregate_failures do
      assinatura = account.lead_stages.find_by!(label: 'fase-assinatura')
      lead.update!(closer: closer, lead_stage: assinatura)
      na_agenda
      registrar(closer)

      expect(response).to have_http_status(:success)
      expect(lead.reload).to have_attributes(lead_stage: assinatura, reuniao_resultado: 'qualificada', closer: closer)
    end

    it 'membro do time closer marca lead sem Closer e vira o Closer dele' do
      create(:team_member, team: create(:team, account: account, name: 'closer'), user: closer)
      na_agenda
      registrar(closer, 'nao_qualificada')

      expect(lead.reload.closer).to eq(closer)
    end

    it 'quem não é o Closer do lead recebe 401', :aggregate_failures do
      lead.update!(closer: closer)
      registrar(outro)

      expect(response).to have_http_status(:unauthorized)
      expect(lead.reload.reuniao_resultado).to be_nil
    end

    it 'correção mantém a 1ª data (mês da apuração não muda)' do
      lead.update!(closer: closer, reuniao_resultado: 'nao_qualificada', reuniao_registrada_em: 3.days.ago.change(usec: 0))
      expect { registrar(admin) }.not_to(change { lead.reload.reuniao_registrada_em })
    end

    it 'vou_pensar grava a marca à parte, sem mexer no resultado', :aggregate_failures do
      lead.update!(closer: closer)
      na_agenda
      post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/reuniao",
           params: { resultado: 'qualificada', vou_pensar: true }, headers: closer.create_new_auth_token, as: :json

      expect(lead.reload.reuniao_resultado).to eq('qualificada')
      expect(lead.lead_activities.where(kind: 'vou_pensar').count).to eq(1)
    end

    it 'resultado inválido dá 422' do
      registrar(admin, 'talvez')
      expect(response).to have_http_status(:unprocessable_entity)
    end

    it 'conclui a reunião de hoje e deixa a futura aberta', :aggregate_failures do
      lead.update!(closer: closer)
      hoje = create(:lead_task, account: account, lead: lead, kind: 'meeting', due_at: 1.hour.ago)
      futura = create(:lead_task, account: account, lead: lead, kind: 'meeting', due_at: 3.days.from_now)
      registrar(closer)

      expect(hoje.reload.completed_at).to be_present
      expect(futura.reload.completed_at).to be_nil
    end

    it 'com task_id conclui exatamente aquela reunião' do
      lead.update!(closer: closer)
      futura = create(:lead_task, account: account, lead: lead, kind: 'meeting', due_at: 3.days.from_now)
      post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/reuniao",
           params: { resultado: 'nao_qualificada', task_id: futura.id }, headers: closer.create_new_auth_token, as: :json

      expect(futura.reload.completed_at).to be_present
    end
  end

  describe 'docs_completos_em (base do contrato limpo)' do
    let(:thesis) { create(:thesis, account: account) }

    it 'carimba quando a checklist inteira fica recebida e apaga ao desmarcar', :aggregate_failures do
      ids = create_list(:thesis_item, 2, thesis: thesis, section: 'documento').map(&:id)
      lead = create(:lead, account: account, lead_stage: novo, thesis: thesis)
      todos = ids.index_with { 'recebido' }.transform_keys(&:to_s)

      lead.update!(custom_attributes: { 'doc_status' => todos })
      expect(lead.reload.docs_completos_em).to be_present

      lead.update!(custom_attributes: { 'doc_status' => todos.merge(ids.first.to_s => 'pendente') })
      expect(lead.reload.docs_completos_em).to be_nil
    end
  end

  describe 'valor estimado: flag de origem manual no PATCH' do
    it 'PATCH com value marca origem manual em custom_attributes' do
      lead = create(:lead, account: account, lead_stage: novo)
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { value: 4321 },
            headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      expect(lead.reload.custom_attributes.dig('valor_estimado', 'origem')).to eq('manual')
    end

    it 'PATCH sem value nao cria a flag' do
      lead = create(:lead, account: account, lead_stage: novo)
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { source: 'Meta Ads' },
            headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      expect(lead.reload.custom_attributes).not_to have_key('valor_estimado')
    end

    it 'PATCH com value e custom_attributes junto preserva as duas chaves (deep merge)' do
      lead = create(:lead, account: account, lead_stage: novo,
                           custom_attributes: { 'colheita_status' => { 'a' => true } })
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}",
            params: { value: 999, custom_attributes: { doc_status: { 'rg' => true } } },
            headers: admin.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      attrs = lead.reload.custom_attributes
      expect(attrs.dig('valor_estimado', 'origem')).to eq('manual')
      expect(attrs.dig('doc_status', 'rg')).to be(true)
      expect(attrs.dig('colheita_status', 'a')).to be(true)
    end
  end

  describe 'POST /api/v1/accounts/:account_id/leads/:id/portal_link' do
    it 'gera o token e devolve a URL pública completa; segunda chamada reusa o mesmo token' do
      lead = create(:lead, account: account, lead_stage: novo)
      post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/portal_link",
           headers: admin.create_new_auth_token, as: :json

      expect(response).to have_http_status(:success)
      url = response.parsed_body['url']
      expect(url).to include("/portal/#{lead.reload.portal_token}")

      post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/portal_link",
           headers: admin.create_new_auth_token, as: :json
      expect(response.parsed_body['url']).to eq(url)
    end

    it 'devolve 401 sem autenticação' do
      lead = create(:lead, account: account, lead_stage: novo)
      post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/portal_link", as: :json
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe 'POST /api/v1/accounts/:account_id/leads/:id/follow_up_draft' do
    let(:conversation) { create(:conversation, account: account) }
    let(:lead) { create(:lead, account: account, lead_stage: novo, conversation_id: conversation.id) }

    def post_draft(target = lead)
      post "/api/v1/accounts/#{account.id}/leads/#{target.id}/follow_up_draft",
           headers: admin.create_new_auth_token, as: :json
    end

    it 'enfileira o job de retomada e devolve 202' do
      expect { post_draft }.to have_enqueued_job(Ramon::FollowUpDraftJob).with(lead.id)
      expect(response).to have_http_status(:accepted)
    end

    it 'lead sem conversa → 422 no_conversation, sem enfileirar' do
      sem_conversa = create(:lead, account: account, lead_stage: novo)
      expect { post_draft(sem_conversa) }.not_to have_enqueued_job(Ramon::FollowUpDraftJob)
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body).to include('error' => 'FOLLOW_UP_NOT_ELIGIBLE', 'reason' => 'no_conversation')
    end

    it 'tarefa follow_up aberta → 422 open_follow_up, sem enfileirar' do
      lead.lead_tasks.create!(account: account, kind: 'follow_up', title: 'Ligar', due_at: 1.day.from_now)
      expect { post_draft }.not_to have_enqueued_job(Ramon::FollowUpDraftJob)
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['reason']).to eq('open_follow_up')
    end

    it 'retomada há menos de 5 dias → 422 recent_follow_up com data e dias' do
      lead.update!(custom_attributes: { 'follow_up' => { 'tentativas' => 1, 'ultima_em' => 2.days.ago.iso8601 } })
      expect { post_draft }.not_to have_enqueued_job(Ramon::FollowUpDraftJob)
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body).to include('reason' => 'recent_follow_up', 'days_ago' => 2, 'min_gap_days' => 5)
      expect(response.parsed_body['last_at']).to be_present
    end

    it 'retomada há mais de 5 dias → 202' do
      lead.update!(custom_attributes: { 'follow_up' => { 'tentativas' => 1, 'ultima_em' => 6.days.ago.iso8601 } })
      expect { post_draft }.to have_enqueued_job(Ramon::FollowUpDraftJob).with(lead.id)
      expect(response).to have_http_status(:accepted)
    end

    it 'devolve 401 sem autenticação' do
      lead = create(:lead, account: account, lead_stage: novo)
      post "/api/v1/accounts/#{account.id}/leads/#{lead.id}/follow_up_draft", as: :json
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe 'prioridade única' do
    let(:conversation) { create(:conversation, account: account) }
    let!(:lead) { create(:lead, account: account, conversation: conversation) }

    it 'PATCH priority no lead muda a conversa e devolve priority' do
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}", params: { priority: 'high' }, headers: admin.create_new_auth_token
      expect(conversation.reload.priority).to eq('high')
      expect(response.parsed_body['priority']).to eq('high')
      expect(response.parsed_body).not_to have_key('lead_priority_id')
    end

    it 'PATCH com prioridade fora da escala responde 422' do
      patch "/api/v1/accounts/#{account.id}/leads/#{lead.id}", params: { priority: 'altissima' }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:unprocessable_entity)
    end

    it 'POST cria o lead com a prioridade (Novo lead do funil)' do
      post "/api/v1/accounts/#{account.id}/leads",
           params: { name: 'Maria das Dores', lead_stage_id: account.lead_stages.find_by(name: 'Novo').id, priority: 'urgent' },
           headers: admin.create_new_auth_token, as: :json
      expect(Lead.find(response.parsed_body['id']).priority).to eq('urgent')
    end

    it 'filtra por priority' do
      create(:lead, account: account, priority: 'low')
      lead.update!(priority: 'high')
      get "/api/v1/accounts/#{account.id}/leads", params: { priority: 'high' }, headers: admin.create_new_auth_token
      expect(response.parsed_body['payload'].pluck('id')).to eq([lead.id])
    end

    it 'priority fora da escala no filtro não lista nada' do
      create(:lead, account: account, priority: 'low')
      get "/api/v1/accounts/#{account.id}/leads", params: { priority: 'xyz' }, headers: admin.create_new_auth_token
      expect(response.parsed_body['payload']).to be_empty
    end

    it 'toggle_priority na conversa muda a prioridade do lead' do
      post "/api/v1/accounts/#{account.id}/conversations/#{conversation.display_id}/toggle_priority",
           params: { priority: 'urgent' }, headers: admin.create_new_auth_token
      expect(lead.reload.priority).to eq('urgent')
    end
  end
end
