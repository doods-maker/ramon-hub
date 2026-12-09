require 'rails_helper'

RSpec.describe Ramon::SlaRelatorio do
  def described_class = Ramon::SlaRelatorio

  let(:account) { create(:account) }
  let(:caixa) { create(:inbox, account: account, name: 'Comercial', auto_create_lead: true) }
  let(:ana) { create(:user, account: account, role: :agent, name: 'Ana Atendente') }
  # Quarta 09/12, 12h em São Paulo: o mês vai de 01/12; o anterior, de 01/11 a 09/11 12h (cortado no mesmo ponto).
  let(:agora) { Time.zone.parse('2026-12-09 15:00:00 UTC') }
  let(:sp) { ActiveSupport::TimeZone['America/Sao_Paulo'] }

  around { |example| travel_to(agora) { example.run } }

  def relatorio = described_class.new(account: account, periodo: 'mes').perform

  # Conversa da caixa de lead nascida em `criada`, respondida `apos` minutos depois (nil = sem resposta), sem cliente
  # esperando agora (waiting_since nasce com a conversa; a 1ª resposta limpa).
  def conversa(criada, apos: nil, status: :open, **attrs)
    create(:conversation, account: account, inbox: caixa, **attrs).tap do |c|
      c.update_columns(created_at: criada, first_reply_created_at: apos && (criada + apos.minutes), # rubocop:disable Rails/SkipsModelValidations
                       status: Conversation.statuses[status], waiting_since: nil)
    end
  end

  # Espera do cliente pela equipe já respondida (o evento reply_time que o Chatwoot grava a cada resposta humana).
  def espera(inicio, minutos, conversation: conversa(inicio - 1.day, apos: 1), user: ana)
    create(:reporting_event, name: 'reply_time', account: account, inbox: conversation.inbox, conversation: conversation, user: user,
                             event_start_time: inicio, event_end_time: inicio + minutos.minutes)
  end

  describe '1º contato' do
    it 'conta no prazo quem foi respondido em até N min de expediente; conversa só com a IA (pendente) fica fora', :aggregate_failures do
      conversa(sp.parse('2026-12-02 10:00'), apos: 2)
      conversa(sp.parse('2026-12-03 10:00'), apos: 20)
      conversa(sp.parse('2026-12-04 10:00'), status: :pending)
      conversa(sp.parse('2026-12-04 20:58'), apos: 2 + (58 * 60) + 1) # sexta 20h58 → segunda 07h01: 3 min, no prazo
      conversa(sp.parse('2026-11-05 10:00'), apos: 1)
      conversa(sp.parse('2026-11-20 10:00'), apos: 30) # depois do corte do anterior: não conta

      primeiro = relatorio[:primeiro]
      expect(primeiro).to include(no_prazo: 2, total: 3, pct: 66.7)
      expect(primeiro[:anterior]).to include(no_prazo: 1, total: 1, pct: 100.0)
    end
  end

  describe 'próxima resposta' do
    it 'mede as esperas em minutos de expediente contra o SLA da caixa; quem ainda espera também conta', :aggregate_failures do
      espera(sp.parse('2026-12-02 10:00'), 10)
      espera(sp.parse('2026-12-03 10:00'), 45)
      espera(sp.parse('2026-12-03 20:50'), 620) # quinta 20h50 → sexta 07h10: 20 min de expediente, no prazo
      conversa(sp.parse('2026-12-08 09:00'), apos: 1).update_columns(waiting_since: sp.parse('2026-12-09 10:00')) # rubocop:disable Rails/SkipsModelValidations
      outra = create(:inbox, account: account, auto_create_lead: false)
      espera(sp.parse('2026-12-05 10:00'), 300, conversation: create(:conversation, account: account, inbox: outra))

      expect(relatorio[:proxima]).to include(no_prazo: 2, total: 4, pct: 50.0)
    end

    it 'usa o SLA de próxima resposta da própria caixa quando definido' do
      caixa.update!(next_response_sla_minutes: 60)
      espera(sp.parse('2026-12-03 10:00'), 45)

      expect(relatorio[:proxima]).to include(no_prazo: 1, total: 1, pct: 100.0)
    end

    it 'sem nenhuma espera no período o % vem vazio, nunca 0' do
      expect(relatorio[:proxima]).to include(total: 0, pct: nil)
    end
  end

  it 'lista os estourados do período com lead, caixa, quanto passou e quem atendia, o maior primeiro', :aggregate_failures do
    lenta = conversa(sp.parse('2026-12-03 10:00'), apos: 20, assignee: ana)
    create(:lead, account: account, conversation_id: lenta.id, name: 'Maria Fictícia')
    espera(sp.parse('2026-12-04 10:00'), 75)

    estourados = relatorio[:estourados]
    expect(relatorio[:total_estourados]).to eq(2)
    expect(estourados.pluck(:tipo)).to eq(%w[proxima primeiro])
    expect(estourados.first).to include(caixa: 'Comercial', passou: 45, quem: 'Ana Atendente', esperando: false)
    expect(estourados.last).to include(tipo: 'primeiro', conversa: lenta.display_id, lead: 'Maria Fictícia', passou: 15, quem: 'Ana Atendente')
  end

  it 'traz os minutos de cada caixa de lead e o padrão de cada SLA', :aggregate_failures do
    caixa.update!(first_response_sla_minutes: 10, next_response_sla_minutes: 45)
    create(:inbox, account: account, auto_create_lead: false)

    expect(relatorio[:caixas]).to eq([{ id: caixa.id, nome: 'Comercial', primeiro: 10, proxima: 45 }])
    expect(relatorio[:padrao]).to eq(primeiro: 5, proxima: 30, teto: 240)
  end
end
