require 'rails_helper'

RSpec.describe Ramon::Planner do
  let(:account) { create(:account) }
  let(:agora) { Time.zone.parse('2027-01-05 09:00 -03:00') }
  let(:resultado) { described_class.periodo(account, de: Date.new(2027, 1, 4), ate: Date.new(2027, 1, 10), agora: agora) }

  def slot(dia, formato = 'carrossel', hora: 12)
    create(:conteudo_slot, account: account, formato: formato, inicio: Time.find_zone(Ramon::GradeConteudo::FUSO).local(2027, 1, dia, hora))
  end

  def dia(numero) = resultado[:dias].find { |d| d[:data] == Date.new(2027, 1, numero) }

  def peca(**attrs) = create(:peca, account: account, **attrs)

  it 'dias cobrem de..ate inclusive, com fim de semana' do
    expect(resultado[:dias].pluck(:data)).to eq((Date.new(2027, 1, 4)..Date.new(2027, 1, 10)).to_a)
  end

  it 'slot sem peça vem vazio', :aggregate_failures do
    slot(5)
    s = dia(5)[:slots].first
    expect(s[:vazio]).to be(true)
    expect(s[:peca]).to be_nil
    expect(s).to include(formato: 'carrossel', tema: 'Auxílio-acidente', editado: false)
  end

  it 'peça pelo slot_id', :aggregate_failures do
    s = slot(5)
    p1 = peca(slot_id: s.id, status: 'rascunho')
    achado = dia(5)[:slots].first
    expect(achado[:peca][:id]).to eq(p1.id)
    expect(achado[:vazio]).to be(false)
  end

  it 'peça pelo horário exato e formato' do
    s = slot(5)
    p1 = peca(status: 'agendado', agendado_para: s.inicio)
    expect(dia(5)[:slots].first[:peca][:id]).to eq(p1.id)
  end

  it 'peça no mesmo dia e formato (publicada fora às 18h)' do
    slot(5)
    p1 = travel_to(Time.find_zone(Ramon::GradeConteudo::FUSO).local(2027, 1, 5, 18)) do
      peca(status: 'publicado', publicado_fora: true)
    end
    expect(dia(5)[:slots].first[:peca][:id]).to eq(p1.id)
  end

  it 'peça com data sem slot compatível vira avulsa', :aggregate_failures do
    slot(6)
    p1 = peca(tipo: 'estatico', status: 'agendado', agendado_para: Time.find_zone(Ramon::GradeConteudo::FUSO).local(2027, 1, 6, 12))
    expect(dia(6)[:avulsas].pluck(:id)).to eq([p1.id])
    expect(dia(6)[:slots].first[:vazio]).to be(true)
  end

  it 'reprovada deixa o slot vazio', :aggregate_failures do
    s = slot(5)
    peca(slot_id: s.id, status: 'reprovado')
    achado = dia(5)[:slots].first
    expect(achado[:peca]).to be_nil
    expect(achado[:vazio]).to be(true)
  end

  it 'uma peça aparece num slot só' do
    slot(7, hora: 12)
    slot(7, hora: 18)
    peca(status: 'publicado', agendado_para: Time.find_zone(Ramon::GradeConteudo::FUSO).local(2027, 1, 7, 15))
    aparicoes = dia(7)[:slots].count { |s| s[:peca] } + dia(7)[:avulsas].size
    expect(aparicoes).to eq(1)
  end

  it 'peça às 22h de Brasília fica no dia de Brasília', :aggregate_failures do
    slot(7, 'estatico')
    p1 = peca(tipo: 'estatico', status: 'agendado', agendado_para: Time.zone.parse('2027-01-06 22:00 -03:00'))
    expect(dia(6)[:avulsas].pluck(:id)).to eq([p1.id])
    expect(dia(7)[:avulsas]).to be_empty
    expect(dia(7)[:slots].first[:peca]).to be_nil
  end

  it 'sem_data: do quadro, sem slot e sem data, rascunho..montado', :aggregate_failures do
    solto = peca(status: 'rascunho')
    montado = peca(status: 'montado')
    reprovado = peca(status: 'reprovado')
    agendado = peca(status: 'agendado', agendado_para: agora + 1.day)
    com_slot = peca(status: 'rascunho', slot_id: slot(5).id)
    story = create(:peca, account: account, tipo: 'story', status: 'montado', mae: solto, slug: 'story-solto')
    ids = resultado[:sem_data].pluck(:id)
    expect(ids).to include(solto.id, montado.id)
    expect(ids).not_to include(reprovado.id, agendado.id, com_slot.id, story.id)
  end

  it 'ideias: fila com pronto-para-pauta primeiro' do
    aguardando = create(:conteudo_tema, account: account, status: 'aguardando-fato')
    pronta = create(:conteudo_tema, account: account, status: 'pronto-para-pauta')
    create(:conteudo_tema, :entregue, account: account)
    expect(resultado[:ideias].pluck(:id)).to eq([pronta.id, aguardando.id])
  end

  it 'eventos no dia' do
    create(:conteudo_evento, account: account, data: Date.new(2027, 1, 6), titulo: 'Dia de Reis', nota: 'post leve')
    expect(dia(6)[:eventos].pluck(:titulo, :nota)).to eq([['Dia de Reis', 'post leve']])
  end
end
