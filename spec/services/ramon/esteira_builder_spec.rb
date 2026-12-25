require 'rails_helper'

RSpec.describe Ramon::EsteiraBuilder do
  let(:account) { create(:account) }
  let(:active_stage) { account.lead_stages.find_by(is_won: false, is_lost: false) }

  def build
    described_class.new(account: account).perform
  end

  it 'lists overdue tasks with their reason, task_id and score' do
    lead = create(:lead, account: account, lead_stage: active_stage)
    task = create(:lead_task, account: account, lead: lead, title: 'Ligar', due_at: 2.days.ago)
    items = build[:items]
    expect(items.size).to eq(1)
    expect(items.first[:lead_id]).to eq(lead.id)
    expect(items.first[:task_id]).to eq(task.id)
    expect(items.first[:task_kind]).to eq(task.kind)
    expect(items.first[:reasons].first).to eq({ key: 'TASK_OVERDUE', params: { title: 'Ligar' } })
    expect(items.first[:score]).to eq(80)
  end

  it 'flags bleeding prescription as the most urgent reason' do
    create(:lead, account: account, lead_stage: active_stage,
                  dcb_em: 65.months.ago.to_date, benefit_monthly_value: 1350)
    item = build[:items].first
    expect(item[:score]).to eq(100)
    expect(item[:reasons].first[:key]).to eq('PRESCRIPTION_BLEEDING')
    expect(item[:reasons].first[:params]).to eq({ monthly: 1350.0 })
  end

  it 'flags upcoming prescription cliff without monthly value loss' do
    create(:lead, account: account, lead_stage: active_stage, dcb_em: 57.months.ago.to_date)
    item = build[:items].first
    expect(item[:reasons].first[:key]).to eq('PRESCRIPTION_SOON')
    expect(item[:reasons].first[:params][:months]).to be_between(1, 6)
    expect(item[:score]).to eq(85)
  end

  it 'merges multiple sources into one item with reasons sorted by urgency' do
    lead = create(:lead, account: account, lead_stage: account.lead_stages.find_by(name: 'Novo'),
                         dcb_em: 65.months.ago.to_date, benefit_monthly_value: 1350)
    lead.update_column(:stage_entered_at, 10.days.ago) # rubocop:disable Rails/SkipsModelValidations
    create(:lead_task, account: account, lead: lead, due_at: 1.day.ago)
    items = build[:items]
    expect(items.size).to eq(1)
    expect(items.first[:reasons].pluck(:key)).to eq(%w[PRESCRIPTION_BLEEDING TASK_OVERDUE STALLED])
    expect(items.first[:score]).to eq(100)
  end

  it 'lists fresh landing-page leads, but not awaiting_human triages (triagem IA aposentada)' do
    lp_lead = create(:lead, account: account, lead_stage: active_stage, source: 'lp-auxilio-acidente')
    triaged = create(:lead, account: account, lead_stage: active_stage, name: 'Triado')
    triage = triaged.lead_triages.create!(account: account)
    triage.update_column(:status, 'awaiting_human') # rubocop:disable Rails/SkipsModelValidations
    items = build[:items]
    expect(items.pluck(:lead_id)).to eq([lp_lead.id])
    expect(items.first[:reasons].first[:key]).to eq('NEW_FROM_LP')
  end

  describe 'SLA de 1º contato' do
    let(:inbox) { create(:inbox, account: account, auto_create_lead: true, first_response_sla_minutes: 30) }

    def conversation_created_at(time)
      conversation = nil
      travel_to(time) { conversation = create(:conversation, account: account, inbox: inbox) }
      conversation
    end

    it 'flags leads past the first-response SLA with the SLA_BREACH reason' do
      conversation = conversation_created_at(2.hours.ago)
      lead = create(:lead, account: account, lead_stage: active_stage, conversation: conversation)
      item = build[:items].first
      expect(item[:lead_id]).to eq(lead.id)
      expect(item[:reasons].first).to eq({ key: 'SLA_BREACH', params: { minutes: 30 } })
      expect(item[:score]).to eq(82)
    end

    it 'skips replied and still-within-SLA conversations' do
      replied = conversation_created_at(2.hours.ago)
      replied.update!(first_reply_created_at: Time.current, waiting_since: nil)
      fresh = create(:conversation, account: account, inbox: inbox)
      create(:lead, account: account, lead_stage: active_stage, conversation: replied)
      create(:lead, account: account, lead_stage: active_stage, conversation: fresh, name: 'Fresca')
      expect(build[:items]).to be_empty
    end
  end

  it 'quem espera resposta vem antes; dentro do grupo, pontuação e valor; soma o placar' do
    cheap = create(:lead, account: account, lead_stage: active_stage, source: 'lp-x', value: 100)
    rich = create(:lead, account: account, lead_stage: active_stage, source: 'lp-y', value: 9000)
    bleeding = create(:lead, account: account, lead_stage: active_stage,
                             dcb_em: 65.months.ago.to_date, benefit_monthly_value: 500, value: 50)
    result = build
    expect(result[:items].pluck(:lead_id)).to eq([rich.id, cheap.id, bleeding.id])
    expect(result[:items].pluck(:grupo)).to eq(%w[responder responder retomar])
    expect(result[:board][:total]).to eq(3)
    expect(result[:board][:value_sum]).to eq(9150.0)
  end

  it 'leva o nome da tese e a última mensagem visível' do
    thesis = create(:thesis, account: account)
    conversation = create(:conversation, account: account)
    lead = create(:lead, account: account, lead_stage: active_stage, source: 'lp-x',
                         thesis: thesis, conversation: conversation)
    # o lead precisa entrar na fila por algum coletor: task vencida
    create(:lead_task, account: account, lead: lead, due_at: 2.days.ago)
    create(:message, account: account, conversation: conversation, message_type: :incoming, content: 'a' * 300)
    create(:message, account: account, conversation: conversation, message_type: :outgoing, private: true, content: 'nota interna')
    item = build[:items].first
    expect(item[:lead_id]).to eq(lead.id)
    expect(item[:thesis_name]).to eq(thesis.name)
    expect(item[:last_message]).to include(incoming: true, content: "#{'a' * 197}...")
    expect(item[:last_message][:at]).to be_a(Integer)
  end

  it 'sem conversa nem tese, os dois vêm nulos' do
    create(:lead, account: account, lead_stage: active_stage, source: 'lp-x')
    item = build[:items].first
    expect(item[:last_message]).to be_nil
    expect(item[:thesis_name]).to be_nil
  end

  it 'drops leads already marked done today and counts them on the board' do
    done_lead = create(:lead, account: account, lead_stage: active_stage, source: 'lp-x')
    create(:lead, account: account, lead_stage: active_stage, source: 'lp-y', name: 'Fica')
    done_lead.lead_activities.create!(account: account, kind: described_class::DONE_KIND)
    result = build
    expect(result[:items].size).to eq(1)
    expect(result[:items].first[:name]).to eq('Fica')
    expect(result[:board][:done_today]).to eq(1)
  end

  describe 'cliente esperando a equipe (CLIENT_WAITING)' do
    let(:conversation) { create(:conversation, account: account, status: :open) }
    let!(:lead) { create(:lead, account: account, lead_stage: active_stage, conversation: conversation) }

    def espera_desde(hora, **attrs)
      # rubocop:disable Rails/SkipsModelValidations
      conversation.update_columns({ first_reply_created_at: 1.day.ago, waiting_since: hora }.merge(attrs))
      # rubocop:enable Rails/SkipsModelValidations
    end

    it 'entra no grupo responder com a hora em que o cliente começou a esperar', :aggregate_failures do
      desde = 40.minutes.ago
      espera_desde(desde)
      item = build[:items].first
      expect(item).to include(lead_id: lead.id, grupo: 'responder', esperando_desde: desde.to_i)
      expect(item[:reasons].first[:key]).to eq('CLIENT_WAITING')
    end

    it 'fora: já respondida, ou com a IA (pendente)', :aggregate_failures do
      espera_desde(nil)
      expect(build[:items]).to be_empty
      espera_desde(40.minutes.ago, status: Conversation.statuses[:pending])
      expect(build[:items]).to be_empty
    end

    it 'o Feito tira da fila, mas quem escreveu de novo depois dele volta no mesmo dia', :aggregate_failures do
      travel_to(Time.utc(2026, 12, 10, 15, 0, 0)) do
        espera_desde(20.minutes.ago)
        lead.lead_activities.create!(account: account, kind: described_class::DONE_KIND, created_at: 10.minutes.ago)
        expect(build[:items]).to be_empty
        # a espera começou antes do Feito e continua a mesma: o que conta é a mensagem nova
        create(:message, account: account, conversation: conversation, message_type: :incoming, created_at: 5.minutes.ago)
        expect(build[:items].pluck(:lead_id)).to eq([lead.id])
      end
    end
  end

  it 'reunião de hoje é o grupo reuniao' do
    travel_to(Time.utc(2026, 12, 10, 13, 0, 0)) do
      lead = create(:lead, account: account, lead_stage: active_stage)
      create(:lead_task, account: account, lead: lead, kind: 'meeting', due_at: 2.hours.from_now)
      expect(build[:items].first).to include(grupo: 'reuniao', task_kind: 'meeting', esperando_desde: nil)
    end
  end

  describe 'fila por pessoa (HJ-05)' do
    let(:sdr) { create(:user, account: account, role: :agent) }
    let(:closer) { create(:user, account: account, role: :agent) }

    before do
      create(:team_member, team: create(:team, account: account, name: 'sdr'), user: sdr)
      create(:team_member, team: create(:team, account: account, name: 'closer'), user: closer)
    end

    def lead_lp(name, **attrs)
      create(:lead, account: account, lead_stage: active_stage, source: 'lp-x', name: name, **attrs)
    end

    it 'Minha fila: os leads dele e os da tarefa dele; o lead sem dono fica na Fila do time', :aggregate_failures do
      lead_lp('Meu', sdr: sdr)
      lead_lp('Do Closer', sdr: closer, closer: closer)
      sem_dono = lead_lp('Sem dono')
      sem_dono.update_column(:sdr_id, nil) # rubocop:disable Rails/SkipsModelValidations
      com_tarefa = lead_lp('Tarefa minha', sdr: closer)
      create(:lead_task, account: account, lead: com_tarefa, user: sdr, due_at: 1.hour.ago)

      minha = described_class.new(account: account, user: sdr, fila: 'minha').perform
      expect(minha[:items].pluck(:name)).to contain_exactly('Meu', 'Tarefa minha')
      expect(minha[:board][:fila]).to eq('minha')

      time = described_class.new(account: account, user: sdr, fila: 'time').perform
      expect(time[:items].pluck(:name)).to include('Sem dono', 'Do Closer')
      expect(time[:board][:fila]).to eq('time')
    end

    it 'sem fila (ou fila desconhecida) é a Fila do time' do
      expect(described_class.new(account: account, user: sdr, fila: 'xyz').perform[:board][:fila]).to eq('time')
    end

    it 'na Minha fila, o Feito de um não tira o item do outro, e o placar conta só o próprio', :aggregate_failures do
      lead = lead_lp('Dos dois', sdr: sdr, closer: closer)
      lead.lead_activities.create!(account: account, user: sdr, kind: described_class::DONE_KIND)

      do_sdr = described_class.new(account: account, user: sdr, fila: 'minha').perform
      do_closer = described_class.new(account: account, user: closer, fila: 'minha').perform
      expect(do_sdr[:items]).to be_empty
      expect(do_sdr[:board][:done_today]).to eq(1)
      expect(do_closer[:items].pluck(:lead_id)).to eq([lead.id])
      expect(do_closer[:board][:done_today]).to eq(0)
    end

    it 'na Fila do time, o Feito e o Adiar de qualquer pessoa tiram o item, e o placar conta os Feito do time', :aggregate_failures do
      feito = lead_lp('Feito pelo SDR', sdr: sdr)
      adiado = lead_lp('Adiado pelo Closer', closer: closer)
      lead_lp('Fica', sdr: sdr)
      feito.lead_activities.create!(account: account, user: sdr, kind: described_class::DONE_KIND)
      adiado.lead_activities.create!(account: account, user: closer, kind: described_class::SNOOZE_KIND,
                                     to_value: (described_class.hoje + 2.days).iso8601)

      time = described_class.new(account: account, user: closer, fila: 'time').perform
      expect(time[:items].pluck(:name)).to eq(['Fica'])
      expect(time[:board][:done_today]).to eq(1)
    end
  end

  describe 'adiar (HJ-01)' do
    let(:agent) { create(:user, account: account, role: :agent) }

    it 'o lead adiado não volta à fila até a data escolhida, e volta nela', :aggregate_failures do
      lead = create(:lead, account: account, lead_stage: active_stage, source: 'lp-x')
      lead.lead_activities.create!(account: account, user: agent, kind: described_class::SNOOZE_KIND, to_value: '2026-12-11')
      travel_to(Time.utc(2026, 12, 10, 13, 0, 0)) do # 10h de 10/12 em São Paulo
        expect(described_class.new(account: account).perform[:items]).to be_empty
      end
      travel_to(Time.utc(2026, 12, 11, 13, 0, 0)) do
        expect(described_class.new(account: account).perform[:items].pluck(:lead_id)).to eq([lead.id])
      end
    end

    it 'volta_em: a data escolhida se for futura; passada, inválida ou vazia vira amanhã (fuso SP)', :aggregate_failures do
      travel_to(Time.utc(2026, 12, 10, 1, 0, 0)) do # 22h de 09/12 em São Paulo
        expect(described_class.volta_em('2026-12-14')).to eq(Date.new(2026, 12, 14))
        expect(described_class.volta_em('2026-12-09')).to eq(Date.new(2026, 12, 10))
        expect(described_class.volta_em('lixo')).to eq(Date.new(2026, 12, 10))
        expect(described_class.volta_em(nil)).to eq(Date.new(2026, 12, 10))
      end
    end
  end

  it 'counts the day in São Paulo, like the daily goal (22h SP is still today)' do
    travel_to Time.utc(2026, 10, 6, 1, 0, 0) do # 22h de 05/10 em São Paulo; em UTC já é 06/10
      done_lead = create(:lead, account: account, lead_stage: active_stage, source: 'lp-x')
      activity = done_lead.lead_activities.create!(account: account, kind: described_class::DONE_KIND)
      activity.update_columns(created_at: Time.utc(2026, 10, 5, 23, 0, 0)) # rubocop:disable Rails/SkipsModelValidations
      result = build
      expect(result[:items]).to be_empty
      expect(result[:board][:done_today]).to eq(1)
    end
  end
end
