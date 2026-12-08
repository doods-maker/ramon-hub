require 'rails_helper'

RSpec.describe Ramon::IgSeguidoresJob do
  let(:account) { create(:account) }
  let(:insights) { 'https://graph.instagram.com/v26.0/me/insights' }
  let(:fuso) { ActiveSupport::TimeZone['America/Sao_Paulo'] }

  around { |ex| travel_to(Time.zone.parse('2026-12-08 08:00 UTC')) { ex.run } }

  before { allow(GlobalConfigService).to receive(:load).and_call_original }

  def com_token(valor) = allow(GlobalConfigService).to receive(:load).with('RAMON_IG_PUBLISH_TOKEN', nil).and_return(valor)

  def rodar(conta_id = account.id) = with_modified_env(RAMON_CONTEUDO_ACCOUNT_ID: conta_id.to_s) { described_class.perform_now }

  def resposta(seguiram, deixaram)
    resultados = [{ dimension_values: ['FOLLOWER'], value: seguiram }, { dimension_values: ['NON_FOLLOWER'], value: deixaram }]
    total = { value: seguiram + deixaram, breakdowns: [{ dimension_keys: ['follow_type'], results: resultados }] }
    { data: [{ name: 'follows_and_unfollows', period: 'day', total_value: total }] }
  end

  def stub_dia(data, corpo, status: 200)
    inicio = fuso.parse("#{data} 00:00")
    stub_request(:get, insights)
      .with(query: hash_including('metric' => 'follows_and_unfollows', 'period' => 'day', 'metric_type' => 'total_value',
                                  'breakdown' => 'follow_type', 'since' => inicio.to_i.to_s, 'until' => (inicio + 1.day).to_i.to_s))
      .to_return(status: status, body: corpo.to_json)
  end

  it 'sem token ou sem a conta do conteúdo não chama o Instagram', :aggregate_failures do
    com_token(nil)
    rodar
    com_token('tk')
    rodar(0)
    expect(a_request(:any, /graph\.instagram\.com/)).not_to have_been_made
  end

  it 'grava os últimos 3 dias fechados (SP), sobrescreve o que já tinha e pula dia sem dado ou com erro', :aggregate_failures do
    com_token('tk')
    account.ig_seguidores_dia.create!(data: Date.new(2026, 12, 7), seguiram: 1, deixaram: 0)
    stub_dia('2026-12-07', resposta(12, 3))
    stub_dia('2026-12-06', { data: [] })
    stub_dia('2026-12-05', { error: { message: 'falhou' } }, status: 400)

    expect { rodar }.not_to raise_error

    expect(account.ig_seguidores_dia.pluck(:data, :seguiram, :deixaram)).to eq [[Date.new(2026, 12, 7), 12, 3]]
  end

  it 'erro num dia não para os outros' do
    com_token('tk')
    stub_dia('2026-12-07', { error: { message: 'token vencido' } }, status: 400)
    stub_dia('2026-12-06', resposta(5, 1))
    stub_dia('2026-12-05', resposta(0, 2))

    rodar

    expect(account.ig_seguidores_dia.order(:data).pluck(:data, :seguiram, :deixaram))
      .to eq [[Date.new(2026, 12, 5), 0, 2], [Date.new(2026, 12, 6), 5, 1]]
  end
end
