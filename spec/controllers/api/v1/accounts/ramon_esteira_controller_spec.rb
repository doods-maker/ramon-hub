require 'rails_helper'

RSpec.describe 'Ramon Esteira API', type: :request do
  let(:account) { create(:account) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_esteira" }
  let(:active_stage) { account.lead_stages.find_by(is_won: false, is_lost: false) }

  # Comercial tem visão total do funil (LeadPolicy::Scope).
  before { create(:team_member, team: create(:team, account: account, name: 'comercial'), user: agent) }

  describe 'GET /ramon_esteira' do
    def fila_de(user, params = {})
      get url, params: params, headers: user.create_new_auth_token
      response.parsed_body['board']['fila']
    end

    it 'returns the queue with items and the board' do
      lead = create(:lead, account: account, lead_stage: active_stage, value: 2000)
      create(:lead_task, account: account, lead: lead, title: 'Ligar', due_at: 2.days.ago)
      get url, headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      item = response.parsed_body['items'].first
      expect(item['lead_id']).to eq(lead.id)
      expect(item['reasons'].first['key']).to eq('TASK_OVERDUE')
      expect(response.parsed_body['board']).to include('total' => 1, 'value_sum' => 2000.0, 'done_today' => 0)
    end

    it 'agente sem visão total não recebe na fila o lead que não vê', :aggregate_failures do
      advogada = create(:user, account: account, role: :agent)
      lead = create(:lead, account: account, lead_stage: active_stage, value: 2000)
      create(:lead_task, account: account, lead: lead, title: 'Ligar', due_at: 2.days.ago)
      get url, headers: advogada.create_new_auth_token, as: :json
      expect(response.parsed_body['items']).to eq([])
      expect(response.parsed_body['board']).to include('total' => 0, 'value_sum' => 0)
    end

    it 'a fila padrão é "minha" para o SDR e "time" para o gestor; ?fila= troca (HJ-05)', :aggregate_failures do
      sdr = create(:user, account: account, role: :agent)
      create(:team_member, team: create(:team, account: account, name: 'sdr'), user: sdr)
      admin = create(:user, account: account, role: :administrator)
      create(:team_member, team: account.teams.find_by(name: 'sdr'), user: admin)
      expect(fila_de(sdr)).to eq('minha')
      expect(fila_de(sdr, fila: 'time')).to eq('time')
      expect(fila_de(admin)).to eq('time')
      expect(fila_de(agent)).to eq('time')
    end

    it 'denies a user without access to the account' do
      stranger = create(:user)
      get url, headers: stranger.create_new_auth_token, as: :json
      expect(response).not_to have_http_status(:success)
    end
  end

  describe 'POST /ramon_esteira/done' do
    it 'records an esteira_done activity for the lead' do
      lead = create(:lead, account: account, lead_stage: active_stage)
      post "#{url}/done", params: { lead_id: lead.id },
                          headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      activity = lead.lead_activities.where(kind: 'esteira_done').first
      expect(activity).to be_present
      expect(activity.user_id).to eq(agent.id)
    end

    it 'rejects a lead from another account' do
      other_lead = create(:lead)
      post "#{url}/done", params: { lead_id: other_lead.id },
                          headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:not_found)
    end
  end

  describe 'POST /ramon_esteira/snooze' do
    it 'pushes an existing task to tomorrow' do
      lead = create(:lead, account: account, lead_stage: active_stage)
      task = create(:lead_task, account: account, lead: lead, due_at: 3.days.ago)
      post "#{url}/snooze", params: { lead_id: lead.id, task_id: task.id },
                            headers: agent.create_new_auth_token, as: :json
      expect(response).to have_http_status(:success)
      expect(task.reload.due_at).to be > Time.current
      expect(task.due_at).to be < 2.days.from_now
    end

    it 'recusa adiar reunião (remarca no painel do lead)', :aggregate_failures do
      lead = create(:lead, account: account, lead_stage: active_stage)
      task = create(:lead_task, account: account, lead: lead, kind: 'meeting', due_at: 1.hour.ago)
      expect do
        post "#{url}/snooze", params: { lead_id: lead.id, task_id: task.id },
                              headers: agent.create_new_auth_token, as: :json
      end.not_to(change { task.reload.due_at })
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq('REUNIAO_REMARCAR')
    end

    it 'creates a follow-up task for tomorrow when the item has no task' do
      lead = create(:lead, account: account, lead_stage: active_stage)
      post "#{url}/snooze", params: { lead_id: lead.id },
                            headers: agent.create_new_auth_token, as: :json
      task = lead.lead_tasks.open_tasks.first
      expect(task.kind).to eq('follow_up')
      expect(task.due_at).to be > Time.current
    end

    it 'o lead parado adiado não volta na recarga, e adiar de novo não cria outra tarefa (HJ-01)', :aggregate_failures do
      lead = create(:lead, account: account, lead_stage: account.lead_stages.find_by(name: 'Novo'))
      lead.update_column(:stage_entered_at, 10.days.ago) # rubocop:disable Rails/SkipsModelValidations
      get url, headers: agent.create_new_auth_token, as: :json
      expect(response.parsed_body['items'].pluck('lead_id')).to eq([lead.id])

      2.times { post "#{url}/snooze", params: { lead_id: lead.id }, headers: agent.create_new_auth_token, as: :json }
      expect(lead.lead_tasks.open_tasks.count).to eq(1)

      get url, headers: agent.create_new_auth_token, as: :json
      expect(response.parsed_body['items']).to eq([])
    end

    it 'não cria "Retomar contato" quando o lead já tem outra tarefa aberta' do
      lead = create(:lead, account: account, lead_stage: active_stage)
      create(:lead_task, account: account, lead: lead, due_at: 3.days.from_now)
      expect do
        post "#{url}/snooze", params: { lead_id: lead.id }, headers: agent.create_new_auth_token, as: :json
      end.not_to change(LeadTask, :count)
    end

    it 'a tarefa do item vai para a data escolhida, na mesma hora (HJ-01)' do
      lead = create(:lead, account: account, lead_stage: active_stage)
      travel_to(Time.utc(2026, 12, 9, 13, 0, 0)) do
        task = create(:lead_task, account: account, lead: lead, due_at: Time.utc(2026, 12, 8, 17, 30, 0)) # 14h30 SP
        post "#{url}/snooze", params: { lead_id: lead.id, task_id: task.id, ate: '2026-12-14' },
                              headers: agent.create_new_auth_token, as: :json
        expect(task.reload.due_at).to eq(Time.utc(2026, 12, 14, 17, 30, 0))
      end
    end

    it 'vale até a data escolhida (ate), e data passada vira amanhã', :aggregate_failures do
      lead = create(:lead, account: account, lead_stage: active_stage)
      travel_to(Time.utc(2026, 12, 9, 13, 0, 0)) do
        post "#{url}/snooze", params: { lead_id: lead.id, ate: '2026-12-15' }, headers: agent.create_new_auth_token, as: :json
        post "#{url}/snooze", params: { lead_id: lead.id, ate: '2026-12-01' }, headers: agent.create_new_auth_token, as: :json
      end
      expect(lead.lead_activities.where(kind: 'esteira_adiado').pluck(:to_value)).to contain_exactly('2026-12-15', '2026-12-10')
    end
  end

  # HJ-12: o aviso do Feito e do Adiar tem "Desfazer".
  describe 'DELETE /ramon_esteira/desfazer' do
    let(:lead) { create(:lead, account: account, lead_stage: active_stage) }

    def fazer(acao, params = {})
      post "#{url}/#{acao}", params: { lead_id: lead.id }.merge(params), headers: agent.create_new_auth_token, as: :json
      response.parsed_body['atividade_id']
    end

    def desfazer(atividade_id, user = agent)
      delete "#{url}/desfazer", params: { atividade_id: atividade_id }, headers: user.create_new_auth_token, as: :json
    end

    it 'desfazer o Feito tira a atividade: o item volta à fila e à meta', :aggregate_failures do
      create(:lead_task, account: account, lead: lead, title: 'Ligar', due_at: 1.day.ago)
      desfazer(fazer('done'))

      expect(response).to have_http_status(:success)
      expect(lead.lead_activities.where(kind: 'esteira_done')).to be_empty
      get url, headers: agent.create_new_auth_token, as: :json
      expect(response.parsed_body['items'].pluck('lead_id')).to eq([lead.id])
      expect(response.parsed_body['board']['done_today']).to eq(0)
    end

    it 'desfazer o Adiar devolve a tarefa à data de antes e tira o adiamento', :aggregate_failures do
      task = create(:lead_task, account: account, lead: lead, due_at: Time.utc(2026, 12, 8, 17, 30, 0))
      travel_to(Time.utc(2026, 12, 9, 13, 0, 0)) do
        desfazer(fazer('snooze', task_id: task.id, ate: '2026-12-14'))
      end

      expect(response).to have_http_status(:success)
      expect(task.reload.due_at).to eq(Time.utc(2026, 12, 8, 17, 30, 0))
      expect(lead.lead_activities.where(kind: 'esteira_adiado')).to be_empty
    end

    it 'desfazer o Adiar sem tarefa apaga o "Retomar contato" e a atividade de tarefa criada', :aggregate_failures do
      atividade = fazer('snooze')
      expect(lead.lead_activities.where(kind: 'task_created').count).to eq(1)

      expect { desfazer(atividade) }.to change { lead.lead_tasks.open_tasks.count }.from(1).to(0)
      expect(lead.lead_activities.where(kind: 'task_created')).to be_empty
    end

    it 'o Feito de ontem não se desfaz: a meta do dia já fechou', :aggregate_failures do
      atividade = travel_to(1.day.ago) { fazer('done') }
      desfazer(atividade)

      expect(response).to have_http_status(:unprocessable_entity)
      expect(lead.lead_activities.where(kind: 'esteira_done').count).to eq(1)
    end

    it 'só quem fez desfaz, e só Feito ou Adiar', :aggregate_failures do
      outro = create(:user, account: account, role: :agent)
      desfazer(fazer('done'), outro)
      expect(response).to have_http_status(:not_found)

      nota = lead.lead_activities.create!(account: account, user: agent, kind: 'task_created', to_value: 'x')
      desfazer(nota.id)
      expect(response).to have_http_status(:not_found)
    end
  end
end
