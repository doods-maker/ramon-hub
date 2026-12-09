require 'rails_helper'

RSpec.describe RamonConversa do
  let(:account) { create(:account) }
  let!(:conversation) { create(:conversation, account: account) }
  let(:stage) { create(:lead_stage, account: account, name: 'Reunião marcada', color: '#6D28D9') }
  let(:thesis) { create(:thesis, account: account, name: 'Auxílio-acidente') }
  let(:sdr) { create(:user, account: account, name: 'Camila') }

  it 'sem lead, o bloco do lead é nil' do
    expect(conversation.ramon_lead_slim).to be_nil
  end

  it 'expõe etapa, cor, tese e SDR do lead da conversa' do
    create(:lead, account: account, conversation: conversation, lead_stage: stage, thesis: thesis, sdr: sdr)
    expect(conversation.reload.ramon_lead_slim).to include(
      stage_name: 'Reunião marcada', stage_color: '#6D28D9', thesis_name: 'Auxílio-acidente', sdr_name: 'Camila', closer_name: nil,
      sdr_id: sdr.id
    )
  end

  it 'vai no evento do websocket' do
    create(:lead, account: account, conversation: conversation, lead_stage: stage)
    expect(Conversations::EventDataPresenter.new(conversation.reload).push_data[:ramon_lead]).to include(stage_name: 'Reunião marcada')
  end

  describe 'prioridade única' do
    it 'mudar a da conversa muda a do lead' do
      lead = create(:lead, account: account, conversation: conversation)
      conversation.update!(priority: :high)
      expect(lead.reload.priority).to eq('high')
    end

    it 'tirar a da conversa tira a do lead' do
      lead = create(:lead, account: account, conversation: conversation, priority: 'high')
      conversation.update!(priority: nil)
      expect(lead.reload.priority).to be_nil
    end

    it 'conversa com dois leads: os dois acompanham' do
      leads = create_list(:lead, 2, account: account, conversation: conversation)
      conversation.update!(priority: :urgent)
      expect(leads.map { |l| l.reload.priority }).to eq(%w[urgent urgent])
    end

    it 'erro num lead não para os outros nem sobe' do
      leads = create_list(:lead, 2, account: account, conversation: conversation)
      chamadas = 0
      allow_any_instance_of(Lead).to receive(:update!).and_wrap_original do |original, *args, **kwargs| # rubocop:disable RSpec/AnyInstance
        chamadas += 1
        raise StandardError if chamadas == 1 # o 1º lead (find_each vai por id)

        original.call(*args, **kwargs)
      end
      expect { conversation.update!(priority: :urgent) }.not_to raise_error
      expect(leads.map { |l| l.reload.priority }).to eq([nil, 'urgent'])
    end

    it 'conversa sem lead muda a prioridade sem erro' do
      expect { conversation.update!(priority: :urgent) }.not_to raise_error
    end

    it 'histórico do lead registra a troca vinda da conversa uma vez só' do
      lead = create(:lead, account: account, conversation: conversation)
      expect { conversation.update!(priority: :high) }.to change { lead.lead_activities.where(kind: 'priority_changed').count }.by(1)
    end
  end

  describe 'na lista de conversas da API', type: :request do
    let(:agent) { create(:user, account: account, role: :administrator) }

    it 'devolve o lead enxuto de cada conversa' do
      create(:lead, account: account, conversation: conversation, lead_stage: stage, thesis: thesis)
      get "/api/v1/accounts/#{account.id}/conversations",
          params: { assignee_type: 'all' },
          headers: agent.create_new_auth_token,
          as: :json

      payload = response.parsed_body.dig('data', 'payload').first
      expect(payload['ramon_lead']).to include('stage_name' => 'Reunião marcada', 'thesis_name' => 'Auxílio-acidente')
    end
  end
end
